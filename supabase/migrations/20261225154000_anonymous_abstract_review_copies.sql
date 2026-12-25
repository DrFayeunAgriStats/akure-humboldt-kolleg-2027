-- Reviewers receive only organiser-approved text for the assigned submission version.
-- Original submissions and review records stay in their existing tables.
create table if not exists public.abstract_blind_copies (
  abstract_id uuid not null references public.abstracts(id) on delete cascade,
  revision_at timestamptz,
  title text not null check (char_length(btrim(title)) between 1 and 400),
  body text not null check (char_length(btrim(body)) between 1 and 8000),
  released_at timestamptz not null default now(),
  unique nulls not distinct (abstract_id, revision_at)
);
alter table public.abstract_blind_copies enable row level security;
revoke all on public.abstract_blind_copies from public, anon, authenticated;
grant select on public.abstract_blind_copies to authenticated;
do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'abstract_blind_copies'
      and policyname = 'organisers_read_blind_copies'
  ) then
    create policy organisers_read_blind_copies on public.abstract_blind_copies for select to authenticated
    using ((select private.has_role('organiser')));
  end if;
end
$$;

create or replace function private.release_abstract_blind_copy(
  p_abstract uuid, p_revision timestamptz, p_title text, p_body text
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  paper_revision timestamptz;
begin
  if (select auth.uid()) is null or not private.has_role('organiser') then
    raise exception 'Organiser role required' using errcode = '42501';
  end if;
  if p_title is null or char_length(btrim(p_title)) not between 1 and 400
     or p_body is null or char_length(btrim(p_body)) not between 1 and 8000 then
    raise exception 'Invalid anonymous abstract text' using errcode = '22023';
  end if;

  select a.revision_submitted_at into paper_revision
  from public.abstracts a where a.id = p_abstract for update;
  if not found then
    raise exception 'Abstract not found' using errcode = 'P0002';
  end if;
  if paper_revision is distinct from p_revision then
    raise exception 'Abstract version has changed' using errcode = '40001';
  end if;

  insert into public.abstract_blind_copies (abstract_id, revision_at, title, body)
  values (p_abstract, paper_revision, btrim(p_title), btrim(p_body))
  on conflict (abstract_id, revision_at) do update
  set title = excluded.title, body = excluded.body, released_at = now();
end
$$;

create or replace function public.release_conference_abstract_blind_copy(
  p_abstract uuid, p_revision timestamptz, p_title text, p_body text
)
returns void language sql security invoker set search_path = '' as $$
  select private.release_abstract_blind_copy(p_abstract, p_revision, p_title, p_body)
$$;
revoke all on function private.release_abstract_blind_copy(uuid,timestamptz,text,text),
  public.release_conference_abstract_blind_copy(uuid,timestamptz,text,text) from public, anon, authenticated;
grant execute on function private.release_abstract_blind_copy(uuid,timestamptz,text,text),
  public.release_conference_abstract_blind_copy(uuid,timestamptz,text,text) to authenticated;

-- Keep the existing signatures so the old app can run during deployment.
-- A pending assignment has a reference and no title, body, keywords or file path.
create or replace function private.review_scorecard_packets()
returns table(
  assignment_id uuid, abstract_id uuid, serial_number bigint, title text, body text,
  track int, keywords text[], presentation_type text, status text, is_demo boolean,
  file_path text, revision_submitted_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select ra.id, a.id, a.serial_number, b.title, b.body, a.track, null::text[],
         a.presentation_type, a.status, a.is_demo, null::text, a.revision_submitted_at
  from public.review_assignments ra
  join public.abstracts a on a.id = ra.abstract_id
  left join public.abstract_blind_copies b
    on b.abstract_id = a.id and b.revision_at is not distinct from a.revision_submitted_at
  where ra.reviewer_id = (select auth.uid()) and (select private.has_role('reviewer'))
    and (a.is_demo or a.user_id is distinct from (select auth.uid()))
  order by ra.assigned_at
$$;

create or replace function public.conference_anonymous_review_packets()
returns table(
  assignment_id uuid, serial_number bigint, title text, body text, track int,
  presentation_type text, is_demo boolean, revision_submitted_at timestamptz
)
language sql stable security invoker set search_path = '' as $$
  select r.assignment_id, r.serial_number, r.title, r.body, r.track,
         r.presentation_type, r.is_demo, r.revision_submitted_at
  from private.review_scorecard_packets() r
$$;
revoke all on function public.conference_anonymous_review_packets() from public, anon, authenticated;
grant execute on function public.conference_anonymous_review_packets() to authenticated;

create or replace function public.conference_reviewer_assignments()
returns table(
  assignment_id uuid, abstract_id uuid, serial_number bigint, title text, body text,
  track int, keywords text[], presentation_type text, status text, is_demo boolean, file_path text
)
language plpgsql stable security invoker set search_path = '' as $$
begin
  if not private.has_role('reviewer') then
    raise exception 'reviewer role required' using errcode = '42501';
  end if;
  return query select r.assignment_id, r.abstract_id, r.serial_number, r.title, r.body,
    r.track, r.keywords, r.presentation_type, r.status, r.is_demo, r.file_path
    from private.review_scorecard_packets() r;
end
$$;

-- The existing storage policy delegates to this helper. Original files remain
-- available through the separate owner/organiser policy.
create or replace function private.reviewer_can_read_file(p_name text)
returns boolean language sql stable security invoker set search_path = '' as $$
  select false
$$;

create or replace function private.save_abstract_scorecard(
  p_assignment uuid, p_revision timestamptz, p_ratings jsonb, p_recommendation text, p_comments text
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  paper_id uuid;
  paper_revision timestamptz;
  required_keys text[] := array[
    'alignment','originality','significance','objective','methods','evidence',
    'conclusions','structure','english','implications'
  ];
begin
  if actor is null or not private.has_role('reviewer') then
    raise exception 'Reviewer role required' using errcode = '42501';
  end if;
  if p_ratings is null or jsonb_typeof(p_ratings) <> 'object' then
    raise exception 'Missing scorecard ratings' using errcode = '22023';
  end if;
  if not (p_ratings ?& required_keys)
     or exists (select 1 from jsonb_each(p_ratings) item
       where not (item.key = any(required_keys))
          or not (item.value in ('1'::jsonb,'2'::jsonb,'3'::jsonb,'4'::jsonb,'5'::jsonb)))
     or p_recommendation is null or p_recommendation not in ('accept','revise','reject')
     or p_comments is null or char_length(btrim(p_comments)) not between 15 and 4000 then
    raise exception 'Invalid scorecard values' using errcode = '22023';
  end if;

  -- Prevent a submission and an author revision from changing the version under one another.
  select a.id, a.revision_submitted_at into paper_id, paper_revision
  from public.review_assignments ra join public.abstracts a on a.id = ra.abstract_id
  where ra.id = p_assignment and ra.reviewer_id = actor
    and (a.is_demo or a.user_id is distinct from actor)
  for share of ra, a;
  if not found then
    raise exception 'Review assignment not available' using errcode = '42501';
  end if;
  if paper_revision is distinct from p_revision then
    raise exception 'Abstract version has changed' using errcode = '40001';
  end if;

  if not exists (
    select 1 from public.abstract_blind_copies b
    where b.abstract_id = paper_id and b.revision_at is not distinct from paper_revision
  ) then
    raise exception 'Anonymous copy is awaiting release' using errcode = '55000';
  end if;

  insert into public.abstract_review_scorecards
    (assignment_id, abstract_id, reviewer_id, reviewed_revision_at, ratings, recommendation, comments)
  values (p_assignment, paper_id, actor, paper_revision, p_ratings, p_recommendation, btrim(p_comments))
  on conflict (assignment_id, reviewed_revision_at) do update
  set ratings = excluded.ratings, recommendation = excluded.recommendation,
      comments = excluded.comments, updated_at = now();
end
$$;

notify pgrst, 'reload schema';
