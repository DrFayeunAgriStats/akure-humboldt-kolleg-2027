-- LOCAL TESTING ONLY. Exercise scorecard RLS, rubric validation and version history.
\set ON_ERROR_STOP on
\i supabase/tests/_helpers.sql
\i supabase/tests/fixtures/sample_data.sql

create temporary table scorecard_target as
select ra.id as assignment, ra.abstract_id as abstract,
  '{"alignment":4,"originality":3,"objective":5,"methods":4,"results":3,"conclusions":4,"english":5}'::jsonb as ratings,
  '{"alignment":4,"originality":3,"significance":4,"objective":5,"methods":4,"evidence":3,"conclusions":4,"structure":4,"english":5,"implications":3}'::jsonb as previous_ratings
from public.review_assignments ra;
grant select on scorecard_target to authenticated, anon;

-- Existing assessments use the original rubric version.
insert into public.abstract_review_scorecards
  (assignment_id, abstract_id, reviewer_id, ratings, recommendation, comments)
select t.assignment,t.abstract,ra.reviewer_id,t.previous_ratings,'revise','An existing ten-criterion assessment.'
from scorecard_target t join public.review_assignments ra on ra.id=t.assignment;

set role anon;
select t.expect_error('select * from public.conference_anonymous_review_packets()', 'anonymous cannot read anonymous-copy packets', '42501');
select t.expect_error('select * from public.abstract_blind_copies', 'anonymous cannot read the anonymous-copy table', '42501');
select t.expect_error('select * from public.conference_review_scorecard_packets()', 'anonymous cannot read reviewer packets', '42501');
select t.expect_error('select * from public.abstract_review_scorecards', 'anonymous cannot read assessments', '42501');
select t.expect_error('select * from public.abstract_author_feedback', 'anonymous cannot see released feedback', '42501');
select t.expect_error($$select public.release_conference_author_feedback(abstract,null,null,'Anonymous feedback') from scorecard_target$$,
  'anonymous users cannot release feedback','42501');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000b','author.one@sample.test');
set role authenticated;
select t.expect_rows('select * from public.conference_review_scorecard_packets()',0,'author receives no blind packet');
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,ratings,'revise','Improve reporting of the design.') from scorecard_target$$, 'author cannot submit a reviewer assessment', '42501');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000d','reviewer.sample@sample.test');
set role authenticated;
select t.expect_rows('select * from public.conference_anonymous_review_packets() where title is null and body is null',1,'pending assignment reveals no submitted title or body');
select t.expect_rows('select * from public.conference_reviewer_assignments() where title is null and body is null and keywords is null and file_path is null',1,'legacy reviewer endpoint also withholds original content');
select t.expect_error($$select public.release_conference_abstract_blind_copy(abstract,null,'Unauthorised title','Unauthorised copy') from scorecard_target$$,'reviewer cannot release an anonymous copy','42501');
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,ratings,'revise','Improve reporting of the design.') from scorecard_target$$,'reviewer cannot score a pending copy','55000');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000a','org.sample@sample.test');
set role authenticated;
select public.release_conference_abstract_blind_copy(abstract,null,'Anonymous soil study','Fictional anonymous text for the assigned review.') from scorecard_target;
select t.expect_rows('select * from public.abstract_blind_copies',1,'organiser can view the released copy');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000d','reviewer.sample@sample.test');
set role authenticated;
select t.expect_rows('select * from public.abstract_blind_copies',0,'reviewer cannot read the copy table directly');
select t.expect_rows($$select * from public.conference_anonymous_review_packets() where title='Anonymous soil study' and body='Fictional anonymous text for the assigned review.'$$,1,'reviewer sees exactly the approved title and text');
select t.expect_rows($$select * from public.conference_review_scorecard_packets() where title='Anonymous soil study' and keywords is null and file_path is null$$,1,'the older scorecard endpoint also returns only approved content');
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,ratings-'english','revise','Improve reporting of the design.') from scorecard_target$$, 'missing criterion is rejected', '22023');
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,jsonb_set(ratings,'{methods}','6'),'revise','Improve reporting of the design.') from scorecard_target$$, 'out-of-range rating is rejected', '22023');
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,jsonb_set(ratings,'{methods}','"4"'),'revise','Improve reporting of the design.') from scorecard_target$$, 'text rating is rejected', '22023');
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,previous_ratings,'revise','A stale form uses ten criteria.') from scorecard_target$$, 'the earlier rubric cannot be submitted again', '22023');
select public.save_conference_abstract_scorecard(assignment,null,ratings,'revise','Improve reporting of the design.') from scorecard_target;
select public.save_conference_abstract_scorecard(assignment,null,ratings,'accept','The revised assessment comments are complete.') from scorecard_target;
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,ratings,'revise','','') from scorecard_target$$,
  'at least one feedback field is required','22023');
