import { formatDuration } from "../utils/conditioning";
import { formatBadges } from "../utils/reports";
import Counter from "./Counter";
import { TrophyIcon } from "@heroicons/react/24/solid";

export default function MissionComplete({ session, programTitle, onClose }) {
  const { category, day, exercises, sets, volume, holdSeconds, comparison, records, hiit, burpee } = session;
  const achieved = sets > 0 || hiit?.seconds > 0 || burpee?.seconds > 0 || burpee?.reps > 0;
  return (
    <div className={achieved ? "mission achieved" : "mission"}>
      <div role="status">
        {achieved && (
          <div className="seal" aria-hidden="true">
            <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round">
              <circle cx="50" cy="50" r="44" opacity=".16" strokeWidth="4" />
              <circle className="trace" cx="50" cy="50" r="44" pathLength="1" strokeWidth="4" transform="rotate(-90 50 50)" />
              <path className="trace" d="M29 51 44 66 72 36" pathLength="1" strokeWidth="7" strokeLinejoin="round" />
            </svg>
            {Array.from({ length: 16 }, (_, i) => <i key={i} style={{ "--angle": `${i * 22.5}deg` }} />)}
          </div>
        )}
        <p className="mission-date">{programTitle} / {category} / {day}</p>
        <h2>{achieved ? "Mission Complete" : "Session summary"}</h2>
        {exercises > 0 && (
          <dl>
            <div><dt>Exercises</dt><dd><Counter value={exercises} /></dd></div>
            <div><dt>Sets</dt><dd><Counter value={sets} /></dd></div>
            {volume > 0 && <div><dt>Volume (lb)</dt><dd><Counter value={volume} /></dd></div>}
            {holdSeconds > 0 && <div><dt>Hold time</dt><dd>{formatDuration(holdSeconds)}</dd></div>}
          </dl>
        )}
        {comparison && (
          <p className="mission-change">
            <strong>{comparison.change === 0 ? "Same volume" :
              `${Math.abs(comparison.change).toLocaleString()} lb ${comparison.change > 0 ? "more" : "less"}`}</strong>
            {" vs. "}{category} on {comparison.date.toLocaleDateString("en-US", { dateStyle: "medium" })}
          </p>
        )}
        {records.map(({ name, volume, hold, badges }, i) => (
          <p className="record" key={i}>
            <b><TrophyIcon className="record-trophy" /> Personal best / {formatBadges(badges, programTitle)}</b>
            {name} / {hold ? `${formatDuration(hold)} hold` : `${volume.toLocaleString()} lb volume`}
          </p>
        ))}
        {hiit && <p>HIIT / {hiit.rounds} of {hiit.plannedRounds} rounds / {formatDuration(hiit.seconds)}</p>}
        {hiit === null && <p>HIIT skipped</p>}
        {burpee && <p>The Burpee Tax / {burpee.reps} reps / {formatDuration(burpee.seconds)}</p>}
        {burpee === null && <p>The Burpee Tax skipped</p>}
      </div>
      <button onClick={onClose}>Close summary</button>
    </div>
  );
}
