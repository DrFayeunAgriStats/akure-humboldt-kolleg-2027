export function RegistrationEligibility() {
  return <table className="eligibility-table" aria-label="Registration eligibility">
    <thead>
      <tr><th scope="col">Who’s attending</th><th scope="col">What to do first</th></tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">Humboldtians <span>(Humboldt Foundation alumni)</span></th>
        <td>Register directly. An abstract is optional.</td>
      </tr>
      <tr>
        <th scope="row">All other participants</th>
        <td>Submit an abstract, then register using the same account.</td>
      </tr>
    </tbody>
  </table>;
}
