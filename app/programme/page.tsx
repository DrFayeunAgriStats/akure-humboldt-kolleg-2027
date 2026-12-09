import {Shell} from '@/components/Shell';
import {getSupabaseServer,hasConfig} from '@/lib/supabase/server';
import {Schedule} from './schedule';

export const metadata={
 title:'Programme',
 description:'Scientific programme for Akure Humboldt Kolleg 2027, 15–18 March 2027 at FUTA, Akure.',
 alternates:{canonical:'/programme'}
};
export const dynamic='force-dynamic';

export default async function Page(){
  let sessions:any[]=[];
  if(hasConfig()){
    const db=await getSupabaseServer();
    const r=await db.from('sessions')
      .select('id,title,description,starts_at,ends_at,session_type,room').eq('published',true).order('starts_at');
    sessions=r.data||[];
  }
  return <Shell title="Programme" kicker="15–18 March 2027 · FUTA, Akure" intro="Monday 15 March is for arrival and the pre-conference workshop on grant writing. The three conference days run from Tuesday 16 to Thursday 18 March." wide>
    {sessions.length > 0 ? <>
      <p>All times are in West Africa Time (WAT).</p>
      <Schedule sessions={sessions} />
    </> : <>
      <dl className="detail-list plain-card">
        <div><dt>Monday 15 March</dt><dd>Arrival and pre-conference workshop on grant writing</dd></div>
        <div><dt>Tuesday 16 to Thursday 18 March</dt><dd>Scientific conference</dd></div>
      </dl>
      <p>The detailed schedule, including session times and speakers, will be published once confirmed.</p>
    </>}
  </Shell>;
}
