import { getWorkoutVolume, isTimedSet } from "./workoutSets";
import { Chart, Filler } from "chart.js";

Chart.register(Filler);

export const chartAnimation = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ? false : { duration: 450 };

export function trendStyle(color) {
  let fill;
  let top, bottom;
  return {
    borderColor: color,
    borderWidth: 2,
    pointBackgroundColor: color,
    pointBorderColor: "#e7fdff",
    pointRadius: ({ dataIndex, dataset }) => dataIndex === dataset.data.length - 1 ? 4 : dataset.data.length > 24 ? 0 : 2,
    pointHitRadius: 9,
    fill: true,
    tension: 0.28,
    backgroundColor({ chart }) {
      const area = chart.chartArea;
      if (!area) return "transparent";
      if (!fill || top !== area.top || bottom !== area.bottom) {
        ({ top, bottom } = area);
        fill = chart.ctx.createLinearGradient(0, top, 0, bottom);
        fill.addColorStop(0, color + "78");
        fill.addColorStop(0.4, color + "40");
        fill.addColorStop(0.8, color + "14");
        fill.addColorStop(1, color + "00");
      }
      return fill;
    },
  };
}

export const tracking = { mode: "index", intersect: false, axis: "x" };

export const crosshair = {
  id: "session-crosshair",
  afterDatasetsDraw({ ctx, tooltip, chartArea }) {
    const point = tooltip?.getActiveElements()[0]?.element;
    if (!point || !tooltip.opacity) return;
    const { x, y } = point;
    ctx.save();
    ctx.strokeStyle = point.options.backgroundColor;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 6;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x, chartArea.top);
    ctx.lineTo(x, chartArea.bottom);
    ctx.moveTo(chartArea.left, y);
    ctx.lineTo(chartArea.right, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  },
};

export const floatingTip = {
  backgroundColor: "#07111bf5",
  borderColor: "#52677d",
  borderWidth: 1,
  padding: 10,
  displayColors: false,
  titleColor: "#bcff32",
  bodyColor: "#f4f7fb",
  position: "nearest",
};

// Keep the local year in each key even when the axis only needs month/day.
export function volumeSeries(logs) {
  const days = new Map();
  for (const log of logs) {
    const key = new Date(log.date).setHours(0, 0, 0, 0);
    const day = days.get(key) ?? { date: new Date(key), volume: 0, sets: 0, reps: 0 };
    day.volume += getWorkoutVolume(log.sets);
    for (const set of log.sets) {
      if (isTimedSet(set)) continue;
      day.sets++;
      day.reps += Number(set.reps) || 0;
    }
    days.set(key, day);
  }
  const rows = [...days.values()].sort((a, b) => a.date - b.date);
  const multiYear = rows[0]?.date.getFullYear() !== rows.at(-1)?.date.getFullYear();
  const axis = new Intl.DateTimeFormat("en-US", {
    month: "numeric", day: "numeric", year: multiYear ? "2-digit" : undefined,
  });
  return {
    labels: rows.map(row => axis.format(row.date)),
    volumes: rows.map(row => row.volume),
    tooltip: {
      ...floatingTip,
      callbacks: {
        title: ([item]) => rows[item.dataIndex].date.toLocaleDateString("en-US", { dateStyle: "medium" }),
        label: ({ dataIndex }) => {
          const { volume, sets, reps } = rows[dataIndex];
          return [`${volume.toLocaleString()} lb`, `${sets} sets / ${reps} reps`];
        },
      },
    },
  };
}
