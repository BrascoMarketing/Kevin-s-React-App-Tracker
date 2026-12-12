import Counter from "./Counter";
import { trendStyle, chartAnimation, crosshair, tracking, volumeSeries } from "../utils/chartStyle";
import { getWorkoutVolume, hasVolumeSets } from "../utils/workoutSets";
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';
import { getCategoryColor } from '../utils/categoryColors';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export default function WorkoutTypeVolumeChart({ logs, viewedDate, exerciseCategories }) {
  // Safely get the weekly schedule from localStorage
  const weeklySchedule = JSON.parse(localStorage.getItem('weeklySchedule') || '{}');

  // Determine workout type based on the viewedDate
  const dayName = viewedDate.toLocaleDateString("en-US", { weekday: "long" });
  const workoutType = weeklySchedule[dayName] || "Rest";

  // Filter logs by workout type only
  const filteredLogs = logs.filter((log) => {
    return log.type === workoutType && hasVolumeSets(log);
  });

  // Calculate total volume for filtered logs
  const totalVolume = filteredLogs.reduce((sum, log) => {
    const logVolume = getWorkoutVolume(log.sets);
    return sum + logVolume;
  }, 0);

  const { labels, volumes, tooltip } = volumeSeries(filteredLogs);
  const averageVolume = labels.length ? (totalVolume / labels.length).toFixed(2) : 0;

  const category = exerciseCategories.find(({ name }) => name === workoutType);
  const lineColor = category?.color ? getCategoryColor(workoutType, category.color) : "#36e1f5";

  const data = {
    labels,
    datasets: [
      {
        label: `${workoutType} Volume (Reps × Weight)`,
        data: volumes,
        ...trendStyle(lineColor),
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
    <div>
      <h2 className="text-white text-xl font-bold">{workoutType} Volume</h2>
      <h3 className="text-gray-500 text-xs font-bold mb-4">(Reps x Weight)</h3>
      <div className="bg-gray-900 text-white rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap gap-1 justify-between items-center mb-2">
          <span className="text-sm font-bold">{workoutType} Volume</span>
          <span className="text-sm font-bold" style={{ color: `color-mix(in srgb, ${lineColor} 60%, white)` }}>
            <Counter value={totalVolume} /> lbs{" "}
            ({(totalVolume / 2000).toFixed(2).toLocaleString()} tons)
          </span>
        </div>
        {labels.length ? <Line plugins={[crosshair]} data={data} options={options} /> : <p className="empty-chart">No volume logged for this selection.</p>}
        <div className="text-center text-sm text-white font-bold mt-6 bg-slate-800 p-2 rounded-md">
        Average Volume per <span className="text-sm font-bold" style={{ color: `color-mix(in srgb, ${lineColor} 60%, white)` }}>{workoutType}</span> Workout: <span className="text-sm font-bold" style={{ color: `color-mix(in srgb, ${lineColor} 60%, white)` }}>{Number(averageVolume).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} lbs</span>
      </div>
      </div>
    </div>
  );
}