select public.save_conference_abstract_scorecard(assignment,null,ratings,'accept','','Please describe the sampling frame.') from scorecard_target;
select t.expect_rows($$select * from public.abstract_review_scorecards where comments='' and author_comments='Please describe the sampling frame.'$$,
  1,'reviewer can save an author comment without a confidential comment');
select public.save_conference_abstract_scorecard(assignment,null,ratings,'accept','Confidential committee concern.') from scorecard_target;
select t.expect_rows($$select * from public.abstract_review_scorecards where comments='Confidential committee concern.' and author_comments='Please describe the sampling frame.'$$,
  1,'an older review form cannot erase existing author comments');
select t.expect_error($$select public.release_conference_author_feedback(abstract,null,null,'Reviewer attempts to release feedback.') from scorecard_target$$,
  'assigned reviewer cannot release feedback','42501');
select t.expect_rows('select * from public.abstract_review_scorecards where recommendation = ''accept'' and reviewed_revision_at is null and rubric_version=2',1,'editing a scorecard updates the same original-version row');
select t.expect_error($$update public.abstract_review_scorecards set comments='Direct write bypass attempt denied'$$,'reviewer cannot bypass the validated save function','42501');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000b','author.one@sample.test');
set role authenticated;
select t.expect_rows('select * from public.abstract_review_scorecards',0,'author cannot read their reviewers’ scorecards');
select t.expect_rows('select * from public.abstract_author_feedback',0,'draft feedback is withheld from the author');
select t.expect_error($$select public.release_conference_author_feedback(abstract,null,null,'Author attempts to release feedback.') from scorecard_target$$,
  'the author cannot release reviewer feedback','42501');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000a','org.sample@sample.test');
set role authenticated;
select t.expect_rows('select * from public.abstract_review_scorecards',2,'organiser can read both rubric versions');
select t.ok((select c.ratings=t.previous_ratings and c.comments='An existing ten-criterion assessment.'
  from public.abstract_review_scorecards c join scorecard_target t on c.assignment_id=t.assignment
  where c.rubric_version=1), 'new scores preserve the historical ratings and comments');
select public.release_conference_author_feedback(abstract,null,null,'Please clarify how you selected the study sites.') from scorecard_target;
select t.expect_error($$select public.release_conference_author_feedback(abstract,null,null,'Stale preview') from scorecard_target$$,
  'a second organiser cannot overwrite feedback using an older preview','40001');
update public.abstracts set status='revision_requested',
  revision_request_id='10000000-0000-0000-0000-000000000011',
  revision_instructions='Clarify the methodology',revision_due_on=current_date+3
where id=(select abstract from scorecard_target);
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000c','author.two@sample.test');
set role authenticated;
select t.expect_rows('select * from public.abstract_author_feedback',0,'another author cannot see the released feedback');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000b','author.one@sample.test');
set role authenticated;
select t.expect_rows($$select * from public.abstract_author_feedback where body='Please clarify how you selected the study sites.'$$,
  1,'the author sees exactly the text the organiser approved');
