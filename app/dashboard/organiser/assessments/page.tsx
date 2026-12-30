import Link from 'next/link';
import {Shell} from '@/components/Shell';
import {getSupabaseServer, requireRole} from '@/lib/supabase/server';
import {abstractReference} from '@/lib/conference-mode-shared';
import {THEMES} from '@/lib/themes';
import {CURRENT_RUBRIC_VERSION, displayScore, PREVIOUS_CRITERIA, REVIEW_CRITERIA, REVIEW_RECOMMENDATIONS, sameAbstractVersion, type Recommendation} from '@/lib/abstract-scorecard';
import {abstractScoreSummary, currentScorecards, loadScorecards} from '@/lib/abstract-scorecard-data';
import {ScoreTable} from './score-table';
import {BlindCopyForm} from './blind-copy-form';
import {AuthorFeedbackForm} from './author-feedback-form';
import {listWordReviews, loadWordReview} from '@/lib/word-review-data';
import {previewWordReview, readStoredWord} from '@/lib/word-review-document';
import {WordReviewPreview} from './word-review-preview';

export const metadata = {title: 'Abstract assessments', robots: {index: false, follow: false}};
export const dynamic = 'force-dynamic';

const route = '/dashboard/organiser/assessments';
const pageSize = 25;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const formatTime = (time: string) => new Date(time).toLocaleString('en-GB', {timeZone: 'Africa/Lagos'});

