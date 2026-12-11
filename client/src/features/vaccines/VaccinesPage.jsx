import { useState } from "react";
import { CalendarCheck } from "lucide-react";
import { useAuth } from "../../auth/AuthContext.jsx";
import Module from "../../components/Module.jsx";
import Notice from "../../components/Notice.jsx";
import QueryState from "../../components/QueryState.jsx";
import { batchLabel } from "../../lib/format.js";
import { useBatches } from "../birds/useBatches.js";
import ScheduleItem from "./ScheduleItem.jsx";
import { useVaccinationToggle, useVaccinations } from "./useVaccinations.js";

export default function VaccinesPage() {
  const canEdit = useAuth().canWrite("vaccines");
  const batchesQuery = useBatches();
  const batches = batchesQuery.data ?? [];

  // Each batch has its own checklist. The newest batch is shown first.
  const [chosenBatchId, setChosenBatchId] = useState("");
  const batch = batches.find((item) => item.id === chosenBatchId) ?? batches[0];
  const scheduleQuery = useVaccinations(batch?.id);
  const schedule = scheduleQuery.data ?? [];
  const { setCompleted, error, isSaving } = useVaccinationToggle(batch?.id);
  const completedCount = schedule.filter((item) => item.completed).length;

  return (
    <Module title="Vaccination Schedule" icon={CalendarCheck}>
      <QueryState queries={[batchesQuery]} />
      {batchesQuery.isSuccess && batches.length === 0 && (
        <Notice tone="warning">Register a batch on the Birds page to see its vaccination schedule.</Notice>
      )}
      {batch && (
        <>
          <div className="batch-picker">
            <label>
              Batch
              <select value={batch.id} onChange={(event) => setChosenBatchId(event.target.value)}>
                {batches.map((item) => (
                  <option key={item.id} value={item.id}>
                    {batchLabel(item)} · {item.ageWeeks} weeks old
                  </option>
                ))}
              </select>
            </label>
            <p>
              <strong>
                {completedCount} of {schedule.length}
              </strong>{" "}
              vaccines given
            </p>
          </div>
          <Notice tone="error">{error}</Notice>
          <QueryState queries={[scheduleQuery]} />
          <div className="schedule-list">
            {schedule.map((item) => (
              <ScheduleItem
                key={item.vaccineId}
                item={item}
                canEdit={canEdit}
                disabled={isSaving}
                onToggle={() => setCompleted(item.vaccineId, !item.completed)}
              />
            ))}
          </div>
        </>
      )}
    </Module>
  );
}
