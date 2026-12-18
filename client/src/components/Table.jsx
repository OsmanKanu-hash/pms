// Generic table.
//   headers: ["Date", "Eggs"]
//   rows:    [{ key, cells: [..], actions: <RowActions /> }]
// Pass showActions to add the "Actions" column (when the user can edit).
export default function Table({ headers, rows, showActions = false, empty = "No records yet.", numericColumns = [] }) {
  const columns = showActions ? [...headers, "Actions"] : headers;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((header, index) => (
              <th key={header} className={numericColumns.includes(index) ? "numeric" : undefined}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((row) => (
              <tr key={row.key}>
                {row.cells.map((cell, index) => (
                  <td key={index} data-label={headers[index]} className={numericColumns.includes(index) ? "numeric" : undefined}>{cell}</td>
                ))}
                {showActions && <td data-label="Actions" className="actions-cell">{row.actions}</td>}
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
