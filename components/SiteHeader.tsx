import {getPublicationStatus} from '@/lib/publication-status';
import {SiteNavigation} from './SiteNavigation';

export async function SiteHeader() {
  return <SiteNavigation publication={await getPublicationStatus()} />;
}
