-- Local-only RLS and grant test; no provider request and no real abstracts.
\set ON_ERROR_STOP on
\i supabase/tests/_helpers.sql
insert into auth.users(id,email) values
  ('00000000-0000-0000-0000-0000000000a7','org-ai@example.org'),
  ('00000000-0000-0000-0000-0000000000b7','author-ai@example.org'),
  ('00000000-0000-0000-0000-0000000000c7','reviewer-ai@example.org');
insert into public.user_roles(user_id,role) values
  ('00000000-0000-0000-0000-0000000000a7','organiser'),
  ('00000000-0000-0000-0000-0000000000c7','reviewer');
insert into public.abstracts(user_id,author_name,email,institution,title,body,track,presentation_type,is_demo)
values ('00000000-0000-0000-0000-0000000000b7','Synthetic Author','author-ai@example.org','Example University','Synthetic study of crop yield','Synthetic test only.',1,'oral',false);
select t.ok((select not ai_review_consent from public.abstracts),'submission defaults to no AI consent');
insert into public.abstract_ai_reviews(abstract_id,status,attempts,input_hash,model,rubric_version,started_at,finished_at,assessment,total)
select id,'completed',1,repeat('a',64),'synthetic-model','test',now(),now(),'{}'::jsonb,42 from public.abstracts;
select t.ok(not has_table_privilege('anon','public.abstract_ai_reviews','SELECT'),'anon cannot read AI results');
select t.ok(not has_table_privilege('authenticated','public.abstract_ai_reviews','INSERT')
  and not has_table_privilege('authenticated','public.abstract_ai_reviews','UPDATE')
  and not has_table_privilege('authenticated','public.abstract_ai_reviews','DELETE'),'clients cannot write AI results');
select t.ok(has_table_privilege('service_role','public.abstract_ai_reviews','INSERT')
  and has_table_privilege('service_role','public.abstract_ai_reviews','UPDATE'),'worker can write AI results');
select t.ok(not has_column_privilege('authenticated','public.abstracts','ai_review_consent','UPDATE'),'client cannot silently opt old record into AI');
select t.as_user('00000000-0000-0000-0000-0000000000b7','author-ai@example.org');
set role authenticated;
select t.expect_rows('select * from public.abstract_ai_reviews',0,'author cannot read AI results');
reset role;
select t.as_user('00000000-0000-0000-0000-0000000000c7','reviewer-ai@example.org');
set role authenticated;
select t.expect_rows('select * from public.abstract_ai_reviews',0,'reviewer cannot see AI results');
reset role;
select t.as_user('00000000-0000-0000-0000-0000000000a7','org-ai@example.org');
set role authenticated;
select t.expect_rows('select * from public.abstract_ai_reviews',1,'organiser can see advisory result');
select t.expect_error('update public.abstract_ai_reviews set total=99','organiser cannot write AI score','42501');
reset role;
select t.ok((select status='submitted' from public.abstracts),'AI scores have no effect on abstract status');
select 'AI REVIEW SECURITY BOUNDARIES PASSED';
