import {CONFERENCE} from '@/lib/site-content';
import Link from 'next/link';
import {Shell} from '@/components/Shell';
import {getSupabaseServer,hasConfig} from '@/lib/supabase/server';
import {WORKSHOP_DATE, WORKSHOP_PLACES} from '@/lib/workshop';
import {Schedule} from './schedule';

export const metadata={
 title:'Programme',
 description: `Scientific programme for ${CONFERENCE.name}, ${CONFERENCE.dates} at ${CONFERENCE.venueShort}.`,
 alternates:{canonical:'/programme'}
};
export const dynamic='force-dynamic';

const programmeDays = [
  {
    date: 'Monday, 15 March 2027',
    activities: [
      'Arrival and registration',
      'Hands-on pre-conference workshop on writing research proposals for selected early-career researchers and final-stage PhD candidates',
      'Scientific exhibition and interaction with stakeholders'
    ]
  },
  {
    date: 'Tuesday, 16 March 2027',
    activities: [
      'Opening ceremony',
      'Keynote address',
      'Plenary and lead paper presentations',
      'Cultural night'
    ]
  },
  {
    date: 'Wednesday, 17 March 2027',
    activities: [
      'Lead paper presentation',
      'Plenary paper presentations',
      'Technical paper presentations in parallel sessions',
      'Panel discussion',
      'German and Alexander von Humboldt (AvH) evening'
    ]
  },
  {
    date: 'Thursday, 18 March 2027',
    activities: [
      'Plenary paper presentation',
      'Technical paper presentations',
      'Conference wrap-up and closing'
    ]
  }
];

export default async function Page(){
  let sessions:any[]=[];
  if(hasConfig()){
    const db=await getSupabaseServer();
    const r=await db.from('sessions')
      .select('id,title,description,starts_at,ends_at,session_type,room').eq('published',true).order('starts_at');
    sessions=r.data||[];
  }
  return <Shell title="Programme" kicker={`${CONFERENCE.dates} · ${CONFERENCE.venueShort}`} wide>
    {sessions.length === 0 && <p>Session times and speaker details will be published once confirmed.</p>}
    <section className="plain-card" aria-labelledby="workshop-application-link">
      <h2 id="workshop-application-link">Pre-conference proposal-writing workshop</h2>
      <p>{WORKSHOP_DATE}. Participation is free for the {WORKSHOP_PLACES} applicants selected by the organising committee.</p>
      <Link className="app-button" href="/pre-conference">Apply for the pre-conference workshop</Link>
    </section>
    <section aria-labelledby="daily-programme">
      <h2 id="daily-programme">Daily programme</h2>
      <div className="app-grid programme-days">
        {programmeDays.map(day => <article key={day.date} className="plain-card">
          <h3>{day.date}</h3>
          <ul>{day.activities.map(activity => <li key={activity}>{activity}</li>)}</ul>
        </article>)}
      </div>
      <aside className="plain-card" aria-labelledby="additional-arrangements">
        <h3 id="additional-arrangements">Field excursion and departure</h3>
        <p>A field excursion is planned. The organisers will confirm the excursion itinerary and departure arrangements in the full programme.</p>
      </aside>
    </section>
    {sessions.length > 0 ? <section aria-labelledby="session-schedule">
      <h2 id="session-schedule">Session schedule</h2>
      <p>All times are in West Africa Time (WAT).</p>
      <Schedule sessions={sessions} />
    </section> : null}
  </Shell>;
}
