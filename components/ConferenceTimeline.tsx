import {formatDeadline} from '@/lib/conference-mode-shared';
import {submissionState, type ConferenceSettings} from '@/lib/conference-mode';

const localDate = new Intl.DateTimeFormat('en-GB', {dateStyle: 'long', timeZone: 'Africa/Lagos'});

export function ConferenceTimeline({settings, compact = false}: {settings: ConferenceSettings; compact?: boolean}) {
  const {abstract_opens_at: opensAt, abstract_deadline: deadline} = settings;
  const state = submissionState(settings);
  const isOpen = !settings.demo_mode && state === 'open';

  return <section className={compact ? 'plain-card key-dates' : 'plain-card'} aria-labelledby="conference-timeline">
    <h2 id="conference-timeline">{compact ? 'Key dates' : 'Conference timeline'}</h2>
    <dl className="detail-list timeline-dates">
      {isOpen
        ? <div><dt>Call for abstracts</dt><dd>Now open</dd></div>
        : opensAt && Date.parse(opensAt) > Date.now() &&
          <div><dt>Call for abstracts opens</dt><dd>{localDate.format(new Date(opensAt))}</dd></div>}
      {deadline && <div><dt>Abstract submission closes</dt><dd>{formatDeadline(deadline)}</dd></div>}
      <div><dt>Acceptance notifications</dt><dd>25–29 January 2027</dd></div>
      <div><dt>Arrival and pre-conference workshop</dt><dd>15 March 2027</dd></div>
      <div><dt>Opening ceremony</dt><dd>16 March 2027</dd></div>
    </dl>
  </section>;
}
