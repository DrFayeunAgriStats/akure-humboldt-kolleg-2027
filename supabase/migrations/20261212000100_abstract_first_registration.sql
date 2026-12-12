alter table public.conference_settings add column if not exists abstract_opens_at timestamptz;
alter table public.abstracts alter column registration_id drop not null;

drop policy if exists reg_owner_insert on public.registrations;
create policy reg_owner_insert on public.registrations for insert to authenticated
with check (
  user_id = (select auth.uid())
  and lower(email) = lower((select auth.jwt()->>'email'))
  and consent_data
  and exists (
    select 1 from public.conference_settings s
    where s.id = 1 and s.registration_open
      and (public.registrations.is_demo or not s.demo_mode)
      and (s.registration_deadline is null or now() < s.registration_deadline)
  )
  and (
    humboldt_status = 'humboldtian'
    or exists (
      select 1 from public.abstracts a
      where a.user_id = (select auth.uid())
        and a.is_demo = public.registrations.is_demo
        and a.status <> 'draft'
    )
  )
);

drop policy if exists abstract_owner_insert on public.abstracts;
create policy abstract_owner_insert on public.abstracts for insert to authenticated
with check (
  user_id = (select auth.uid())
  and lower(email) = lower((select auth.jwt()->>'email'))
  and status = 'submitted' and not is_published and decision_at is null
  and exists (
    select 1 from public.conference_settings s
    where s.id = 1 and s.submissions_open
      and (public.abstracts.is_demo or not s.demo_mode)
      and (s.abstract_opens_at is null or now() >= s.abstract_opens_at)
      and (s.abstract_deadline is null or now() < s.abstract_deadline)
  )
  and (
    registration_id is null or exists (
      select 1 from public.registrations r
      where r.id = public.abstracts.registration_id
        and r.user_id = (select auth.uid())
        and r.is_demo = public.abstracts.is_demo
    )
  )
);

drop policy if exists abstract_files_owner_upload on storage.objects;
create policy abstract_files_owner_upload on storage.objects for insert to authenticated
with check (
  bucket_id = 'abstract-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.conference_settings s
    where s.id = 1 and s.submissions_open
      and (s.abstract_opens_at is null or now() >= s.abstract_opens_at)
      and (s.abstract_deadline is null or now() < s.abstract_deadline)
  )
);
