-- LOCAL TESTING ONLY. Exercise the upload, preview and anonymous release boundaries.
\set ON_ERROR_STOP on
\i supabase/tests/_helpers.sql
\i supabase/tests/fixtures/sample_data.sql

create temp table word_target as
select ra.id as assignment, ra.abstract_id as abstract, null::uuid as first_file, null::uuid as second_file,
  '{"document":"<anonymous markup>One reviewed paragraph</anonymous markup>","comments":"","threads":""}'::jsonb as draft,
  '{"document":"<approved markup>Only the approved review</approved markup>","comments":"","threads":""}'::jsonb as approval
from public.review_assignments ra;
grant select, update on word_target to authenticated;

set role anon;
select t.expect_error('select * from public.list_conference_word_reviews()', 'anonymous cannot list Word reviews', '42501');
select t.expect_error($$select * from public.get_conference_word_review('00000000-0000-0000-0000-000000000001')$$,
  'anonymous cannot download a Word review','42501');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000a','org.sample@sample.test');
set role authenticated;
select public.release_conference_abstract_blind_copy(abstract,null,'Blind title','Blind body.') from word_target;
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000d','reviewer.sample@sample.test');
set role authenticated;
select t.expect_error($$select public.save_conference_word_review(assignment,null,'Another title','Blind body.',draft) from word_target$$,
  'review must belong to the current blind copy','40001');
select t.expect_error($$select public.save_conference_word_review(assignment,'2026-12-30T12:00:00Z','Blind title','Blind body.',draft) from word_target$$,
  'stale abstract revision cannot receive a Word upload','40001');
select t.expect_error($$select public.save_conference_word_review('00000000-0000-0000-0000-000000000001',null,'Blind title','Blind body.',draft) from word_target$$,
  'reviewer cannot upload against another assignment','42501');
select t.expect_error($$select public.save_conference_word_review(assignment,null,'Blind title','Blind body.',draft || '{"hidden":"identity"}') from word_target$$,
  'unknown document fields are rejected','22023');
update word_target set first_file = public.save_conference_word_review(assignment,null,'Blind title','Blind body.',draft);
select t.expect_rows('select * from public.list_conference_word_reviews() where released_at is null',1,'reviewer sees their pending upload');
select t.expect_error($$select public.release_conference_word_review(first_file,approval) from word_target$$,
  'reviewers cannot release files','42501');
select t.expect_error('select * from private.abstract_word_reviews','reviewers cannot read the storage table','42501');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000b','author.one@sample.test');
set role authenticated;
select t.expect_rows($$select r.* from word_target t cross join lateral public.get_conference_word_review(t.first_file) r$$,0,
  'the author cannot read an unreleased upload');
select t.expect_rows($$select r.* from word_target t cross join lateral public.list_conference_word_reviews(t.abstract) r$$,0,
  'the author cannot list an unreleased upload');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000a','org.sample@sample.test');
set role authenticated;
select t.expect_rows($$select r.* from word_target t cross join lateral public.get_conference_word_review(t.first_file) r where r.document=t.draft$$,
  1,'an organiser can preview the pending upload');
select public.release_conference_word_review(first_file,approval) from word_target;
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000c','author.two@sample.test');
set role authenticated;
select t.expect_rows($$select r.* from word_target t cross join lateral public.get_conference_word_review(t.first_file) r$$,0,
  'another author cannot access the released Word review');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000b','author.one@sample.test');
set role authenticated;
select t.expect_rows($$select r.* from word_target t cross join lateral public.get_conference_word_review(t.first_file) r where r.document=t.approval$$,
  1,'the owner receives the organiser-approved snapshot only');
select t.expect_rows($$select r.* from word_target t cross join lateral public.list_conference_word_reviews(t.abstract) r
  where r.assignment_id is null and r.uploaded_at is null and r.released_at is not null$$,1,
  'author-facing listings omit the reviewer assignment and upload details');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000d','reviewer.sample@sample.test');
set role authenticated;
update word_target set second_file = public.save_conference_word_review(assignment,null,'Blind title','Blind body.',draft);
select t.expect_rows('select * from public.list_conference_word_reviews()',2,'a replacement is separate from the released file');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000b','author.one@sample.test');
set role authenticated;
select t.expect_rows($$select r.* from word_target t cross join lateral public.get_conference_word_review(t.second_file) r$$,0,
  'the replacement stays private until approved');
select t.expect_rows($$select r.* from word_target t cross join lateral public.get_conference_word_review(t.first_file) r where r.document=t.approval$$,
  1,'a pending replacement cannot change the released file');
reset role;

update public.abstract_blind_copies set released_at = released_at + interval '1 second';

select t.as_user('20000000-0000-0000-0000-00000000000a','org.sample@sample.test');
set role authenticated;
select t.expect_error($$select public.release_conference_word_review(second_file,approval) from word_target$$,
  'an organiser cannot release a review based on a superseded anonymous copy','40001');
reset role;
select 'WORD REVIEW FILES PASSED';

