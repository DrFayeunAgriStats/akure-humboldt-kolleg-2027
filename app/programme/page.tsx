import {Shell} from '@/components/Shell';
import {getSupabaseServer,hasConfig} from '@/lib/supabase/server';
import {Schedule} from './schedule';

export const metadata={
 title:'Programme',
 description:'Scientific programme for Akure Humboldt Kolleg 2027, 15–18 March 2027 at FUTA, Akure.',
 alternates:{canonical:'/programme'}
};
export const dynamic='force-dynamic';

const programmeDays = [
  {
    date: 'Monday, 15 March 2027',
    activities: [
      'Arrival and registration',
      'Hands-on pre-conference training in writing quality research proposals for early-career scientists and graduate students',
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
  return <Shell title="Programme" kicker="15–18 March 2027 · FUTA, Akure" intro="Monday 15 March is for arrival and the pre-conference workshop on grant writing. The three conference days run from Tuesday 16 to Thursday 18 March." wide>
    <section aria-labelledby="daily-programme">
      <h2 id="daily-programme">Daily programme</h2>
      <div className="app-grid">
        {programmeDays.map(day => <article key={day.date} className="plain-card">
          <h3>{day.date}</h3>
          <ul>{day.activities.map(activity => <li key={activity}>{activity}</li>)}</ul>
        </article>)}
      </div>
    </section>
    {sessions.length > 0 ? <section aria-labelledby="session-schedule">
      <h2 id="session-schedule">Session schedule</h2>
      <p>All times are in West Africa Time (WAT).</p>
      <Schedule sessions={sessions} />
    </section> : <p>Session times and speaker details will be published once confirmed.</p>}
  </Shell>;
}
