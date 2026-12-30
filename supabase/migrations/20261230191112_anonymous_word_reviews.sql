-- Store a sanitised Word review separately from the author's original submission.
create table if not exists private.abstract_word_reviews (
  id uuid primary key default gen_random_uuid(),
  abstract_id uuid not null references public.abstracts(id) on delete cascade,
  assignment_id uuid references public.review_assignments(id) on delete set null,
  revision_at timestamptz,
  blind_copy_at timestamptz not null,
  document jsonb not null,
  uploaded_at timestamptz not null default now(),
  released_document jsonb,
  released_at timestamptz,
  check ((released_document is null) = (released_at is null))
);
alter table private.abstract_word_reviews enable row level security;
revoke all on private.abstract_word_reviews from public, anon, authenticated;
create index if not exists abstract_word_reviews_abstract_idx on private.abstract_word_reviews (abstract_id);
create index if not exists abstract_word_reviews_assignment_idx on private.abstract_word_reviews (assignment_id);

create or replace function private.valid_word_review(p_document jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
begin
  return case when jsonb_typeof(p_document) = 'object' then
    p_document - array['document','comments','threads'] = '{}'::jsonb
    and jsonb_typeof(p_document->'document') = 'string'
    and jsonb_typeof(p_document->'comments') = 'string'
    and jsonb_typeof(p_document->'threads') = 'string'
    and octet_length(p_document::text) between 30 and 1100000
    else false end;
end
$$;
revoke all on function private.valid_word_review(jsonb) from public, anon, authenticated;

create or replace function private.save_abstract_word_review(
  p_assignment uuid, p_revision timestamptz, p_title text, p_body text, p_document jsonb
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  paper_id uuid;
  paper_revision timestamptz;
  copy_at timestamptz;
  review_id uuid;
begin
  if actor is null or not private.has_role('reviewer') then
    raise exception 'Reviewer role required' using errcode = '42501';
  end if;
  if not coalesce(private.valid_word_review(p_document), false) then
    raise exception 'Invalid Word review' using errcode = '22023';
  end if;
  select a.id, a.revision_submitted_at into paper_id, paper_revision
  from public.review_assignments ra join public.abstracts a on a.id = ra.abstract_id
  where ra.id = p_assignment and ra.reviewer_id = actor and (a.is_demo or a.user_id is distinct from actor)
  for update of a, ra;
  if not found then
    raise exception 'Review assignment not available' using errcode = '42501';
  end if;
  if paper_revision is distinct from p_revision then
    raise exception 'Abstract version has changed' using errcode = '40001';
  end if;
  select b.released_at into copy_at from public.abstract_blind_copies b
  where b.abstract_id = paper_id and b.revision_at is not distinct from paper_revision
    and b.title = p_title and b.body = p_body;
  if not found then
    raise exception 'The anonymous copy has changed' using errcode = '40001';
  end if;

  delete from private.abstract_word_reviews f where f.assignment_id = p_assignment and f.released_at is null;
  insert into private.abstract_word_reviews (abstract_id, assignment_id, revision_at, blind_copy_at, document)
  values (paper_id, p_assignment, paper_revision, copy_at, p_document) returning id into review_id;
  return review_id;
end
$$;

create or replace function private.list_abstract_word_reviews(p_abstract uuid)
returns table(id uuid, abstract_id uuid, assignment_id uuid, uploaded_at timestamptz,
  released_at timestamptz, current_version boolean, can_release boolean)
language sql stable security definer set search_path = '' as $$
  with viewer as (
    select auth.uid() as actor, private.has_role('organiser') as organiser, private.has_role('reviewer') as reviewer
  )
  select f.id, f.abstract_id,
    case when viewer.organiser or (viewer.reviewer and ra.reviewer_id = viewer.actor) then f.assignment_id end,
    case when viewer.organiser or (viewer.reviewer and ra.reviewer_id = viewer.actor) then f.uploaded_at end,
    f.released_at, f.revision_at is not distinct from a.revision_submitted_at,
    viewer.organiser and f.released_at is null and ra.id is not null
      and f.revision_at is not distinct from a.revision_submitted_at and coalesce(b.released_at = f.blind_copy_at, false)
  from private.abstract_word_reviews f join public.abstracts a on a.id = f.abstract_id
  left join public.review_assignments ra on ra.id = f.assignment_id
  left join public.abstract_blind_copies b on b.abstract_id = a.id and b.revision_at is not distinct from a.revision_submitted_at
  cross join viewer
  where viewer.actor is not null and (p_abstract is null or a.id = p_abstract)
    and ((viewer.organiser and (ra.id is not null or f.released_at is not null))
      or (viewer.reviewer and ra.reviewer_id = viewer.actor)
      or (a.user_id = viewer.actor and f.released_at is not null))
  order by f.uploaded_at desc, f.id
$$;

create or replace function private.get_abstract_word_review(p_file uuid)
returns table(abstract_id uuid, serial_number bigint, is_demo boolean, document jsonb)
language sql stable security definer set search_path = '' as $$
  with viewer as (select auth.uid() as actor, private.has_role('organiser') as organiser)
  select a.id, a.serial_number, a.is_demo, case when f.released_at is not null then f.released_document else f.document end
  from private.abstract_word_reviews f join public.abstracts a on a.id = f.abstract_id
  cross join viewer
  where f.id = p_file and viewer.actor is not null
    and (viewer.organiser or (a.user_id = viewer.actor and f.released_at is not null))
$$;

create or replace function private.release_abstract_word_review(p_file uuid, p_document jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  paper_id uuid;
  review_assignment uuid;
  current_revision timestamptz;
begin
  if auth.uid() is null or not private.has_role('organiser') then
    raise exception 'Organiser role required' using errcode = '42501';
  end if;
  if not coalesce(private.valid_word_review(p_document), false) then
    raise exception 'Invalid Word review' using errcode = '22023';
  end if;

  -- The same abstract lock serialises review uploads, blind-copy updates and revisions.
  select a.id, a.revision_submitted_at into paper_id, current_revision
  from public.abstracts a join private.abstract_word_reviews f on f.abstract_id = a.id
  where f.id = p_file for update of a;
  if not found then
    raise exception 'Word review has changed' using errcode = '40001';
  end if;
  select f.assignment_id into review_assignment
  from private.abstract_word_reviews f join public.review_assignments ra on ra.id = f.assignment_id
  join public.abstract_blind_copies b on b.abstract_id = f.abstract_id and b.revision_at is not distinct from current_revision
  where f.id = p_file and f.revision_at is not distinct from current_revision
    and f.blind_copy_at = b.released_at and f.released_at is null
  for share of ra;
  if not found then
    raise exception 'Word review has changed or was released' using errcode = '40001';
  end if;

  delete from private.abstract_word_reviews f
    where f.assignment_id = review_assignment and f.revision_at is not distinct from current_revision
      and f.released_at is not null;
  update private.abstract_word_reviews f set released_document = p_document, released_at = now() where f.id = p_file;
  return paper_id;
end
$$;

create or replace function public.save_conference_word_review(
  p_assignment uuid, p_revision timestamptz, p_title text, p_body text, p_document jsonb
)
returns uuid language sql security invoker set search_path = '' as $$
  select private.save_abstract_word_review(p_assignment, p_revision, p_title, p_body, p_document)
$$;
create or replace function public.list_conference_word_reviews(p_abstract uuid default null)
returns table(id uuid, abstract_id uuid, assignment_id uuid, uploaded_at timestamptz,
  released_at timestamptz, current_version boolean, can_release boolean)
language sql stable security invoker set search_path = '' as $$
  select * from private.list_abstract_word_reviews(p_abstract)
$$;
create or replace function public.get_conference_word_review(p_file uuid)
returns table(abstract_id uuid, serial_number bigint, is_demo boolean, document jsonb)
language sql stable security invoker set search_path = '' as $$
  select * from private.get_abstract_word_review(p_file)
$$;
create or replace function public.release_conference_word_review(p_file uuid, p_document jsonb)
returns uuid language sql security invoker set search_path = '' as $$
  select private.release_abstract_word_review(p_file, p_document)
$$;

revoke all on function private.save_abstract_word_review(uuid,timestamptz,text,text,jsonb),
  private.list_abstract_word_reviews(uuid), private.get_abstract_word_review(uuid), private.release_abstract_word_review(uuid,jsonb),
  public.save_conference_word_review(uuid,timestamptz,text,text,jsonb),
  public.list_conference_word_reviews(uuid), public.get_conference_word_review(uuid), public.release_conference_word_review(uuid,jsonb)
from public, anon, authenticated;
grant execute on function private.save_abstract_word_review(uuid,timestamptz,text,text,jsonb),
  private.list_abstract_word_reviews(uuid), private.get_abstract_word_review(uuid), private.release_abstract_word_review(uuid,jsonb),
  public.save_conference_word_review(uuid,timestamptz,text,text,jsonb),
  public.list_conference_word_reviews(uuid), public.get_conference_word_review(uuid), public.release_conference_word_review(uuid,jsonb)
to authenticated;

notify pgrst, 'reload schema';

