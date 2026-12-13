import {CONFERENCE} from '@/lib/site-content';
import {Venue} from '@/components/home/HomeSections';

export const metadata = {title: 'Venue', description: `Directions to ${CONFERENCE.venue} for ${CONFERENCE.name}.`, alternates: {canonical: '/venue'}};

export default function Page() {
  return <Venue />;
}