select t.expect_rows('select * from public.abstract_review_scorecards',0,'release does not expose confidential notes, ratings or reviewer identity');
select t.expect_error($$update public.abstract_author_feedback set body='Author overwrite'$$,
  'the author cannot edit released feedback directly','42501');
select t.ok((select public.submit_abstract_revision(abstract,'10000000-0000-0000-0000-000000000011',
  'Revised synthetic abstract','A revised fictional abstract with an improved description of the research method.',
  'Clarified methodology.',null,false) from scorecard_target), 'author resubmits an abstract');
select t.expect_rows($$select * from public.abstract_author_feedback where reviewed_revision_at is null$$,
  1,'the original-version feedback remains visible after an author resubmits');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000d','reviewer.sample@sample.test');
set role authenticated;
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,ratings,'revise','A stale reviewer tab is tested.') from scorecard_target$$,'stale original-version tab cannot overwrite after revision','40001');
select t.expect_rows('select * from public.conference_anonymous_review_packets() where title is null and body is null and revision_submitted_at is not null',1,'new author revision automatically withholds the previous anonymous copy');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000a','org.sample@sample.test');
set role authenticated;
select t.expect_error($$select public.release_conference_abstract_blind_copy(abstract,null,'Stale title','Stale copy') from scorecard_target$$,'organiser cannot release a copy for a superseded version','40001');
select t.expect_error($$select public.release_conference_author_feedback(abstract,null,released_at,'Superseded version')
  from scorecard_target join public.abstract_author_feedback f on f.abstract_id=abstract$$,
  'the organiser cannot release feedback against a superseded version','40001');
select t.expect_error($$select public.release_conference_author_feedback(a.id,a.revision_submitted_at,f.released_at,'No current reviewer comment')
  from public.abstracts a join public.abstract_author_feedback f on f.abstract_id=a.id$$,
  'old reviewer notes do not qualify as feedback for a new revision','55000');
select public.release_conference_abstract_blind_copy(a.id,a.revision_submitted_at,'Revised anonymous title','New anonymous abstract text.')
from public.abstracts a join scorecard_target t on a.id=t.abstract;
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000d','reviewer.sample@sample.test');
set role authenticated;
select t.expect_rows($$select * from public.conference_anonymous_review_packets() where title='Revised anonymous title'$$,1,'reviewer sees the newly released anonymous revision');
select public.save_conference_abstract_scorecard(assignment_id,revision_submitted_at,ratings,'accept','Evidence is clear in the revised version.')
from public.conference_review_scorecard_packets() cross join scorecard_target;
select t.expect_rows('select * from public.abstract_review_scorecards where rubric_version=2',2,'each abstract version retains its own new scorecard');
select t.expect_rows('select * from public.abstract_review_scorecards where rubric_version=1',1,'the original rubric history still exists');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000a','org.sample@sample.test');
set role authenticated;
select t.expect_rows('select * from public.reviews where recommendation = ''revise''',1,'earlier four-criterion reviews are preserved');
select t.expect_rows($$select * from public.abstract_review_scorecards where rubric_version=1 and author_comments=''$$,
  1,'legacy comments are not copied to the author-facing field');
reset role;
delete from public.user_roles where user_id='20000000-0000-0000-0000-00000000000d';

select t.as_user('20000000-0000-0000-0000-00000000000d','reviewer.sample@sample.test');
set role authenticated;
select t.expect_rows('select * from public.abstract_review_scorecards',0,'former reviewer cannot read old scorecards');
select t.expect_error($$select public.save_conference_abstract_scorecard(assignment,null,ratings,'revise','Changes from a revoked reviewer.') from scorecard_target$$, 'former reviewer cannot save assessments', '42501');
reset role;
select 'ABSTRACT SCORECARDS PASSED';

