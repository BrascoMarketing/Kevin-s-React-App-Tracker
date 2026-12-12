import { Cog6ToothIcon, CheckIcon } from "@heroicons/react/24/solid";
import { getCountdownDays } from "../utils/countdown";

export default function TrainingHeader({ date, schedule, logs, countdownDate, openProfile }) {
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
        <button onClick={openProfile} aria-label="Profile and settings">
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
