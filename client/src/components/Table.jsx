// Generic table.
//   headers: ["Date", "Eggs"]
//   rows:    [{ key, cells: [..], actions: <RowActions /> }]
// Pass showActions to add the actions column (when the user can edit).
//   numericColumns  indexes of right-aligned number columns
//   loading         shows placeholder rows while the data arrives
//   stackOnMobile   on narrow screens each row becomes a card, the first cell
//                   as its title and the others labelled by their header
//   caption         names the table for screen readers
const SKELETON_ROWS = 5;

export default function Table({ headers, rows, showActions = false, empty = "No records yet.", numericColumns = [], loading = false, stackOnMobile = false, caption }) {
  const columnCount = headers.length + (showActions ? 1 : 0);
  const numeric = (index) => (numericColumns.includes(index) ? "numeric" : undefined);

  return (
    <div className={`table-wrap ${stackOnMobile ? "table-stack" : ""}`.trim()}>
      <table>
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <thead>
          <tr>
            {headers.map((header, index) => (
              <th key={header} scope="col" className={numeric(index)}>{header}</th>
            ))}
            {showActions && (
              <th scope="col" className="actions-cell"><span className="visually-hidden">Actions</span></th>
            )}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: SKELETON_ROWS }, (_, rowIndex) => (
              <tr key={`skeleton-${rowIndex}`} className="skeleton-row" aria-hidden="true">
                {Array.from({ length: columnCount }, (_, cellIndex) => (
                  <td key={cellIndex}><span className="loading-skeleton" /></td>
                ))}
              </tr>
            ))
          ) : rows.length ? (
            rows.map((row) => (
              <tr key={row.key}>
                {row.cells.map((cell, index) => (
                  <td key={index} data-label={headers[index]} className={numeric(index)}>{cell}</td>
                ))}
                {showActions && <td className="actions-cell">{row.actions}</td>}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={columnCount} className="empty">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {loading && <span className="visually-hidden" role="status">Loading</span>}
    </div>
  );
}
