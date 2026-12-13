import Link from 'next/link';
import {Shell} from '@/components/Shell';
import {CONTACT} from '@/lib/site-content';

export const metadata = {title: 'Committees', alternates: {canonical: '/committees'}};

export default function Page() {
  return <Shell title="Committees" intro="The conference committees oversee local arrangements and the scientific programme." wide>
    <div className="app-grid">
      <section className="plain-card" aria-labelledby="loc-title">
        <h2 id="loc-title">Local Organising Committee</h2>
        <p><strong>{CONTACT.name}</strong><br />{CONTACT.role}<br />{CONTACT.department}<br />{CONTACT.institution}</p>
        <p>The organisers will publish the full membership list once confirmed.</p>
      </section>
      <section className="plain-card" aria-labelledby="science-title">
        <h2 id="science-title">Scientific Committee</h2>
        <p>The committee oversees abstract review and the scientific programme. Its membership will be announced once confirmed.</p>
      </section>
    </div>
    <p className="action-row"><Link href="/contact" className="text-link">Contact the conference secretariat</Link></p>
  </Shell>;
}
