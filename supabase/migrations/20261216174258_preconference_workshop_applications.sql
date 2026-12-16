create table public.workshop_applications (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  email text not null default (auth.jwt() ->> 'email'),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 160),
  institution text not null check (char_length(btrim(institution)) between 2 and 160),
  phd_stage text not null check (phd_stage in ('finishing', 'awarded')),
  phd_awarded_on date,
  motivation text not null check (char_length(btrim(motivation)) between 1 and 1200),
  consent_data boolean not null check (consent_data),
  status text not null default 'pending' check (status in ('pending', 'selected', 'not_selected')),
  selection_slot smallint unique check (selection_slot between 1 and 20),
  created_at timestamptz not null default now(),
  check ((status = 'selected') = (selection_slot is not null)),
  -- The five-year window is measured at the workshop on 15 March 2027.
  check (
    (phd_stage = 'finishing' and phd_awarded_on is null) or
    (phd_stage = 'awarded' and phd_awarded_on is not null
      and phd_awarded_on between date '2022-03-15' and date '2027-03-15')
  )
);

alter table public.workshop_applications enable row level security;
revoke all on table public.workshop_applications from public, anon, authenticated;
grant select on table public.workshop_applications to authenticated;
grant insert (full_name, institution, phd_stage, phd_awarded_on, motivation, consent_data)
  on public.workshop_applications to authenticated;
grant update (status, selection_slot) on public.workshop_applications to authenticated;

create policy workshop_applications_read on public.workshop_applications
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('organiser')));

create policy workshop_applications_apply on public.workshop_applications
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and email = (select auth.jwt() ->> 'email')
    and status = 'pending'
    and (phd_awarded_on is null or phd_awarded_on <= (now() at time zone 'Africa/Lagos')::date)
    and exists (select 1 from public.conference_settings where id = 1 and not demo_mode)
  );

create policy workshop_applications_decide on public.workshop_applications
  for update to authenticated
  using ((select private.has_role('organiser')))
  with check ((select private.has_role('organiser')));

create function public.set_workshop_application_status(p_user_id uuid, p_status text)
returns void language plpgsql security invoker set search_path = ''
as $$
declare
  chosen_slot smallint;
begin
  if not private.has_role('organiser') then
    raise exception 'Organiser access required.' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('pending', 'selected', 'not_selected') then
    raise exception 'Invalid workshop application status.' using errcode = '22023';
  end if;

  -- Serialise place allocation and release for this workshop.
  perform pg_advisory_xact_lock(20270315, 20);
  select selection_slot into chosen_slot
  from public.workshop_applications where user_id = p_user_id;

  if not found then
    raise exception 'Workshop application not found.' using errcode = 'P0002';
  end if;

  if p_status <> 'selected' then
    chosen_slot := null;
  elsif chosen_slot is null then
    select slot into chosen_slot
    from generate_series(1, 20) as slots(slot)
    where not exists (
      select 1 from public.workshop_applications a where a.selection_slot = slots.slot
    )
    order by slot
    limit 1;
    if chosen_slot is null then
      raise exception 'All 20 workshop places have been allocated.' using errcode = 'P0001';
    end if;
  end if;

  update public.workshop_applications
  set status = p_status, selection_slot = chosen_slot
  where user_id = p_user_id;
end;
$$;

revoke all on function public.set_workshop_application_status(uuid, text) from public, anon, authenticated;
grant execute on function public.set_workshop_application_status(uuid, text) to authenticated;
notify pgrst, 'reload schema';
