import Counter from "./Counter";
import { getWorkoutVolume } from "../utils/workoutSets";

export default function DailyProgressRing({ targetSets, loggedSets, viewedLogs }) {
  const volume = viewedLogs.reduce((sum, log) => sum + getWorkoutVolume(log.sets), 0);
  const progress = targetSets > 0 ? loggedSets / targetSets * 100 : 0;

  return (
    <div className="session-summary" aria-live="polite">
      <div className="gauge">
        <svg viewBox="0 0 120 120" aria-hidden="true" fill="none" strokeWidth="7">
          <circle cx="60" cy="60" r="55" stroke="#29333e" />
          <circle cx="60" cy="60" r="55" pathLength="100" strokeDasharray="100"
            strokeDashoffset={100 - Math.min(progress, 100)} stroke="var(--lime)" />
          <circle cx="60" cy="60" r="48" stroke="#8291a2" strokeWidth="3" pathLength="60" strokeDasharray=".16 .84" />
          <circle cx="60" cy="60" r="43" pathLength="100" strokeDasharray="100"
            strokeDashoffset={100 - Math.min(Math.max(progress - 100, 0), 100)} stroke="#ff924c" strokeWidth="3" />
        </svg>
        <strong>{targetSets ? <span className="whitespace-nowrap"><Counter value={Math.round(progress)} />%</span> : "-"}</strong>
      </div>
      <div>
        <p><b><Counter value={loggedSets} /> / {targetSets}</b>Saved sets</p>
        <p><b><Counter value={volume} /> lb</b>Saved volume</p>
      </div>
    </div>
  );
}
