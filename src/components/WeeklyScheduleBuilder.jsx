import { activityOptions, maxCoreRounds } from "../data/trainingSchedule";

export default function WeeklyScheduleBuilder({ exerciseCategories, week, onPrimaryChange, onActivityChange }) {
  const categories = exerciseCategories.filter(cat => cat.name !== "Rest");
  return (
    <div className="schedule-builder">
      <h2 className="mb-2">Weekly Schedule</h2>
      <p className="text-sm text-gray-300 mb-3">
        Pick a primary workout and any extras. Use × to set Core Circuit rounds. Changes save automatically.
      </p>
      <ul className="schedule-rows">
        {week.map(plan => {
          const { day, primary, coreRounds } = plan;
          return (
            <li key={day}>
              <label className="schedule-primary">
                {day}
                <select aria-label={day} value={primary} onChange={e => onPrimaryChange(day, e.target.value)}>
                  <option value="Rest">Rest</option>
                  {categories.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
                </select>
              </label>
              <div className="schedule-options" role="group" aria-label={`${day} extras`}>
                {activityOptions.map(({ key, label }) => (
                  <div key={key} data-activity={key} className="schedule-option">
                    <label>
                      <input type="checkbox" aria-label={`${day} ${label}`} checked={Boolean(plan[key])}
                        onChange={event => {
                          const enabled = event.target.checked;
                          onActivityChange(day, key, key === "coreRounds" ? (enabled ? 2 : 0) : enabled);
                        }} />
                      {label}
                    </label>
                    {key === "coreRounds" && coreRounds > 0 && (
                      <select aria-label={`${day} Core Circuit rounds`} value={coreRounds}
                        onChange={e => onActivityChange(day, key, Number(e.target.value))}>
                        {Array.from({ length: maxCoreRounds }, (_, i) => (
                          <option key={i} value={i + 1}>{i + 1}×</option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
