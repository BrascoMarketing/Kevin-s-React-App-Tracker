import { useState } from "react";
import { parseCountdownDate } from "../utils/countdown";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { availableAssessments, localDateString, measurementLabels, validResult } from "../utils/assessments";

const field = "block w-full min-w-0 rounded border border-gray-600 bg-gray-700 p-2 text-white";
const primary = "rounded bg-green-700 px-3 py-2 hover:bg-green-600";
const assessmentButton = "rounded bg-gray-700 px-3 py-2 text-sm text-white hover:bg-gray-600";

function ValueFields({ type, label, value }) {
  if (type === "time") {
    return (
      <fieldset>
        <legend>{label}</legend>
        <div className="grid grid-cols-2 gap-2">
          <label>Minutes<input className={field} name="minutes" type="number" min="0" required
            defaultValue={value === undefined ? "" : Math.floor(value / 60)} /></label>
          <label>Seconds<input className={field} name="seconds" type="number" min="0" max="59" required
            defaultValue={value === undefined ? 0 : value % 60} /></label>
        </div>
      </fieldset>
    );
  }

  return (
    <label className="block">
      {label} ({type === "percentile" ? "%" : "reps"})
      <input className={field} name="value" type="number" min="0" required defaultValue={value}
        max={type === "percentile" ? 100 : undefined} step={type === "percentile" ? "any" : 1} />
    </label>
  );
}

function readValue(form, type) {
  return type === "time"
    ? Number(form.get("minutes")) * 60 + Number(form.get("seconds"))
    : Number(form.get("value"));
}

export default function AssessmentForm({ editor, exercises, onSave, onClose }) {
  const { exercise, record } = editor;
  const managing = editor.kind === "exercise";
  const active = availableAssessments(exercises);
  const [exerciseId, setExerciseId] = useState(record?.exerciseId ?? active[0]?.id ?? "");
  const [type, setType] = useState(exercise?.type ?? "reps");
  const [direction, setDirection] = useState(exercise?.direction ?? "higher");
  const [hasGoal, setHasGoal] = useState(exercise ? exercise.goal !== null : true);
  const [error, setError] = useState("");
  const selected = exercises.find((item) => item.id === exerciseId);
  const resultType = record?.type ?? selected?.type;
  const resistanceRequired = record ? record.resistance !== undefined : selected?.resistance;
  const duration = record ? record.duration : selected?.duration;

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = managing && !hasGoal ? null : readValue(form, managing ? type : resultType);

    if (value !== null && !validResult(managing ? type : resultType, value)) {
      setError("Enter a valid value. Completion times must be greater than zero.");
      return;
    }

    if (managing) {
      const name = form.get("name").trim();
      if (!name) {
        setError("Enter an exercise name.");
        return;
      }
      onSave({
        id: exercise?.id ?? crypto.randomUUID(), name, type, direction, goal: value,
        archived: exercise?.archived ?? false, rowing: exercise?.rowing ?? false,
        enabled: exercise?.enabled ?? true,
        resistance: form.has("trackResistance"),
        duration: form.get("duration") === "" ? null : Number(form.get("duration")),
      });
      return;
    }

    const date = form.get("date");
    if (!parseCountdownDate(date)) {
      setError("Enter a valid assessment date.");
      return;
    }
    const result = {
      id: record?.id ?? crypto.randomUUID(), exerciseId, date, type: resultType,
      value, notes: form.get("notes").trim(),
    };
    if (resistanceRequired) result.resistance = Number(form.get("resistance"));
    if (duration) result.duration = duration;
    if (selected.rowing) {
      for (const metric of ["distance", "watts"]) {
        const input = form.get(metric);
        if (input !== "") result[metric] = Number(input);
      }
    }
    onSave(result);
  }

  return (
    <Dialog open onClose={onClose} className="relative z-50 text-white">
      <div className="fixed inset-0 bg-black/80" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="max-h-full w-full max-w-md overflow-auto rounded-xl border border-white/20 bg-zinc-900 p-4 shadow-lg">
          <DialogTitle className="mb-3 text-xl font-bold">
            {managing ? (exercise ? "Edit assessment exercise" : "Add assessment exercise") : (record ? "Edit assessment" : "Log Assessment")}
          </DialogTitle>
          <form className="space-y-3" onSubmit={submit}>
            {managing ? (
              <>
                <label className="block">Exercise name<input className={field} name="name" required defaultValue={exercise?.name} /></label>
                <label className="block">Measurement
                  <select className={field} value={type} onChange={(event) => {
                    const nextType = event.target.value;
                    setType(nextType);
                    setDirection(nextType === "time" ? "lower" : "higher");
                  }}>
                    {Object.entries(measurementLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                  </select>
                </label>
                <label className="block">Better performance
                  <select className={field} value={direction} onChange={(event) => setDirection(event.target.value)}>
                    <option value="higher">Higher values</option>
                    <option value="lower">Lower values</option>
                  </select>
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={hasGoal} onChange={(event) => setHasGoal(event.target.checked)} /> Set a personal goal
                </label>
                {hasGoal && <ValueFields key={type} type={type} label="Personal goal"
                  value={type === exercise?.type ? exercise.goal ?? undefined : undefined} />}
                <label className="flex items-center gap-2">
                  <input name="trackResistance" type="checkbox" defaultChecked={exercise?.resistance} /> Record resistance in pounds
                </label>
                <label className="block">Fixed duration in seconds (optional)
                  <input className={field} name="duration" type="number" min="1" max={Number.MAX_SAFE_INTEGER} defaultValue={exercise?.duration ?? undefined} />
                </label>
                {exercise && type !== exercise.type && (
                  <p className="text-sm text-gray-300">Past results keep their original units. Dashboard statistics use results in the selected measurement.</p>
                )}
              </>
            ) : (
              <>
                {record ? <p>{selected.name}</p> : (
                  <label className="block">Exercise
                    <select className={field} value={exerciseId} onChange={(event) => setExerciseId(event.target.value)}>
                      {active.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  </label>
                )}
                <label className="block">Assessment date
                  <input className={`${field} [color-scheme:dark]`} name="date" type="date" required
                    defaultValue={record?.date ?? localDateString()} />
                </label>
                <div key={exerciseId} className="space-y-3">
                  {duration && <p className="text-sm text-gray-300">Fixed duration: {duration} seconds</p>}
                  <ValueFields type={resultType} label="Result" value={record?.value} />
                  {resistanceRequired && (
                    <label className="block">Resistance (lbs)
                      <input className={field} name="resistance" type="number" min="0" step="any" required defaultValue={record?.resistance} />
                    </label>
                  )}
                  {selected.rowing && (
                    <div className="grid grid-cols-2 gap-2">
                      <label>Distance (m)<input className={field} name="distance" type="number" min="0" step="any" defaultValue={record?.distance} /></label>
                      <label>Average power (W)<input className={field} name="watts" type="number" min="0" step="any" defaultValue={record?.watts} /></label>
                    </div>
                  )}
                </div>
                <label className="block">Notes (optional)<textarea className={field} name="notes" rows={3} defaultValue={record?.notes} /></label>
              </>
            )}
            {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className={assessmentButton} onClick={onClose}>Cancel</button>
              <button className={primary}>Save {managing ? "exercise" : "assessment"}</button>
            </div>
          </form>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