export default async function Page({searchParams}: {searchParams: Promise<{abstract?: string;page?: string;word?: string}>}) {
  const organiser = await requireRole('organiser').catch(() => null);
  if (!organiser) return <Shell title="Restricted area"><p>Organiser access is required to view abstract assessments.</p></Shell>;
  const {abstract, page, word} = await searchParams;
  if (abstract && !uuid.test(abstract)) {
    return <Shell title="Abstract not found"><Link href={route}>Back to abstract assessments</Link></Shell>;
  }
  const db = await getSupabaseServer();
  if (abstract) {
    const record = await db.from('abstracts')
      .select('id,title,body,file_path,serial_number,track,is_demo,revision_submitted_at')
      .eq('id', abstract).maybeSingle();
    if (record.error || !record.data) {
      return <Shell title="Abstract unavailable"><Link href={route}>Back to abstract assessments</Link></Shell>;
    }
    const paper = record.data;
    const copyQuery = db.from('abstract_blind_copies').select('title,body').eq('abstract_id', paper.id);
    const [scorecards, assignments, directory, blindCopy, attachment, authorFeedback, wordReviews] = await Promise.all([
      loadScorecards(db,[paper.id]),
      db.from('review_assignments').select('id,reviewer_id').eq('abstract_id', paper.id),
      db.rpc('conference_reviewer_directory'),
      (paper.revision_submitted_at ? copyQuery.eq('revision_at', paper.revision_submitted_at) : copyQuery.is('revision_at', null)).maybeSingle(),
      paper.file_path ? db.storage.from('abstract-files').createSignedUrl(paper.file_path, 180) : null,
      db.from('abstract_author_feedback').select('body,reviewed_revision_at,released_at').eq('abstract_id',paper.id).maybeSingle(),
      listWordReviews(db, paper.id)
    ]);
    const assigned = assignments.data ?? [];
    const names = new Map<string,string>((directory.data ?? []).map(
      (reviewer: {user_id:string;user_email:string}) => [reviewer.user_id,reviewer.user_email] as const
    ));
    const reviewerName = (id: string) => names.get(id) ?? `Reviewer ${id.slice(0,8)}`;
    const selectedWord = wordReviews.files.find(file => file.id === word);
    let wordPreview: ReturnType<typeof previewWordReview> | undefined;
    if (selectedWord) {
      const {data} = await loadWordReview(db, selectedWord.id);
      if (data && data.abstract_id === paper.id) {
        try {
          wordPreview = previewWordReview(readStoredWord(data.document));
        } catch {
          // A file that cannot be previewed cannot be released in the organiser portal.
        }
      }
    }
    const legacy = assigned.length
      ? await db.from('reviews').select('id,reviewer_id,relevance,rigour,clarity,impact,recommendation,comments,updated_at')
        .in('assignment_id',assigned.map(item=>item.id)).order('updated_at',{ascending:false})
      : {data:[],error:null};
    const summary = abstractScoreSummary(scorecards.rows,paper.id,paper.revision_submitted_at);
    const commentsForAuthor = currentScorecards(scorecards.rows, paper.id, paper.revision_submitted_at)
      .map(review => review.author_comments.trim()).filter(Boolean);
    const released = authorFeedback.data;
    const releasedForCurrentVersion = released && sameAbstractVersion(released.reviewed_revision_at, paper.revision_submitted_at);
    const evaluations = [...scorecards.rows].sort((first,second)=>{
      const currentFirst = Number(sameAbstractVersion(first.reviewed_revision_at,paper.revision_submitted_at));
      const currentSecond = Number(sameAbstractVersion(second.reviewed_revision_at,paper.revision_submitted_at));
      return currentSecond - currentFirst || second.updated_at.localeCompare(first.updated_at);
    });
    return <Shell title="Abstract assessment record" wide>
      <Link href={route}>Back to abstract assessments</Link>
      <div className="plain-card">
        <p className="eyebrow-small">{abstractReference(paper.serial_number,paper.is_demo)}{paper.is_demo ? ' · TEST RECORD' : ''}</p>
        <h2>{paper.title}</h2>
        <p>{THEMES[paper.track-1]}</p>
        {scorecards.unavailable || assignments.error
          ? <p className="message error">Review progress could not be loaded. Refresh to try again.</p>
          : <>
            <p><strong>Current seven-criterion average {displayScore(summary.average)}</strong></p>
            <p>{summary.count} of {assigned.length} assigned reviewers used the current rubric on this version. {summary.provisional && 'Provisional until three current scorecards are submitted.'}</p>
            <p>{paper.revision_submitted_at ? `Current revision received ${formatTime(paper.revision_submitted_at)} WAT.` : 'Original submission.'}</p>
            {summary.scoreDisagreement && <p className="message warn">Human scores differ by at least 20 points.</p>}
            {summary.recommendationDisagreement && <p className="message warn">Human reviewers disagree on acceptance and rejection.</p>}
          </>}
        <p className="help">Official abstracts currently use human scores. <Link href={route+'/ai-test'}>Open the separate AI test</Link>.</p>
      </div>
      <section className="plain-card" aria-labelledby="anonymous-copy-heading">
        <h2 id="anonymous-copy-heading">Anonymous copy for reviewers</h2>
        <p>Only the title and text entered below will appear in the reviewer portal. Copy the scientific content and remove details that identify the authors.</p>
        <details className="app-review-details">
          <summary>View original submission</summary>
          <h3>{paper.title}</h3>
          {paper.body ? <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{paper.body}</p> : <p>The author supplied the abstract in an attachment.</p>}
          {attachment?.data?.signedUrl && <p><a href={attachment.data.signedUrl} target="_blank" rel="noreferrer">Open original attachment</a></p>}
          {paper.file_path && !attachment?.data?.signedUrl && <p className="message error">The original attachment is unavailable.</p>}
        </details>
        {blindCopy.error ? <p className="message error">The anonymous copy could not be loaded.</p> :
          <BlindCopyForm key={paper.revision_submitted_at ?? 'original'} abstract={paper.id} revision={paper.revision_submitted_at} copy={blindCopy.data} />}
      </section>
      <section className="plain-card" aria-labelledby="author-feedback-heading">
        <h2 id="author-feedback-heading">Anonymous feedback for the author</h2>
        {authorFeedback.error || scorecards.unavailable
          ? <p className="message error">Author feedback could not be loaded. Refresh and try again.</p>
          : <>
            {released && <p className="message success" role="status">
              Feedback {releasedForCurrentVersion ? 'for this version' : 'for the earlier version'} was released on {formatTime(released.released_at)} WAT.
            </p>}
            {commentsForAuthor.length || releasedForCurrentVersion
              ? <AuthorFeedbackForm key={released?.released_at ?? paper.revision_submitted_at ?? 'original'}
                  abstract={paper.id} revision={paper.revision_submitted_at} comments={commentsForAuthor}
                  published={releasedForCurrentVersion ? released.body : null} previousRelease={released?.released_at ?? null}/>
              : <p>There are no author comments to release for the current version.</p>}
          </>}
      </section>
      <section className="plain-card" aria-labelledby="word-feedback-heading">
        <h2 id="word-feedback-heading">Word reviews for the author</h2>
        {wordReviews.unavailable ? <p className="message error">Word reviews could not be loaded. Refresh and try again.</p> :
          wordReviews.files.length ? <ul>
            {wordReviews.files.map((file, index) => {
              const reviewer = assigned.find(item => item.id === file.assignment_id);
              return <li key={file.id}>
                <Link href={route + '?abstract=' + paper.id + '&word=' + file.id + '#word-review-preview'}>
                  Preview Word review {index + 1}
                </Link>
                {reviewer && ' · ' + reviewerName(reviewer.reviewer_id)}
                {' · ' + (file.released_at ? 'Released' : file.can_release ? 'Awaiting approval' : 'Earlier copy')}
              </li>;
            })}
          </ul> : <p>No Word reviews have been uploaded.</p>}
        {word && (!selectedWord || !wordPreview) &&
          <p className="message error" id="word-review-preview">This Word review could not be previewed. Check the current uploads.</p>}
        {selectedWord && wordPreview &&
          <WordReviewPreview file={selectedWord.id} preview={wordPreview} canRelease={selectedWord.can_release}/>}
      </section>
      <h2>Reviewer evaluations</h2>
      {evaluations.map(review=><details className="plain-card app-review-details" key={review.id}>
        <summary>{reviewerName(review.reviewer_id)} · {displayScore(review.total)} · {review.rubric_version === 1 ? 'Earlier ten-criterion rubric' : 'Seven-criterion rubric'} · {
          sameAbstractVersion(review.reviewed_revision_at,paper.revision_submitted_at) ? 'Current version' : 'Earlier version'
        }</summary>
        <p className="help">Saved {formatTime(review.updated_at)} WAT. {
          review.reviewed_revision_at ? `Revision received ${formatTime(review.reviewed_revision_at)} WAT.` : 'Original submission.'
        }</p>
        {review.rubric_version === CURRENT_RUBRIC_VERSION
          ? <ScoreTable criteria={REVIEW_CRITERIA} ratings={review.ratings}/>
          : <ScoreTable criteria={PREVIOUS_CRITERIA} ratings={review.ratings}/>}
        <p><strong>{REVIEW_RECOMMENDATIONS[review.recommendation]}</strong></p>
        {review.author_comments && <div>
          <h3>Comments for the author</h3>
          <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{review.author_comments}</p>
        </div>}
        {review.comments && <div>
          <h3>Confidential comments for the committee</h3>
          <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{review.comments}</p>
        </div>}
      </details>)}
      {legacy.error && <p className="message error">Earlier four-criterion reviews could not be loaded.</p>}
      {(legacy.data ?? []).map(review=><details className="plain-card app-review-details" key={review.id}>
        <summary>{reviewerName(review.reviewer_id)} · Earlier four-criterion review</summary>
        <p>Relevance {review.relevance}/5 · Rigour {review.rigour}/5 · Clarity {review.clarity}/5 · Impact {review.impact}/5</p>
        <p><strong>{REVIEW_RECOMMENDATIONS[review.recommendation as Recommendation]}</strong></p>
        <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{review.comments}</p>
        <p className="help">Saved {formatTime(review.updated_at)} WAT. Current averages use the committee-approved seven-criterion rubric.</p>
      </details>)}
      {!scorecards.unavailable && !legacy.error && !evaluations.length && !(legacy.data ?? []).length &&
        <p>No reviewer assessments have been submitted.</p>}
    </Shell>;
  }

  const pageNumber = typeof page === 'string' && /^\d{1,5}$/.test(page) ? Math.max(1,Number(page)) : 1;
  const first = (pageNumber - 1) * pageSize;
  const result = await db.from('abstracts').select('id,title,track,serial_number,is_demo,revision_submitted_at')
    .order('serial_number',{ascending:false}).range(first,first + pageSize);
  const papers = (result.data ?? []).slice(0,pageSize);
  const paperIds = papers.map(paper=>paper.id);
  const [assessments, copies] = await Promise.all([
    loadScorecards(db,paperIds),
    paperIds.length ? db.from('abstract_blind_copies').select('abstract_id,revision_at').in('abstract_id',paperIds) : null
  ]);
  return <Shell title="Abstract assessments" kicker="Organising committee"
    intro="Open an abstract to see each reviewer’s scorecard, recommendation and comments." wide>
    <div className="action-row">
      <Link href="/dashboard/organiser">Back to organiser control centre</Link>
      <Link href={route+'/ai-test'} className="app-button app-btn-secondary">AI reviewer test</Link>
    </div>
    {result.error || assessments.unavailable || copies?.error ? <p className="message error">Some assessment data could not be loaded.</p> : null}
    {papers.length ? <div className="app-table-scroll" role="region" aria-label="Abstract assessment summaries" tabIndex={0}>
      <table className="styled-table">
        <thead><tr><th scope="col">Abstract</th><th scope="col">Sub-theme</th><th scope="col">Anonymous copy</th><th scope="col">Current reviews</th><th scope="col">Seven-criterion average</th></tr></thead>
        <tbody>{papers.map(paper=>{
          const summary=abstractScoreSummary(assessments.rows,paper.id,paper.revision_submitted_at);
          const copyReleased = (copies?.data ?? []).some(copy =>
            copy.abstract_id === paper.id && sameAbstractVersion(copy.revision_at,paper.revision_submitted_at)
          );
          return <tr key={paper.id}>
            <th scope="row"><Link href={route+'?abstract='+paper.id}>{abstractReference(paper.serial_number,paper.is_demo)} · {paper.title}</Link></th>
            <td>{paper.track}</td>
            <td>{copies?.error ? 'Unavailable' : copyReleased ? 'Released' : 'Awaiting release'}</td>
            <td>{assessments.unavailable ? 'Unavailable' : summary.count}</td>
            <td>{assessments.unavailable ? 'Unavailable' : displayScore(summary.average)}
              {summary.average!==null && summary.provisional && <p className="help">Provisional</p>}
              {summary.scoreDisagreement || summary.recommendationDisagreement ? <p className="help">Disagreement flagged</p> : null}</td>
          </tr>;
        })}</tbody>
      </table>
    </div> : !result.error && <p>No abstracts on this page.</p>}
    <nav className="action-row" aria-label="Abstract assessment pages">
      {pageNumber > 1 && <Link href={route+'?page='+(pageNumber-1)}>Previous page</Link>}
      {(result.data?.length ?? 0) > pageSize && <Link href={route+'?page='+(pageNumber+1)}>Next page</Link>}
    </nav>
  </Shell>;
}

