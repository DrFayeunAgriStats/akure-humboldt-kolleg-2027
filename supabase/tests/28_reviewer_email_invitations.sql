-- LOCAL TESTING ONLY. An email-based invitation gives just the reviewer role.
\set ON_ERROR_STOP on
\i supabase/tests/_helpers.sql
\i supabase/tests/fixtures/sample_data.sql

set role anon;
select t.expect_error('select public.activate_conference_reviewer_invitation()', 'anonymous callers cannot activate access', '42501');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000b','author.one@sample.test');
set role authenticated;
select t.expect_error($$select public.authorise_conference_reviewer('new-reviewer@sample.test')$$, 'authors cannot approve a reviewer email', '42501');
select t.expect_error('select * from public.pending_conference_reviewer_invitations()', 'authors cannot list invitations', '42501');
select t.expect_error($$select public.cancel_conference_reviewer_invitation('new-reviewer@sample.test')$$, 'authors cannot cancel invitations', '42501');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000a','org.sample@sample.test');
set role authenticated;
select t.expect_error($$select public.authorise_conference_reviewer('org.sample@sample.test')$$, 'organisers cannot approve themselves', '42501');
select t.ok(public.authorise_conference_reviewer(' New-Reviewer@Sample.Test ') is null, 'organiser can approve an email with no account');
select t.ok(public.authorise_conference_reviewer('cancelled@sample.test') is null, 'a second new email can be approved');
select t.ok(public.cancel_conference_reviewer_invitation('Cancelled@Sample.Test'), 'organiser can cancel a pending invitation');
select t.expect_rows($$select * from public.pending_conference_reviewer_invitations() where email='new-reviewer@sample.test'$$,1,'pending invitation appears by normalised email');
reset role;

insert into auth.users (id,email,email_confirmed_at) values
  ('20000000-0000-0000-0000-00000000000e','new-reviewer@sample.test',null),
  ('20000000-0000-0000-0000-00000000000f','cancelled@sample.test',now());

select t.as_user('20000000-0000-0000-0000-00000000000f','new-reviewer@sample.test');
set role authenticated;
select t.ok(not public.activate_conference_reviewer_invitation(), 'a cancelled or different user cannot claim an invitation by supplying the invited email as a claim');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000e','new-reviewer@sample.test');
set role authenticated;
select t.ok(not public.activate_conference_reviewer_invitation(), 'an unverified email cannot activate reviewer access');
select t.expect_error('select * from private.conference_reviewer_invitations', 'reviewers cannot query the pending table', '42501');
reset role;

update auth.users set email_confirmed_at=now() where id='20000000-0000-0000-0000-00000000000e';
set role authenticated;
select t.ok(public.activate_conference_reviewer_invitation(), 'the verified invitee can join as a reviewer');
select t.ok(private.has_role('reviewer') and not private.has_role('organiser'), 'activation grants reviewer access only');
select t.ok(not public.activate_conference_reviewer_invitation(), 'the confirmed invitation is consumed');
select t.expect_rows('select * from public.conference_anonymous_review_packets()',0,'new reviewer cannot see unassigned abstracts');
reset role;

select t.as_user('20000000-0000-0000-0000-00000000000a','org.sample@sample.test');
set role authenticated;
select t.expect_rows('select * from public.pending_conference_reviewer_invitations()',0,'accepted and cancelled invitations do not stay pending');
select t.ok(public.authorise_conference_reviewer('author.two@sample.test') is null, 'an existing unconfirmed account remains pending');
reset role;

update auth.users set email_confirmed_at=now() where id='20000000-0000-0000-0000-00000000000c';
set role authenticated;
select t.ok(public.authorise_conference_reviewer('author.two@sample.test')='20000000-0000-0000-0000-00000000000c', 'an already verified account is granted access immediately');
select t.expect_rows('select * from public.pending_conference_reviewer_invitations()',0,'immediate grant clears the pending invitation');
reset role;

select t.ok(not exists(select from public.registrations where email='new-reviewer@sample.test'), 'reviewer activation creates no participant registration');
select t.expect_rows('select * from t.guard_anon_violations()',0,'no anonymous RPC access');
select t.expect_rows('select * from t.guard_authenticated_violations()',0,'only approved RPC signatures are exposed');
