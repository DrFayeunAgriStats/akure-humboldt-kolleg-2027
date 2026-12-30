-- Existing scorecard comments remain private to the reviewer and committee.
alter table public.abstract_review_scorecards
  add column if not exists author_comments text not null default '' check (char_length(author_comments) <= 4000);
alter table public.abstract_review_scorecards
  drop constraint if exists abstract_review_scorecards_comments_check,
  add constraint abstract_review_scorecards_comments_check
    check (char_length(comments) <= 4000 and (comments <> '' or author_comments <> ''));

create or replace function private.save_abstract_scorecard(
  p_assignment uuid, p_revision timestamptz, p_ratings jsonb, p_recommendation text,
  p_comments text, p_author_comments text
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  paper_id uuid;
  paper_revision timestamptz;
  committee_comments text := btrim(p_comments, E' \t\r\n');
  reviewer_author_text text := btrim(p_author_comments, E' \t\r\n');
  required_keys text[] := array[
    'alignment','originality','objective','methods','results','conclusions','english'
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
     or committee_comments is null or char_length(committee_comments) > 4000
     or char_length(reviewer_author_text) > 4000
     or (reviewer_author_text is null and char_length(committee_comments) < 15)
     or (reviewer_author_text = '' and committee_comments = '') then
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

  insert into public.abstract_review_scorecards as current_scorecard
    (assignment_id, abstract_id, reviewer_id, reviewed_revision_at, rubric_version, ratings, recommendation, comments, author_comments)
  values (p_assignment, paper_id, actor, paper_revision, 2, p_ratings, p_recommendation,
    committee_comments, coalesce(reviewer_author_text, ''))
  on conflict (assignment_id, reviewed_revision_at, rubric_version) do update
  set ratings = excluded.ratings, recommendation = excluded.recommendation,
      comments = excluded.comments,
      author_comments = coalesce(reviewer_author_text, current_scorecard.author_comments), updated_at = now();
end
$$;

-- Older clients can still save committee feedback while a new client is deployed.
create or replace function private.save_abstract_scorecard(
  p_assignment uuid, p_revision timestamptz, p_ratings jsonb, p_recommendation text, p_comments text
)
returns void language sql security invoker set search_path = '' as $$
  select private.save_abstract_scorecard(p_assignment, p_revision, p_ratings, p_recommendation, p_comments, null)
$$;

create or replace function public.save_conference_abstract_scorecard(
  p_assignment uuid, p_revision timestamptz, p_ratings jsonb, p_recommendation text,
  p_comments text, p_author_comments text
)
returns void language sql security invoker set search_path = '' as $$
  select private.save_abstract_scorecard(p_assignment, p_revision, p_ratings, p_recommendation, p_comments, p_author_comments)
$$;

-- This snapshot is the entire author-facing payload. No reviewer IDs, scores or private comments.
create table if not exists public.abstract_author_feedback (
  abstract_id uuid primary key references public.abstracts(id) on delete cascade,
  reviewed_revision_at timestamptz,
  body text not null check (char_length(body) between 1 and 24000),
  released_at timestamptz not null
);
alter table public.abstract_author_feedback enable row level security;
revoke all on public.abstract_author_feedback from public, anon, authenticated;
grant select on public.abstract_author_feedback to authenticated;

drop policy if exists abstract_author_feedback_read on public.abstract_author_feedback;
create policy abstract_author_feedback_read on public.abstract_author_feedback
  for select to authenticated using (
    (select private.has_role('organiser')) or exists (
      select 1 from public.abstracts a
      where a.id = abstract_author_feedback.abstract_id and a.user_id = (select auth.uid())
    )
  );

create or replace function private.release_abstract_author_feedback(
  p_abstract uuid, p_revision timestamptz, p_previous_release timestamptz, p_body text
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  current_revision timestamptz;
  previous_feedback public.abstract_author_feedback%rowtype;
  feedback_text text := btrim(p_body, E' \t\r\n');
begin
  if auth.uid() is null or not private.has_role('organiser') then
    raise exception 'Organiser role required' using errcode = '42501';
  end if;
  if feedback_text is null or char_length(feedback_text) not between 1 and 24000 then
    raise exception 'Invalid author feedback' using errcode = '22023';
  end if;

  -- Serialize against resubmissions and other organisers releasing the same abstract.
  select a.revision_submitted_at into current_revision
  from public.abstracts a where a.id = p_abstract for update;
  if not found then
    raise exception 'Abstract not found' using errcode = 'P0002';
  end if;
  if current_revision is distinct from p_revision then
    raise exception 'Abstract version has changed' using errcode = '40001';
  end if;

  select * into previous_feedback from public.abstract_author_feedback f where f.abstract_id = p_abstract;
  if previous_feedback.released_at is distinct from p_previous_release then
    raise exception 'Released feedback has changed' using errcode = '40001';
  end if;
  if not (previous_feedback.released_at is not null and previous_feedback.reviewed_revision_at is not distinct from current_revision)
     and not exists (
       select 1 from public.abstract_review_scorecards s join public.review_assignments r on r.id = s.assignment_id
       where s.abstract_id = p_abstract and s.rubric_version = 2
         and s.reviewed_revision_at is not distinct from current_revision and s.author_comments <> ''
     ) then
    raise exception 'No author comments for this version' using errcode = '55000';
  end if;

  insert into public.abstract_author_feedback (abstract_id, reviewed_revision_at, body, released_at)
  values (p_abstract, current_revision, feedback_text, clock_timestamp())
  on conflict (abstract_id) do update set reviewed_revision_at = excluded.reviewed_revision_at,
    body = excluded.body, released_at = excluded.released_at;
end
$$;

create or replace function public.release_conference_author_feedback(
  p_abstract uuid, p_revision timestamptz, p_previous_release timestamptz, p_body text
)
returns void language sql security invoker set search_path = '' as $$
  select private.release_abstract_author_feedback(p_abstract, p_revision, p_previous_release, p_body)
$$;

revoke all on function private.save_abstract_scorecard(uuid,timestamptz,jsonb,text,text,text),
  public.save_conference_abstract_scorecard(uuid,timestamptz,jsonb,text,text,text),
  private.release_abstract_author_feedback(uuid,timestamptz,timestamptz,text),
  public.release_conference_author_feedback(uuid,timestamptz,timestamptz,text)
from public, anon, authenticated;
grant execute on function private.save_abstract_scorecard(uuid,timestamptz,jsonb,text,text,text),
  public.save_conference_abstract_scorecard(uuid,timestamptz,jsonb,text,text,text),
  private.release_abstract_author_feedback(uuid,timestamptz,timestamptz,text),
  public.release_conference_author_feedback(uuid,timestamptz,timestamptz,text)
to authenticated;

notify pgrst, 'reload schema';

