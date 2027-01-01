import { Cog6ToothIcon, CheckIcon } from "@heroicons/react/24/solid";
import { getCountdownDays } from "../utils/countdown";
import { localDateString } from "../utils/assessments";
import { activityOptions } from "../data/trainingSchedule";
import ProfileBadge from "./ProfileBadge";

export default function TrainingHeader({ profile, date, today, onSelectDate, week, logs, countdownDate, openProfile, openAmbient, openSettings }) {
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
        {week.map((plan, i) => {
          const day = new Date(date);
          day.setDate(date.getDate() - date.getDay() + i);
          const { day: name, primary } = plan;
          const selected = i === date.getDay();
          const isToday = localDateString(day) === today;
          const extras = activityOptions.filter(({ key }) => plan[key]);
          const hasLog = logged.has(day.toDateString());
          const fullDate = day.toLocaleDateString("en-US", { dateStyle: "full" });
          const description = [fullDate, isToday && "Today", primary, ...extras.map(item => item.label),
            hasLog && "workout logged"].filter(Boolean).join(", ");
          return (
            <li key={name}>
              <button
                type="button"
                aria-pressed={selected}
                aria-current={isToday ? "date" : undefined}
                aria-label={description}
                title={description}
                onClick={() => onSelectDate(day)}
              >
                <b>{name.slice(0, 3)} <span>{day.getDate()}</span></b>
                <small>{primary}</small>
                <span className="week-markers" aria-hidden="true">
                  {extras.map(({ key }) => <i key={key} data-activity={key} />)}
                  {isToday && <span className="today-label">Today</span>}
                </span>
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
