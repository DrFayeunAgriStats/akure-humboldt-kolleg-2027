import {type Rating} from '@/lib/abstract-scorecard';

export function ScoreTable<Key extends string>({criteria, ratings, reasons}: {
  criteria: readonly {id: Key; label: string; weight: number}[];
  ratings: Record<Key, Rating>;
  reasons?: Partial<Record<Key, string>>;
}) {
  return <div className="app-table-scroll" role="region" aria-label="Scores by criterion" tabIndex={0}>
    <table className="styled-table">
      <thead><tr><th scope="col">Criterion</th><th scope="col">Rating</th><th scope="col">Points</th>
        {reasons && <th scope="col">Assessment</th>}</tr></thead>
      <tbody>{criteria.map(criterion => <tr key={criterion.id}>
        <th scope="row">{criterion.label}</th>
        <td>{ratings[criterion.id]} / 5</td>
        <td>{ratings[criterion.id] * criterion.weight / 5} / {criterion.weight}</td>
        {reasons && <td>{reasons[criterion.id]}</td>}
      </tr>)}</tbody>
    </table>
  </div>;
}
