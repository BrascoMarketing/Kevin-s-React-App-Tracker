import { Cog6ToothIcon, CheckIcon } from "@heroicons/react/24/solid";
import { getCountdownDays } from "../utils/countdown";
import ProfileBadge from "./ProfileBadge";

export default function TrainingHeader({ profile, date, onSelectDate, schedule, logs, countdownDate, openProfile, openAmbient, openSettings }) {
  const logged = new Set(logs.filter(log => log.completed).map(log => new Date(log.date).toDateString()));
  const remaining = getCountdownDays(countdownDate, date);
  return (
    <header>
      <div className="masthead">
        <img src={import.meta.env.BASE_URL + "summit.svg"} alt="" width="76" height="48" />
        <div>
          <h1>{profile.title}</h1>
          {profile.subtitle && <p>{profile.subtitle}</p>}
        </div>
        <button className="ambient-launch" onClick={openAmbient} title="Ambient Mode" aria-label="Ambient Mode" aria-haspopup="dialog">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
            <path d="M1 20 9 6l8 14H1Zm12-7 3-5 7 12h-6M6 11l3 2 2.8-2" />
            <circle cx="18" cy="4" r="2" />
          </svg>
        </button>
        <button className="settings-launch" onClick={openSettings} title="Settings" aria-label="Settings" aria-haspopup="dialog">
          <Cog6ToothIcon width="24" aria-hidden="true" />
        </button>
        <button className="profile-launch" onClick={openProfile} title="Profile and backups" aria-label="Profile and backups" aria-haspopup="dialog">
          <ProfileBadge name={profile.displayName} />
          <b>{profile.displayName || "Profile"}</b>
        </button>
      </div>
      <ol className="training-week" aria-label="Selected week">
        {Array.from({ length: 7 }, (_, i) => {
          const day = new Date(date);
          day.setDate(date.getDate() - date.getDay() + i);
          const name = day.toLocaleDateString("en-US", { weekday: "long" });
          const selected = i === date.getDay();
          const workout = schedule[name] || "Rest";
          const hasLog = logged.has(day.toDateString());
          const fullDate = day.toLocaleDateString("en-US", { dateStyle: "full" });
          return (
            <li key={name}>
              <button
                type="button"
                aria-current={selected ? "date" : undefined}
                aria-label={`${fullDate}, ${workout}${hasLog ? ", workout logged" : ""}`}
                onClick={() => onSelectDate(day)}
              >
                <b>{name.slice(0, 3)} <span>{day.getDate()}</span></b>
                <small>{workout}</small>
                {hasLog && <CheckIcon width="18" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ol>
      {remaining !== null && <p className="countdown">{remaining} {remaining === 1 ? "day" : "days"} left from selected date</p>}
    </header>
  );
}
