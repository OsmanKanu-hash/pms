// How a batch appears in a table cell: its type as a coloured badge and its
// arrival date. Works for a batch ({ birdType, arrivalDate }) and for records
// that carry { birdType, batchArrivalDate }.
import Badge from "../../components/Badge.jsx";
import { shortDate } from "../../lib/format.js";
import { colorForBirdType } from "./birdTypes.js";

export default function BatchCell({ batch }) {
  const birdType = batch?.birdType ?? "Layers";
  const arrived = batch?.arrivalDate ?? batch?.batchArrivalDate;
  return (
    <span className="batch-cell">
      <Badge dot={colorForBirdType(birdType)}>{birdType}</Badge>
      <span className="batch-cell-date">Arrived {shortDate(arrived)}</span>
    </span>
  );
}
