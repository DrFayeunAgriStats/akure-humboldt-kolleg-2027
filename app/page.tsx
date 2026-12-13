import {ConferenceTimeline} from '@/components/ConferenceTimeline';
import {SiteHeader} from '@/components/SiteHeader';
import {SiteFooter} from '@/components/SiteFooter';
import {Contact, Hero, Welcome} from '@/components/home/HomeSections';
import {getPublicConferenceSettings, publicStatus} from '@/lib/public-settings';

export const metadata = {alternates: {canonical: '/'}};
// The registration status shown on the homepage is refreshed at most every minute.
export const revalidate = 60;

export default async function HomePage() {
  const settings = await getPublicConferenceSettings();
  const status = publicStatus(settings);
  return <>
    <a className="skip-link" href="#main">Skip to main content</a>
    <SiteHeader />
    <main id="main" className="home" tabIndex={-1}>
      <Hero status={status} />
      <div className="container conference-timeline">
        <ConferenceTimeline opensAt={settings.abstract_opens_at} deadline={settings.abstract_deadline} compact />
      </div>
      <Welcome />
      <Contact />
    </main>
    <SiteFooter />
  </>;
}
