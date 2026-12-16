import { weekdays } from "../utils/conditioning";

export default function WeeklyScheduleBuilder({ exerciseCategories, schedule, onChange }) {
  return (
    <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 shadow-lg">
      <h2 className="text-white text-xl font-bold mb-4">Weekly Schedule</h2>
      <ul className="schedule-rows">
        {weekdays.map((day) => (
          <li key={day} className="flex justify-between items-center">
            <span>{day}</span>
            <select
              aria-label={day}
              value={schedule[day] || "Rest"}
              onChange={(e) => onChange({ ...schedule, [day]: e.target.value })}
              className="bg-zinc-800 text-white border border-gray-600 p-1 rounded"
            >
              <option value="Rest">Rest</option>
              {exerciseCategories
                .filter((cat) => cat.name !== "Rest")
                .map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
            </select>
          </li>
        ))}
      </ul>
    </div>
  );
}
