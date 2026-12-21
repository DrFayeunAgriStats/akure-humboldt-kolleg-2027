-- Additive, re-runnable; no legacy submissions are opted in.
alter table public.abstracts add column if not exists ai_review_consent boolean not null default false;

create table if not exists public.abstract_ai_reviews (
  abstract_id uuid primary key references public.abstracts(id) on delete cascade,
  status text not null check (status in ('running','completed','failed')),
  attempts smallint not null check (attempts between 1 and 2),
  input_hash text not null check (char_length(input_hash)=64),
  model text not null,
  rubric_version text not null,
  started_at timestamptz not null,
  finished_at timestamptz,
  assessment jsonb,
  total smallint check (total between 0 and 100),
  check ((status='completed') = (assessment is not null and total is not null))
);
alter table public.abstract_ai_reviews enable row level security;
revoke all on public.abstract_ai_reviews from public, anon, authenticated;
grant select on public.abstract_ai_reviews to authenticated;
grant select, insert, update on public.abstract_ai_reviews to service_role;
drop policy if exists abstract_ai_reviews_organiser_read on public.abstract_ai_reviews;
create policy abstract_ai_reviews_organiser_read on public.abstract_ai_reviews
  for select to authenticated using ((select private.has_role('organiser')));
notify pgrst, 'reload schema';
