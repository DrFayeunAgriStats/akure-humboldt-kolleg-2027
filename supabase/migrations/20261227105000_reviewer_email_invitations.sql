-- Organisers may authorise an email before its owner signs in.
create table if not exists private.conference_reviewer_invitations (
  email text primary key check (email = lower(btrim(email)) and char_length(email) <= 254),
  invited_by uuid references auth.users(id) on delete set null,
  invited_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','activated','cancelled'))
);
alter table private.conference_reviewer_invitations enable row level security;
revoke all on private.conference_reviewer_invitations from public, anon, authenticated;

create or replace function public.authorise_conference_reviewer(p_email text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  address text := lower(btrim(p_email));
  reviewer uuid;
  confirmed timestamptz;
begin
  if actor is null or not private.has_role('organiser') then
    raise exception 'organiser role required' using errcode = '42501';
  end if;
  if address is null or char_length(address) > 254 or address !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise exception 'invalid reviewer email' using errcode = '22023';
  end if;

  -- Serialize with a concurrent acceptance or cancellation for this email.
  insert into private.conference_reviewer_invitations (email, invited_by)
  values (address, actor)
  on conflict (email) do update set status = 'pending', invited_by = excluded.invited_by, invited_at = now();

  select u.id, u.email_confirmed_at into reviewer, confirmed
  from auth.users u where lower(u.email) = address for share;
  if reviewer = actor then
    raise exception 'organisers cannot grant the reviewer role to themselves' using errcode = '42501';
  end if;
  if reviewer is null or confirmed is null then
    return null;
  end if;

  insert into public.user_roles (user_id, role, granted_by)
  values (reviewer, 'reviewer', actor) on conflict (user_id, role) do nothing;
  update private.conference_reviewer_invitations i set status = 'activated' where i.email = address;
  return reviewer;
end
$$;

create or replace function public.pending_conference_reviewer_invitations()
returns table(email text) language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_role('organiser') then
    raise exception 'organiser role required' using errcode = '42501';
  end if;
  return query select i.email from private.conference_reviewer_invitations i where i.status = 'pending' order by i.email;
end
$$;

create or replace function public.cancel_conference_reviewer_invitation(p_email text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('organiser') then
    raise exception 'organiser role required' using errcode = '42501';
  end if;
  update private.conference_reviewer_invitations i set status = 'cancelled'
  where i.email = lower(btrim(p_email)) and i.status = 'pending';
  return found;
end
$$;

-- The only claimable address is the signed-in user's verified email.
create or replace function public.activate_conference_reviewer_invitation()
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  address text;
  authorised_by uuid;
begin
  select lower(u.email) into address from auth.users u
  where u.id = actor and u.email_confirmed_at is not null;
  if address is null then
    return false;
  end if;

  update private.conference_reviewer_invitations i set status = 'activated'
  where i.email = address and i.status = 'pending' returning i.invited_by into authorised_by;
  if not found then
    return false;
  end if;

  insert into public.user_roles (user_id, role, granted_by)
  values (actor, 'reviewer', authorised_by) on conflict (user_id, role) do nothing;
  return true;
end
$$;

revoke all on function public.authorise_conference_reviewer(text),
  public.pending_conference_reviewer_invitations(), public.cancel_conference_reviewer_invitation(text),
  public.activate_conference_reviewer_invitation() from public, anon, authenticated;
grant execute on function public.authorise_conference_reviewer(text),
  public.pending_conference_reviewer_invitations(), public.cancel_conference_reviewer_invitation(text),
  public.activate_conference_reviewer_invitation() to authenticated;
notify pgrst, 'reload schema';
