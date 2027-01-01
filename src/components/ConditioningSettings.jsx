import { useState } from "react";
import { buildCircuit, conditioningLimits, formatDuration, validConditioning, weekdays } from "../utils/conditioning";

const fieldClass = "mt-1 block w-full rounded border border-gray-600 bg-gray-800 p-2 text-white";
const numberFields = {
  work: "Work seconds",
  recovery: "Recovery seconds",
  rounds: "Rounds",
  burpeeSeconds: "Finisher seconds",
  burpeeTarget: "Target repetitions",
};

export default function ConditioningSettings({ settings, onSave, onDayChange }) {
  const [edits, setEdits] = useState({});
  const [editedText, setEditedText] = useState(null);
  const [saved, setSaved] = useState(false);
  // Keep unsaved timer edits separate from weekday changes in the schedule.
  const draft = { ...settings, ...edits };
  const exerciseText = editedText ?? settings.exercises.join("\n");
  const program = { ...draft, exercises: exerciseText.split("\n").map((name) => name.trim()).filter(Boolean) };
  const valid = validConditioning(program);

  function update(key, value) {
    setEdits((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }

  function numberField(key) {
    const [min, max] = conditioningLimits[key];
    return (
      <label className="block text-sm" key={key}>
        {numberFields[key]}
        <input type="number" required min={min} max={max} value={draft[key]} className={fieldClass}
          onChange={(event) => update(key, event.target.value === "" ? "" : event.target.valueAsNumber)} />
      </label>
    );
  }

  return (
    <section>
      <h2>Conditioning Settings</h2>
      <form className="mt-4 space-y-4" onSubmit={(event) => {
        event.preventDefault();
        if (valid) {
          onSave(program);
          setEdits({});
          setEditedText(null);
          setSaved(true);
        }
      }}>
        <label className="block text-sm">
          HIIT exercises in circuit order, one per line
          <textarea required rows={5} className={fieldClass} value={exerciseText}
            onChange={(event) => { setEditedText(event.target.value); setSaved(false); }} />
        </label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {["work", "recovery", "rounds"].map(numberField)}
        </div>
        {valid ? (
          <p className="text-sm text-gray-300">
            Total circuit time {formatDuration(buildCircuit(program).at(-1).end / 1000)}
            {" · "}Recovery between exercises and rounds
          </p>
        ) : <p className="text-sm text-yellow-300">Enter 1 to 50 exercises and values within the input limits.</p>}
        <fieldset>
          <legend className="mb-2 font-semibold">Enable HIIT by weekday</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {weekdays.map((day) => (
              <label key={day} className="inline-flex items-center gap-2 text-sm">
                <input type="checkbox" checked={Boolean(settings.days[day])}
                  onChange={(event) => onDayChange(day, event.target.checked)} />
                {day}
              </label>
            ))}
          </div>
          <p className="mt-2 text-sm text-gray-300">HIIT days save automatically and update your weekly schedule.</p>
        </fieldset>
        <fieldset className="space-y-2 border-t border-white/20 pt-3">
          <legend className="font-semibold">The Burpee Tax</legend>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={draft.burpeeEnabled}
              onChange={(event) => update("burpeeEnabled", event.target.checked)} />
            Offer the finisher
          </label>
          <label className="block text-sm">
            Finisher mode
            <select className={fieldClass} value={draft.burpeeMode}
              onChange={(event) => update("burpeeMode", event.target.value)}>
              <option value="timed">Timed</option>
              <option value="target">Target repetitions</option>
            </select>
          </label>
          {numberField(draft.burpeeMode === "timed" ? "burpeeSeconds" : "burpeeTarget")}
        </fieldset>
        <button disabled={!valid} className="rounded bg-blue-600 px-3 py-2 disabled:opacity-50">Save conditioning settings</button>
        {saved && <p role="status" className="text-green-400">Settings saved.</p>}
      </form>
    </section>
  );
}
