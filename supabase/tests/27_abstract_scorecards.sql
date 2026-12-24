-- LOCAL TESTING ONLY. Exercise scorecard RLS, rubric validation and version history.
\set ON_ERROR_STOP on
\i supabase/tests/_helpers.sql
\i supabase/tests/fixtures/sample_data.sql

create temporary table scorecard_target as
select ra.id as assignment, ra.abstract_id as abstract,
  '{"alignment":4,"originality":3,"significance":4,"objective":5,"methods":4,"evidence":3,"conclusions":4,"structure":4,"english":5,"implications":3}'::jsonb as ratings
from public.review_assignments ra;
grant select on scorecard_target to authenticated, anon;

set role anon;
select t.expect_error('select * from public.conference_review_scorecard_packets()', 'anonymous cannot read reviewer packets', '42501');
select t.expect_error('select * from public.abstract_review_scorecards', 'anonymous cannot read assessments', '42501');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000b','author.one@sample.test');
set role authenticated;
select t.expect_rows('select * from public.conference_review_scorecard_packets()',0,'author receives no blind packet');
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,ratings,'revise','Improve reporting of the design.') from scorecard_target$$, 'author cannot submit a reviewer assessment', '42501');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000d','reviewer.sample@sample.test');
set role authenticated;
select t.expect_rows('select * from public.conference_review_scorecard_packets()',1,'reviewer receives the assigned abstract version');
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,ratings-'english','revise','Improve reporting of the design.') from scorecard_target$$, 'missing criterion is rejected', '22023');
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,jsonb_set(ratings,'{methods}','6'),'revise','Improve reporting of the design.') from scorecard_target$$, 'out-of-range rating is rejected', '22023');
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,jsonb_set(ratings,'{methods}','"4"'),'revise','Improve reporting of the design.') from scorecard_target$$, 'text rating is rejected', '22023');
select public.save_conference_abstract_scorecard(assignment,null,ratings,'revise','Improve reporting of the design.') from scorecard_target;
select public.save_conference_abstract_scorecard(assignment,null,ratings,'accept','The revised assessment comments are complete.') from scorecard_target;
select t.expect_rows('select * from public.abstract_review_scorecards where recommendation = ''accept'' and reviewed_revision_at is null',1,'editing a scorecard updates the same original-version row');
select t.expect_error($$update public.abstract_review_scorecards set comments='Direct write bypass attempt denied'$$,'reviewer cannot bypass the validated save function','42501');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000b','author.one@sample.test');
set role authenticated;
select t.expect_rows('select * from public.abstract_review_scorecards',0,'author cannot read their reviewers’ scorecards');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000a','org.sample@sample.test');
set role authenticated;
select t.expect_rows('select * from public.abstract_review_scorecards',1,'organiser can read completed scorecards');
update public.abstracts set status='revision_requested',
  revision_request_id='10000000-0000-0000-0000-000000000011',
  revision_instructions='Clarify the methodology',revision_due_on=current_date+3
where id=(select abstract from scorecard_target);
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000b','author.one@sample.test');
set role authenticated;
select t.ok((select public.submit_abstract_revision(abstract,'10000000-0000-0000-0000-000000000011',
  'Revised synthetic abstract','A revised fictional abstract with an improved description of the research method.',
  'Clarified methodology.',null,false) from scorecard_target), 'author resubmits an abstract');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000d','reviewer.sample@sample.test');
set role authenticated;
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,ratings,'revise','A stale reviewer tab is tested.') from scorecard_target$$,'stale original-version tab cannot overwrite after revision','40001');
select public.save_conference_abstract_scorecard(assignment_id,revision_submitted_at,ratings,'accept','Evidence is clear in the revised version.')
from public.conference_review_scorecard_packets() cross join scorecard_target;
select t.expect_rows('select * from public.abstract_review_scorecards',2,'each abstract version retains its own scorecard');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000a','org.sample@sample.test');
set role authenticated;
select t.expect_rows('select * from public.reviews where recommendation = ''revise''',1,'earlier four-criterion reviews are preserved');
reset role;
delete from public.user_roles where user_id='20000000-0000-0000-0000-00000000000d';

select t.as_user('20000000-0000-0000-0000-00000000000d','reviewer.sample@sample.test');
set role authenticated;
select t.expect_rows('select * from public.abstract_review_scorecards',0,'former reviewer cannot read old scorecards');
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,ratings,'revise','Changes from a revoked reviewer.') from scorecard_target$$, 'former reviewer cannot save assessments', '42501');
reset role;
select 'ABSTRACT SCORECARDS PASSED';
