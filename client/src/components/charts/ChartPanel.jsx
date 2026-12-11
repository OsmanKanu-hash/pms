// A titled card around a chart, with a message when there is nothing to show.
export default function ChartPanel({ title, isEmpty, empty, children }) {
  return (
    <section className="chart-panel">
      <h3>{title}</h3>
      {isEmpty ? <p className="chart-empty">{empty}</p> : children}
    </section>
  );
}
