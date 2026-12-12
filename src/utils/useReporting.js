import { useState } from "react";
import { dayKey, filterDates, periodRange } from "./reports.js";
import { parseCountdownDate } from "./countdown.js";

export const periods = {
  week: "This week", "30": "Last 30 days", month: "This month", ytd: "Year to date",
  previous: "Previous year", operation: "Operation Second Chapter", baseline: "Baseline week",
  all: "All time", custom: "Custom dates",
};
export function useReporting(today, kickoff, logs, conditioning, assessments) {
  const [period, select] = useState("ytd");
  const [custom, edit] = useState({ start: today.slice(0,4) + "-01-01", end: today });
  const range = periodRange(period, today, kickoff, custom);
  const year = Number(today.slice(0,4));
  const years = new Set([year, year - 1]);
  for (const log of [...logs, ...conditioning, ...assessments.records]) {
    const y = Number(dayKey(log.date).slice(0,4));
    if (y > 0 && y <= year) years.add(y);
  }
  const valid = period !== "custom" || (parseCountdownDate(custom.start) && parseCountdownDate(custom.end)
    && custom.start <= custom.end && custom.end <= today);
  const selection = valid ? range : { start: "9999-12-31", end: "" };
  const annual = period === "ytd" || period === "previous" || /^\d{4}$/.test(period);
  return {
    period, select, custom, edit, today, kickoff, annual, valid, range: selection,
    years: [...years].sort((a,b) => b-a),
    logs: filterDates(logs, selection), conditioning: filterDates(conditioning, selection),
    assessments: filterDates(assessments.records, selection),
    label: periods[period] || period,
  };
}
