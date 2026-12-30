import type {ReviewPreview} from '@/lib/word-review-document';
import {WordReviewReleaseForm} from './word-review-release-form';

export function WordReviewPreview({file, preview, canRelease}: {file: string; preview: ReviewPreview; canRelease: boolean}) {
  return <div className="plain-card" id="word-review-preview">
    <h3>Preview as the author</h3>
    <p>Insertions are underlined and deletions are struck through.</p>
    <div style={{whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'}}>
      {preview.paragraphs.map((paragraph, i) => <p key={i}>
        {paragraph.map((part, j) => {
          if (part.kind === 'inserted') return <ins key={j}>{part.text}</ins>;
          if (part.kind === 'deleted') return <del key={j}>{part.text}</del>;
          if (part.kind === 'note') return <sup key={j}>{part.text}</sup>;
          return <span key={j}>{part.text}</span>;
        })}
      </p>)}
    </div>
    {preview.comments.length > 0 && <div>
      <h4>Word comments</h4>
      {preview.comments.map(comment => <div key={comment.id}>
        <strong>Comment {comment.id}{comment.replyTo && ' (reply to ' + comment.replyTo + ')'}</strong>
        <p style={{whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'}}>{comment.text}</p>
      </div>)}
    </div>}
    {preview.hasFormattingChanges && <p>Open the Word copy to inspect tracked formatting changes.</p>}
    <p><a href={'/api/word-reviews?file=' + file}>Download the anonymised Word preview (.docx)</a></p>
    {canRelease && <WordReviewReleaseForm key={file} file={file}/>}
  </div>;
}
