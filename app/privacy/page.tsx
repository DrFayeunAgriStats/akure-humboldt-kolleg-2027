import Link from 'next/link';
import {Shell} from '@/components/Shell';

export const metadata = {
  title: 'Privacy notice',
  description: 'How FUTA Humboldt Kolleg, 2027 collects, uses and protects the personal information of participants, authors and reviewers.',
  alternates: {canonical: '/privacy'}
};

// NOTE FOR THE ORGANISING COMMITTEE: this notice should be reviewed and approved by
// the LOC (and FUTA's data-protection contact) before official registration opens.
export default function Page() {
  return <Shell title="Privacy notice" kicker="FUTA Humboldt Kolleg, 2027" intro="How we collect, use and protect the information of participants, authors and reviewers.">
    <div className="prose">
      <h2>Who is responsible</h2>
      <p>This website is operated for the Local Organising Committee of FUTA Humboldt Kolleg, 2027, hosted by the
        Federal University of Technology, Akure (FUTA), by Able-Flourish Digital Solutions. The conference convener is
        Prof. Jonathan C. Onyekwelu, Department of Forestry and Wood Technology, FUTA. Questions about your information:
        {' '}<a href="mailto:jconyekwelu@futa.edu.ng">jconyekwelu@futa.edu.ng</a>.</p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Sign-in:</strong> your email address identifies your account. You sign in with a password.</li>
        <li><strong>Registration:</strong> name, institution, country, delegate category and your answers about Humboldt status and participation. City and phone number are optional.</li>
        <li><strong>Workshop applications:</strong> name, account email, institution, PhD status, award date if applicable and your reason for applying.</li>
        <li><strong>Abstracts:</strong> title, authors, institution, abstract text, keywords, presentation preference and any attachment you upload.</li>
        <li><strong>Peer review:</strong> reviewers' scores and comments on the abstracts assigned to them.</li>
      </ul>
      <p>No payment information is collected: participation is free.</p>

      <h2>Who can see it</h2>
      <ul>
        <li>You can see your registration, abstracts and workshop application status in your portal.</li>
        <li>Authorised organisers can see workshop applications to select participants and can see registrations, abstracts and reviews to run the Kolleg.</li>
        <li>Reviewers see only the abstracts assigned to them, without author names, and the attachments for those abstracts.</li>
        <li>Attachments are stored privately and are opened through short-lived secure links.</li>
        <li>An abstract is published in the public abstract book only if it is accepted and the committee releases it.</li>
      </ul>

      <h2>Optional AI preliminary abstract assessment</h2>
      <p>If the LOC enables this feature and you opt in at submission, your abstract title, text and chosen sub-theme may be processed by an external model through Vercel AI Gateway to assist scientific screening. We remove known identifiers where possible, but research text may still identify people or institutions. Do not include confidential personal information in text you opt to send. Files, contact details and author/institution fields are not sent as separate inputs. AI results are held for authorised organisers only, separate from independent human review. Declining consent does not affect submission or human review. Contact the convener to withdraw future use or request deletion.</p>
      <p>The LOC will approve the model, provider data-handling arrangements and spending limit before enabling the feature. AI never decides acceptance, rejection or publication.</p>
      <h2>Photographs and video</h2>
      <p>We use photographs or video of you in conference communications only if you give separate, optional consent when registering.</p>

      <h2>Retention and your choices</h2>
      <p>The <a href="https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf">Nigeria Data Protection Act 2023</a> sets out rights concerning your personal data. You can contact the convener about how we handle your information or raise a concern with the <a href="https://ndpc.gov.ng/">Nigeria Data Protection Commission</a>.</p>
      <p>Registration, workshop application and abstract information is kept for as long as needed to organise the Kolleg and its follow-up
        reporting, then deleted or anonymised as decided by the organising committee. You can ask to see, correct or
        delete your information by emailing the convener.</p>

      <p><Link href="/">Return to the conference homepage</Link></p>
    </div>
  </Shell>;
}
