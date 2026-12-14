import { Cog6ToothIcon, CheckIcon } from "@heroicons/react/24/solid";
import { getCountdownDays } from "../utils/countdown";

export default function TrainingHeader({ date, schedule, logs, countdownDate, openProfile, openAmbient }) {
  const logged = new Set(logs.filter(log => log.completed).map(log => new Date(log.date).toDateString()));
  const remaining = getCountdownDays(countdownDate, date);
  return (
    <header>
      <div className="masthead">
        <img src={import.meta.env.BASE_URL + "summit.svg"} alt="" width="76" height="48" />
        <div>
          <h1>Operation Second Chapter</h1>
          <p>Physical readiness</p>
        </div>
        <button className="ambient-launch" onClick={openAmbient} title="Ambient Mode" aria-label="Ambient Mode" aria-haspopup="dialog">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
            <path d="M1 20 9 6l8 14H1Zm12-7 3-5 7 12h-6M6 11l3 2 2.8-2" />
            <circle cx="18" cy="4" r="2" />
          </svg>
        </button>
        <button className="profile-launch" onClick={openProfile} aria-label="Profile and settings">
          <Cog6ToothIcon width="24" />
          <span>KA</span><b>Kevin Adams</b>
        </button>
      </div>
      <ol className="training-week" aria-label="Selected week">
        {Array.from({ length: 7 }, (_, i) => {
          const day = new Date(date);
          day.setDate(date.getDate() - date.getDay() + i);
          const name = day.toLocaleDateString("en-US", { weekday: "long" });
          const selected = i === date.getDay();
          return (
            <li key={name} aria-current={selected ? "date" : undefined}>
              <b>{name.slice(0, 3)} <span>{day.getDate()}</span></b>
              <small>{schedule[name] || "Rest"}</small>
              {logged.has(day.toDateString()) && <CheckIcon width="18" aria-label="Workout logged" />}
            </li>
          );
        })}
      </ol>
      {remaining !== null && <p className="countdown">{remaining} {remaining === 1 ? "day" : "days"} left from selected date</p>}
    </header>
  );
}
