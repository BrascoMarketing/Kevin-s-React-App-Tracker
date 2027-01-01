import { useMemo } from "react";
import { assessmentRows, filterDates, formatBadges, periodRange, previousYear, reportRecords, strengthRows, summarize } from "../utils/reports";
import { formatDuration } from "../utils/conditioning";
import { parseCountdownDate } from "../utils/countdown";
import ConditioningHistory from "./ConditioningHistory";
import Counter from "./Counter";
import { TrophyIcon } from "@heroicons/react/24/solid";

const number = n => n.toLocaleString("en-US", { maximumFractionDigits: 1 });
const dateLabel = day => parseCountdownDate(day)?.toLocaleDateString("en-US", { timeZone: "UTC", dateStyle: "medium" });

export function PeriodPicker({ report }) {
  const { period, periods, select, custom, edit, range, years, valid, today } = report;
  return (
    <div className="period-picker">
      <label>Reporting period
        <select className="max-w-full text-ellipsis" title={report.label} value={period} onChange={e => select(e.target.value)}>
          {Object.entries(periods).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          <optgroup label="Year in review">
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </optgroup>
        </select>
      </label>
      {period === "custom" && ["start", "end"].map(key =>
        <label key={key}>{key === "start" ? "From" : "Through"}
          <input type="date" max={today} value={custom[key]} onChange={e => edit({ ...custom, [key]: e.target.value })} />
        </label>)}
      <p aria-live="polite">{!valid ? "Choose two dates in order, ending today or earlier." :
        range.start > today ? "Starts " + dateLabel(range.start) :
        (range.start ? dateLabel(range.start) + " to " : "Through ") + dateLabel(range.end)}</p>
      <p>Filters both volume charts, conditioning and the report. Workout history stays complete.</p>
    </div>
  );
}

function ActivityMap({ days, year, end }) {
  const peak = Math.max(1, ...days.values());
  return (
    <div className="activity-map">
      <h3>Training days by month</h3>
      <p>Darker green marks activity. Brighter green means more volume.</p>
      {Array.from({ length: 12 }, (_, m) => {
        const month = year + "-" + String(m+1).padStart(2, "0");
        const count = new Date(Number(year), m+1, 0).getDate();
        return (
          <div key={month}>
            <span>{new Date(Number(year),m,1).toLocaleString("en-US",{month:"short"})}</span>
            {Array.from({length:count}, (_,i) => {
              const day = month + "-" + String(i+1).padStart(2,"0");
              const active = days.has(day);
              return <i key={day} title={day + (active ? " / " + number(days.get(day)) + " lb" : "")}
                style={{ background: active ? "var(--lime)" : "#53657a", opacity: day > end ? .07 : active ? .4 + .6 * days.get(day)/peak : .28 }} />;
            })}
          </div>
        );
      })}
    </div>
  );
}

function Comparison({ stats, prior, range, label }) {
  return (
    <div className="report-table">
      <h3>{label}</h3>
      <p>{dateLabel(range.start)} to {dateLabel(range.end)}</p>
      {!prior.days.size ? <p>No earlier training logged for this period.</p> :
        <table><thead><tr><th>Metric</th><th>Earlier</th><th>Selected</th><th>Change</th></tr></thead>
          <tbody>{[
            ["Volume (lb)", prior.volume, stats.volume], ["Training days", prior.days.size, stats.days.size],
            ["Sets", prior.sets, stats.sets], ["lb / day", prior.average, stats.average],
          ].map(([name,a,b]) => <tr key={name}><th>{name}</th><td>{number(a)}</td><td>{number(b)}</td>
            <td>{a ? (b > a ? "+" : "") + number(100*(b-a)/a) + "%" : "-"}</td></tr>)}</tbody>
        </table>}
    </div>
  );
}

export default function TrainingReport({ report, history, conditioning, assessments }) {
  const { range, kickoff, today, annual, period, logs, valid, programTitle } = report;
  const operation = period === "operation";
  const baseline = periodRange("baseline", today, kickoff);
  const stats = summarize(logs, report.conditioning, report.assessments);
  const priorRange = annual ? previousYear(range) : baseline;
  const prior = summarize(filterDates(history, priorRange), filterDates(conditioning, priorRange),
    filterDates(assessments.records, priorRange));
  const rows = assessmentRows(assessments, range, operation ? baseline : null);
  const strength = operation ? strengthRows(history, range, baseline) : [];
  const records = useMemo(() => reportRecords(history, { start: range.start, end: range.end }, kickoff),
    [history, range.start, range.end, kickoff]);
  const { frequent, improved, peak, days } = stats;
  const title = annual ? range.start.slice(0,4) + " / Year in review" : report.label;
  if (!valid) return <p role="alert">Correct the reporting dates above to view your report.</p>;

  return (
    <section className="panel training-report [overflow-wrap:anywhere]" aria-label="Training report">
      <div className="report-head">
        <div>
          <h2>{title}</h2>
          <p>{range.start > today ? "Starts " + dateLabel(range.start) :
            (range.start ? dateLabel(range.start) + " to " : "Through ") + dateLabel(range.end)}</p>
        </div>
        <button onClick={() => window.print()}>Print / Save PDF</button>
      </div>
      <p>{programTitle} starts {dateLabel(kickoff)}. Baseline week runs {dateLabel(baseline.start)} to {dateLabel(baseline.end)}.</p>
      <dl className="report-numbers">
        {[[stats.volume, "Volume (lb)"], [Number((stats.volume/2000).toFixed(2)), "US tons"], [days.size, "Training days"],
          [stats.sets,"Sets"], [stats.longest,"Best streak (days)"], [records.length,"New bests"]].map(([value,label]) =>
          <div key={label}><dt>{label}</dt><dd><Counter value={value} /></dd></div>)}
      </dl>
      <p>Training days include sets, conditioning and assessments. Each day counts once.</p>
      {!days.size && <p>No training logged for this period.</p>}
      <div className="report-columns">
        {annual && <Comparison stats={stats} prior={prior} range={priorRange} label="Same dates last year" />}
        {annual && <ActivityMap days={days} year={range.start.slice(0,4)} end={range.end} />}
        {operation && <div>
          <h3>Baseline week</h3>
          <p>{prior.days.size} training days / {prior.sets} sets / {number(prior.volume)} lb</p>
          <p>Average per training day: {number(prior.average)} lb baseline / {days.size ? number(stats.average) + " lb since kickoff" : "awaiting first workout"}</p>
        </div>}
        {days.size > 0 && <div>
          <h3>Highlights</h3>
          {peak && <p>Highest volume: {number(peak[1])} lb on {dateLabel(peak[0])}</p>}
          {frequent && <p>Most frequent: {frequent.name} ({frequent.days.size} days)</p>}
          {improved && <p>Largest volume gain from first to latest: {improved.name} (+{number(improved.last-improved.first)} lb)</p>}
          <p>Average per training day: {number(stats.average)} lb</p>
        </div>}
        {rows.length > 0 && <div className="report-table">
          <h3>Fitness assessments</h3>
          <table><thead><tr><th>Event</th><th>{operation ? "Baseline" : "First"}</th><th>Latest</th><th>Change</th></tr></thead>
            <tbody>{rows.map(row => <tr key={row.key}><th>{row.name}</th><td>{row.first}</td><td>{row.latest}</td><td>{row.change}</td></tr>)}</tbody>
          </table>
          <p>Shorter completion times show a negative change.</p>
        </div>}
      </div>
      {strength.length > 0 && <div className="report-table">
        <h3>{programTitle} / Progress by exercise</h3>
        <p>Last effort in baseline week compared with the latest since kickoff. Volume includes all sets for that exercise.</p>
        <table><thead><tr><th>Exercise</th><th>Baseline</th><th>Latest</th><th>Change</th></tr></thead>
          <tbody>{strength.map(({ key, name, metric, baseline, latest }) => {
            const display = metric === "hold" ? formatDuration : number;
            const change = latest && latest.value - baseline.value;
            return <tr key={key}><th>{name} / {metric === "hold" ? "longest hold" : "volume (lb)"}</th>
              <td>{display(baseline.value)}</td><td>{latest ? display(latest.value) : "-"}</td>
              <td>{latest ? (change > 0 ? "+" : change < 0 ? "-" : "") + display(Math.abs(change)) : "-"}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>}
      {records.length > 0 && <div>
        <h3>Personal bests</h3>
        <ul className="best-list">{records.map((r,i) => <li key={i}>
          {dateLabel(r.day)} / {r.name} / {r.metric === "hold" ? formatDuration(r.value) + " hold" : number(r.value) + " lb volume"}
          <strong><TrophyIcon className="record-trophy" /> {formatBadges(r.badges, programTitle)}</strong>
        </li>)}</ul>
      </div>}
      <ConditioningHistory logs={report.conditioning} />
    </section>
  );
}
