// Generic table.
//   headers: ["Date", "Eggs"]
//   rows:    [{ key, cells: [..], actions: <RowActions /> }]
// Pass showActions to add the "Actions" column (when the user can edit).
export default function Table({ headers, rows, showActions = false, empty = "No records yet." }) {
  const columns = showActions ? [...headers, "Actions"] : headers;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((header) => (
              <th key={header}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((row) => (
              <tr key={row.key}>
                {row.cells.map((cell, index) => (
                  <td key={index}>{cell}</td>
                ))}
                {showActions && <td>{row.actions}</td>}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={columns.length} className="empty">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
