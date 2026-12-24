-- The scorecard stores each reviewer's assessment of each submitted version.
-- The four-criterion records in public.reviews remain available as historical evidence.
create table if not exists public.abstract_review_scorecards (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.review_assignments(id) on delete cascade,
  abstract_id uuid not null references public.abstracts(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id) on delete cascade,
  reviewed_revision_at timestamptz,
  ratings jsonb not null check (jsonb_typeof(ratings) = 'object'),
  recommendation text not null check (recommendation in ('accept', 'revise', 'reject')),
  comments text not null check (char_length(comments) between 15 and 4000),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (assignment_id, reviewed_revision_at)
);
create index if not exists abstract_scorecards_abstract_idx on public.abstract_review_scorecards(abstract_id);
create index if not exists abstract_scorecards_reviewer_idx on public.abstract_review_scorecards(reviewer_id);

alter table public.abstract_review_scorecards enable row level security;
revoke all on public.abstract_review_scorecards from public, anon, authenticated;
grant select on public.abstract_review_scorecards to authenticated;
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'abstract_review_scorecards'
      and policyname = 'abstract_scorecards_read'
  ) then
    create policy abstract_scorecards_read on public.abstract_review_scorecards
    for select to authenticated using (
      (select private.has_role('organiser')) or
      (reviewer_id = (select auth.uid()) and (select private.has_role('reviewer')))
    );
  end if;
end
$$;

-- Keep the definer in the non-exposed schema. Return assigned, blind fields only.
create or replace function private.review_scorecard_packets()
returns table(
  assignment_id uuid, abstract_id uuid, serial_number bigint, title text, body text,
  track int, keywords text[], presentation_type text, status text, is_demo boolean,
  file_path text, revision_submitted_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select ra.id, a.id, a.serial_number, a.title, a.body, a.track, a.keywords,
         a.presentation_type, a.status, a.is_demo, a.file_path, a.revision_submitted_at
  from public.review_assignments ra
  join public.abstracts a on a.id = ra.abstract_id
  where ra.reviewer_id = (select auth.uid()) and (select private.has_role('reviewer'))
    and (a.is_demo or a.user_id is distinct from (select auth.uid()))
  order by ra.assigned_at
$$;

create or replace function public.conference_review_scorecard_packets()
returns table(
  assignment_id uuid, abstract_id uuid, serial_number bigint, title text, body text,
  track int, keywords text[], presentation_type text, status text, is_demo boolean,
  file_path text, revision_submitted_at timestamptz
)
language sql stable security invoker set search_path = '' as $$
  select * from private.review_scorecard_packets()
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

  insert into public.abstract_review_scorecards
    (assignment_id, abstract_id, reviewer_id, reviewed_revision_at, ratings, recommendation, comments)
  values (p_assignment, paper_id, actor, paper_revision, p_ratings, p_recommendation, btrim(p_comments))
  on conflict (assignment_id, reviewed_revision_at) do update
  set ratings = excluded.ratings, recommendation = excluded.recommendation,
      comments = excluded.comments, updated_at = now();
end
$$;

create or replace function public.save_conference_abstract_scorecard(
  p_assignment uuid, p_revision timestamptz, p_ratings jsonb, p_recommendation text, p_comments text
)
returns void language sql security invoker set search_path = '' as $$
  select private.save_abstract_scorecard(p_assignment, p_revision, p_ratings, p_recommendation, p_comments)
$$;

revoke all on function private.review_scorecard_packets(),
  public.conference_review_scorecard_packets(),
  private.save_abstract_scorecard(uuid,timestamptz,jsonb,text,text),
  public.save_conference_abstract_scorecard(uuid,timestamptz,jsonb,text,text)
from public, anon, authenticated;
grant execute on function private.review_scorecard_packets(),
  public.conference_review_scorecard_packets(),
  private.save_abstract_scorecard(uuid,timestamptz,jsonb,text,text),
  public.save_conference_abstract_scorecard(uuid,timestamptz,jsonb,text,text)
to authenticated;

notify pgrst, 'reload schema';
