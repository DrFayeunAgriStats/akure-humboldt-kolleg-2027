-- Preserve scores recorded before the committee adopted the seven-criterion rubric.
-- Each reviewer can hold a historical and a current scorecard for the same abstract version.
alter table public.abstract_review_scorecards
  add column if not exists rubric_version smallint not null default 1 check (rubric_version in (1, 2));

create unique index if not exists abstract_scorecards_assignment_revision_rubric_idx
  on public.abstract_review_scorecards (assignment_id, reviewed_revision_at, rubric_version) nulls not distinct;

-- The replacement index is in place before removing the superseded uniqueness rule.
alter table public.abstract_review_scorecards
  drop constraint if exists abstract_review_scorecards_assignment_id_reviewed_revision__key;

create or replace function private.save_abstract_scorecard(
  p_assignment uuid, p_revision timestamptz, p_ratings jsonb, p_recommendation text, p_comments text
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  paper_id uuid;
  paper_revision timestamptz;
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
    (assignment_id, abstract_id, reviewer_id, reviewed_revision_at, rubric_version, ratings, recommendation, comments)
  values (p_assignment, paper_id, actor, paper_revision, 2, p_ratings, p_recommendation, btrim(p_comments))
  on conflict (assignment_id, reviewed_revision_at, rubric_version) do update
  set ratings = excluded.ratings, recommendation = excluded.recommendation,
      comments = excluded.comments, updated_at = now();
end
$$;

notify pgrst, 'reload schema';
