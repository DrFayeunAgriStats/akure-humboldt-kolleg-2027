import {type Ratings, REVIEW_CRITERIA} from '@/lib/abstract-scorecard';

export function ScoreTable({ratings, reasons}: {ratings: Ratings; reasons?: Partial<Record<keyof Ratings, string>>}) {
  return <div className="app-table-scroll" role="region" aria-label="Ten-criterion scores" tabIndex={0}>
    <table className="styled-table">
      <thead><tr><th scope="col">Criterion</th><th scope="col">Rating</th><th scope="col">Points</th>
        {reasons && <th scope="col">Assessment</th>}</tr></thead>
      <tbody>{REVIEW_CRITERIA.map(criterion => <tr key={criterion.id}>
        <th scope="row">{criterion.label}</th>
        <td>{ratings[criterion.id]} / 5</td>
        <td>{ratings[criterion.id] * criterion.weight / 5} / {criterion.weight}</td>
        {reasons && <td>{reasons[criterion.id]}</td>}
      </tr>)}</tbody>
    </table>
  </div>;
}
