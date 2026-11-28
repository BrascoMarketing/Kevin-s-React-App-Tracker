import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { getCountdownDays } from '../utils/countdown';

export default function CalendarPanel({ viewedDate, setViewedDate, logs, countdownDate }) {
  const loggedDates = [...new Set(logs.map(log => new Date(log.date).toDateString()))];

  const daysLeft = getCountdownDays(countdownDate, viewedDate);

  return (
    <div className="bg-gray-900 text-white rounded-xl p-4">        
      <div className="calendar-wrapper">
        <Calendar
          onChange={setViewedDate}
          value={viewedDate}
          calendarType="gregory"
          minDetail="month"
          className="!bg-gray-900 !text-white !border-none"
          tileContent={({ date, view }) => {
            if (view !== 'month') return null;

            const isLogged = loggedDates.includes(date.toDateString());            

            return (
              <div className="flex justify-center items-center">
                {isLogged && <div className="indicator w-3 h-3 bg-blue-500 rounded-full"></div>}                
              </div>
            );
          }}
        />
      </div>

      {daysLeft !== null && (
        <p className="mt-2 text-center text-gray-200">
          <strong className="text-2xl">{daysLeft}</strong> {daysLeft === 1 ? "day" : "days"} left
        </p>
      )}
    </div>
  );
}
