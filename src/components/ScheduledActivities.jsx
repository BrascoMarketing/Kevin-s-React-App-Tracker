import { activityOptions } from "../data/trainingSchedule";
import "./TrainingSchedule.css";

export default function ScheduledActivities({ plan, inTable = false }) {
  const selected = activityOptions.filter(({ key }) => plan[key]);
  if (!selected.length) return inTable ? "—" : null;

  return (
    <ul className="scheduled-activities" aria-label={`${plan.day} extras`}>
      {selected.map(({ key, label }) => (
        <li key={key} data-activity={key}>
          {key === "coreRounds"
            ? <a href="#core-circuit-heading">{label} ×{plan.coreRounds}</a>
            : label}
        </li>
      ))}
    </ul>
  );
}
