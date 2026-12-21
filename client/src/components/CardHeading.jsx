// The inside of a card title: a small green icon tile, the title, and an
// optional muted note after it ("14 batches"). Put it in a .card-title.
//   <Card title={<CardHeading icon={PieChart}>Flock mix</CardHeading>}>…</Card>
export default function CardHeading({ icon: Icon, children, note }) {
  return (
    <>
      <span className="card-title-icon" aria-hidden="true"><Icon size={16} /></span>
      {children}
      {note && <span className="card-title-note">{note}</span>}
    </>
  );
}
