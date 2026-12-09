import {redirect} from 'next/navigation';
import {Shell} from '@/components/Shell';
import {getPublicationStatus} from '@/lib/publication-status';
import {getSupabaseServer, hasConfig} from '@/lib/supabase/server';
import {isThemeTrack, THEMES} from '@/lib/themes';

export const metadata = {
  title: 'Abstract book',
  description: 'Peer-reviewed abstracts accepted for Akure Humboldt Kolleg 2027, published after committee approval.',
  alternates: {canonical: '/abstracts'}
};
export const dynamic = 'force-dynamic';

async function getAbstracts(track?: string) {
  if (!hasConfig()) return [];
  const db = await getSupabaseServer();
  let query = db.from('public_abstracts')
    .select('id,serial_number,title,body,author_name,institution,track,presentation_type,keywords')
    .order('serial_number');
  if (track) query = query.eq('track', Number(track));
  const {data} = await query;
  return data ?? [];
}

export default async function Page({searchParams}: {searchParams: Promise<{track?: string}>}) {
  const params = await searchParams;
  const track = typeof params.track === 'string' && /^\d$/.test(params.track) && isThemeTrack(Number(params.track)) ? params.track : undefined;
  const abstracts = await getAbstracts(track);
  if (!abstracts.length && (!track || !(await getPublicationStatus()).abstracts)) redirect('/submit');

  return <Shell title="Abstract book" kicker="Peer-reviewed abstracts" intro="Abstracts accepted and released by the scientific committee." wide>
    <div className="filter-row">
      <a className="pill" href="/abstracts" aria-current={!track ? 'page' : undefined}>All sub-themes</a>
      {THEMES.map((theme, index) => {
        const number = String(index + 1);
        return <a key={theme} className="pill" title={theme} href={'/abstracts?track=' + number}
          aria-current={track === number ? 'page' : undefined}>Sub-theme {number}</a>;
      })}
    </div>
    {abstracts.length ? abstracts.map(paper => <article key={paper.id} className="plain-card">
      <span className="eyebrow-small">AKH-ABS-{String(paper.serial_number).padStart(4, '0')} · Sub-theme {paper.track} · {paper.presentation_type}</span>
      <h3>{paper.title}</h3>
      <p><b>{paper.author_name}</b> · {paper.institution}</p>
      <p>{paper.body}</p>
      {Array.isArray(paper.keywords) && paper.keywords.length > 0 && <p className="help">{paper.keywords.join(', ')}</p>}
    </article>) : <div className="message">No published abstracts match this sub-theme.</div>}
  </Shell>;
}
