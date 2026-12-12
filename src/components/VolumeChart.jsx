import Counter from "./Counter";
import { trendStyle, chartAnimation, crosshair, tracking, volumeSeries } from "../utils/chartStyle";
import { getWorkoutVolume, hasVolumeSets } from "../utils/workoutSets";
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export default function VolumeChart({ logs }) {
  const filteredLogs = logs.filter(hasVolumeSets);

  // Calculate total volume for filtered logs
  const totalVolume = filteredLogs.reduce((sum, log) => {
    const logVolume = getWorkoutVolume(log.sets);
    return sum + logVolume;
  }, 0);

  const { labels, volumes, tooltip } = volumeSeries(filteredLogs);

const data = {
  labels,
  datasets: [
    {
      label: "Total Volume (Reps × Weight)",
      data: volumes,
      ...trendStyle("#bcff32"),
    },
  ],
};

const options = {
  responsive: true,
  animation: chartAnimation,
  interaction: tracking,
  plugins: {
    tooltip,
    legend: { display: false },
    title: { display: false },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: {
        color: "#bac8d7",
        maxTicksLimit: 7,
        maxRotation: 0,
        minRotation: 0,
      },
    },
    y: {
      grid: { color: "#34404c" },
      ticks: { color: "#bac8d7" },
    },
  },
};

return (
  <div className="bg-gray-900 text-white rounded-xl p-4 space-y-4">
    <div className="flex justify-end items-center mb-2">
      <span className="text-lg text-green-400 font-bold">
        <Counter value={totalVolume} /> lbs{" "}
        ({(totalVolume / 2000).toFixed(2).toLocaleString()} tons)
      </span>
    </div>

    {labels.length ? <Line plugins={[crosshair]} data={data} options={options} /> : <p className="empty-chart">No volume logged for this selection.</p>}
  </div>
);
}
