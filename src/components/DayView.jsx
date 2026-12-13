import { trendStyle, chartAnimation, crosshair, tracking, floatingTip } from "../utils/chartStyle";
import { exerciseTooltip, showExerciseTooltip } from "../utils/exerciseTooltip";
import { loadExerciseLogs } from "../utils/storage";
import { formatDuration } from "../utils/conditioning";
import { describeWorkoutSet, getWorkoutVolume, hasVolumeSets, isTimedSet } from "../utils/workoutSets";
import { getCategoryColor } from "../utils/categoryColors";
import { useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import { ChevronDoubleLeftIcon, ChevronDoubleRightIcon, CalendarDaysIcon, PlusIcon, TrashIcon, ArrowUturnLeftIcon, CheckBadgeIcon, ArrowsPointingOutIcon, ArrowsPointingInIcon, EyeIcon, EyeSlashIcon } from "@heroicons/react/24/solid";
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

function LineChart({ exerciseName, logs, timed, lineColor }) {
  const setsByDay = new Map();
  for (const log of [...logs].reverse()) {
    const sets = log.sets.filter((set) => isTimedSet(set) === timed);
    if (!sets.length && (timed || log.sets.length)) continue;
    const date = new Date(log.date);
    date.setHours(0, 0, 0, 0);
    setsByDay.set(date.getTime(), [...(setsByDay.get(date.getTime()) ?? []), ...sets]);
  }

  const days = [...setsByDay.keys()];
  const spansYears = days.length > 1 && new Date(days[0]).getFullYear() !== new Date(days.at(-1)).getFullYear();
  const labels = days.map((day) => new Date(day).toLocaleDateString("en-US", {
    month: "numeric", day: "numeric", ...(spansYears ? { year: "numeric" } : {}),
  }));
  const setsByDate = [...setsByDay.values()];
  const metric = timed ? "Longest Hold" : "Volume";
  const values = setsByDate.map((sets) => timed
    ? sets.reduce((longest, set) => Math.max(longest, set.durationSeconds), 0)
    : getWorkoutVolume(sets));

  const data = {
    labels,
    datasets: [
      {
        label: timed ? metric : "Volume (Reps * Weight)",
        data: values,
        ...trendStyle(lineColor),
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: chartAnimation,
    interaction: tracking,
    plugins: {
      legend: { display: false },
      title: {
        display: false,
        text: `${exerciseName} ${metric} Over Time`,
        color: '#fff',
        font: { size: 14 },
      },
      tooltip: {
        ...floatingTip,
        enabled: false,
        external: showExerciseTooltip,
        callbacks: {
          label: (context) => {
            const value = timed ? formatDuration(context.raw) : `${context.raw} lbs`;
            const sets = setsByDate[context.dataIndex];
            return [`${metric}: ${value}`, ...(sets.length ? sets.map(describeWorkoutSet) : ["No sets logged"])];
          },
        },
      },
    },
    scales: {
      x: {
        ticks: {
          color: '#fff',
          maxRotation: 0,
          minRotation: 0,
          maxTicksLimit: 3,
        },
        grid: { display: false },
      },
      y: {
        ticks: {
          color: '#fff',
          maxTicksLimit: 3,
          ...(timed ? { precision: 0, callback: (value) => formatDuration(value) } : {}),
        },
        grid: { color: 'rgba(255, 255, 255, 0.1)' },
        title: {
          display: true,
          text: timed ? "Longest hold (min:sec)" : "Volume (lbs)",
          color: '#fff',
        },
      },
    },
  };

  return (
    <div className="chart-holder h-50 mb-4">
      <Line plugins={[crosshair, exerciseTooltip]} data={data} options={options} aria-label={`${exerciseName} ${metric} Over Time`} />
    </div>
  );
}

// Generate unique key for each exercise on a specific day
function getExerciseDayKey(exerciseId, date) {
  const midnightTimestamp = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return `${exerciseId}-${midnightTimestamp}`;
}

// Safely get the category assigned for a given date
function getCategoryForDate(date) {
  const dayName = date.toLocaleDateString("en-US", { weekday: "long" });
  const savedSchedule = JSON.parse(localStorage.getItem("weeklySchedule")) || {};
  return savedSchedule[dayName] || "Rest";
}

function SetNote({ note }) {
  return note && <p className="whitespace-pre-wrap break-words text-sm text-gray-300">{note}</p>;
}

function ExerciseHistory({ id, logs }) {
  return (
    <div id={id} className="mb-4 rounded border border-gray-700 bg-gray-800 p-3 text-sm">
      <h4 className="mb-2 font-semibold">Recent Sessions</h4>
      {logs.length === 0 ? (
        <p className="text-gray-300">No sessions logged yet.</p>
      ) : (
        <ol className="divide-y divide-gray-700">
          {logs.slice(0, 5).map((log) => (
            <li key={log.id} className="py-2">
              <p className="font-medium">
                {new Date(log.date).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
              {log.sets.length > 0 ? (
                <ul className="text-gray-300">
                  {log.sets.map((set, index) => (
                    <li key={index}>
                      Set {index + 1}: {describeWorkoutSet(set)}
                      <SetNote note={set.note} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-300">No sets logged.</p>
              )}
              {log.note && (
                <p className="mt-1 whitespace-pre-wrap break-words text-gray-300">
                  <strong>Note:</strong> {log.note}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export default function DayView({ exercises, exerciseCategories, categoryOrder, viewedDate, setViewedDate, setExerciseLogs, renderFinish }) {
  const [exerciseStates, setExerciseStates] = useState({});
  const [bonusSelection, setBonusSelection] = useState({});
  const [openHistoryKey, setOpenHistoryKey] = useState(null);
  const viewedCategory = getCategoryForDate(viewedDate);
  const category = exerciseCategories.find(({ name }) => name === viewedCategory);
  const lineColor = category?.color ? getCategoryColor(viewedCategory, category.color) : "#36e1f5";
  const exerciseIdsForToday = categoryOrder[viewedCategory] || [];
  const exercisesForToday = exerciseIdsForToday.map((id) => exercises[id]).filter(Boolean);
  const savedLogs = loadExerciseLogs();
  const viewedDay = viewedDate.toDateString();
  const scheduledExerciseIds = new Set(
    viewedCategory === "Rest" ? [] : exercisesForToday.map((exercise) => exercise.id)
  );
  const otherNotes = savedLogs.filter((log) =>
    new Date(log.date).toDateString() === viewedDay &&
    !scheduledExerciseIds.has(log.exerciseId) &&
    (log.note || log.sets.some((set) => set.note))
  );
  const otherWorkoutNotes = otherNotes.length > 0 && (
    <section className="mt-4 text-white">
      <h3 className="font-semibold mb-2">Workout Notes</h3>
      {otherNotes.map((log) => (
        <div key={log.exerciseId} className="mb-2">
          <strong>{log.name}</strong>
          {log.note && <p className="whitespace-pre-wrap break-words">{log.note}</p>}
          {log.sets.map((set, index) => set.note && (
            <div key={index}>
              <span className="text-sm">Set {index + 1}: {describeWorkoutSet(set)}</span>
              <SetNote note={set.note} />
            </div>
          ))}
        </div>
      ))}
    </section>
  );

  const [isToggled, setIsToggled] = useState(false);
  const [isShowSets, setIsShowSets] = useState(false);

  const toggleClass = () => {
    setIsToggled(!isToggled);
  };
  const toggleShowSets = () => {
    setIsShowSets(!isShowSets);
  };

  useEffect(() => {
    const initialStates = {};
    savedLogs.forEach((log) => {
      const dayKey = getExerciseDayKey(log.exerciseId, new Date(log.date));
      initialStates[dayKey] = {
        sets: log.sets,
        completed: log.completed,
        completedDate: log.date,
        note: log.note,
      };
    });
    setExerciseStates(initialStates);
  }, [viewedDate]);

  const primaryReady = exercisesForToday.every((exercise) =>
    exerciseStates[getExerciseDayKey(exercise.id, viewedDate)]?.completed
  );
  const dayLogs = savedLogs.filter((log) => new Date(log.date).toDateString() === viewedDay);
  const recordedBonus = dayLogs.find((log) => log.bonus);
  const bonusOptions = Object.values(exercises).filter((exercise) =>
    !scheduledExerciseIds.has(exercise.id) && !dayLogs.some((log) => log.exerciseId === exercise.id && !log.bonus)
  );
  const bonusId = recordedBonus?.exerciseId ?? bonusSelection[viewedDay] ?? "";
  const bonus = primaryReady ? bonusOptions.find((exercise) => exercise.id === bonusId) : null;
  const workoutExercises = bonus ? [...exercisesForToday, bonus] : exercisesForToday;
  const bonusPicker = primaryReady && (
    <div className="mb-3 text-sm text-white">
      {recordedBonus ? (
        <p>Bonus exercise: {recordedBonus.name}</p>
      ) : bonusOptions.length > 0 && (
        <label className="block">
          Bonus exercise (optional)
          <select className="mt-1 block w-full rounded bg-gray-800 p-2" value={bonus?.id ?? ""}
            onChange={(event) => setBonusSelection({ ...bonusSelection, [viewedDay]: event.target.value })}>
            <option value="">No bonus exercise</option>
            {bonusOptions.map((exercise) => <option key={exercise.id} value={exercise.id}>{exercise.name}</option>)}
          </select>
        </label>
      )}
    </div>
  );
  const bonusReady = !bonus || exerciseStates[getExerciseDayKey(bonus.id, viewedDate)]?.completed;

  const workout = viewedCategory === "Rest" ? (
    <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 shadow-lg text-white flex-1">
      <Navigation viewedDate={viewedDate} setViewedDate={setViewedDate} />
      <h2 className="text-xl font-bold mb-4">Rest Day - Weekly Summary</h2>
      {savedLogs.length > 0 ? (
        <WeeklySummary savedLogs={savedLogs} viewedDate={viewedDate} />
      ) : (
        <p>No workout data available for this week. Enjoy your rest day!</p>
      )}
      {otherWorkoutNotes}
    </div>
  ) : (
    <div className="panel workout">
      <div className="workout-title">
        <div>
          <h2>{viewedCategory}{["Pull", "Push", "Legs"].includes(viewedCategory) && " Day"}</h2>
          <p>{viewedDate.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
        </div>
        <Navigation viewedDate={viewedDate} setViewedDate={setViewedDate} />
      </div>
      <div className="workout-tools">
        <button aria-label={isToggled ? "Restore scrolling" : "Expand workout"} onClick={toggleClass}>
          {!isToggled ? <ArrowsPointingOutIcon className="h-4 w-4" /> : <ArrowsPointingInIcon className="h-4 w-4" />}
        </button>
        <button className="text-white" onClick={toggleShowSets}>
          {!isShowSets ? <div className="flex items-center"><EyeIcon className="h-4 w-4 mr-2" />Show Stats</div> : <div className="flex items-center"><EyeSlashIcon className="h-4 w-4 mr-2" />Hide Stats</div>}
        </button>
      </div>

      {bonusPicker}
      {workoutExercises.length === 0 ? (
        <p>No exercises assigned for today.</p>
      ) : (
        <div className={`${!isToggled ? 'exercises-wrapper active' : 'exercises-wrapper'} ${!isShowSets ? 'showsetsNo' : 'showsetsYes'}`}>
          <div className="scroll-window">
            {workoutExercises.map((ex) => {
              const stateKey = getExerciseDayKey(ex.id, viewedDate);
              const currentState = exerciseStates[stateKey] || { sets: [], completed: false };
              const exerciseLogs = savedLogs
                .filter((log) => log.exerciseId === ex.id)
                .sort((a, b) => b.date - a.date);
              const lastLog = exerciseLogs[0];
              const count = currentState.sets.length;
              const target = ex.targetSets || 3;
              const historyId = `exercise-history-${stateKey}`;
              const historyOpen = openHistoryKey === stateKey;

              return (
                <div
                  key={ex.id}
                  className={`text-white indi-exercise border border-gray-700 rounded p-2 mb-4 bg-gray-900 ${
                    currentState.completed ? 'completed-exercise' : count ? 'in-progress' : ''
                  }`}
                >
                  <div className="exercise-info">
                    <span>{currentState.completed ? "Done" : count >= target ? "Target reached" : count ? "In progress" : "Scheduled"}</span>
                    <span>{count} of {target} sets</span>
                    <progress value={Math.min(count, target)} max={target} aria-label="Exercise sets" />
                  </div>
                  <h3>
                    <button
                      type="button"
                      aria-expanded={historyOpen}
                      aria-controls={historyOpen ? historyId : undefined}
                      className="flex flex-wrap items-baseline gap-x-2 text-left hover:underline"
                      onClick={() => setOpenHistoryKey(historyOpen ? null : stateKey)}
                    >
                      {ex.name}
                      <span className="text-xs font-normal text-gray-300">
                        {historyOpen ? "Hide history" : "View history"}
                      </span>
                    </button>
                  </h3>
                  {historyOpen && <ExerciseHistory id={historyId} logs={exerciseLogs} />}
                  <div className="exercise-history">
                    {lastLog && (lastLog.sets.length > 0 || lastLog.note) && (
                      <div className="text-sm text-gray-400 mb-4 last-logged">
                        <strong>Last session</strong>{" "}
                        {lastLog.sets.map((set, index) => (
                          <div key={index}>
                            {describeWorkoutSet(set)}
                            <SetNote note={set.note} />
                          </div>
                        ))}
                        {lastLog.note && (
                          <p className="mt-1 whitespace-pre-wrap break-words">{lastLog.note}</p>
                        )}
                      </div>
                    )}

                    {exerciseLogs.length > 0 && <LineChart exerciseName={ex.name} logs={exerciseLogs} timed={ex.timed === true} lineColor={lineColor} />}
                  </div>

                  {!currentState.completed && (
                    <SetLogger
                      key={`${stateKey}-${Boolean(ex.timed)}`}
                      timed={ex.timed}
                      onAddSet={(set) => {
                        const updatedSets = [...currentState.sets, set];
                        setExerciseStates({ ...exerciseStates, [stateKey]: { ...currentState, sets: updatedSets } });
                      }}
                      useBodyweight={ex.useBodyweight}
                      userBodyWeight={parseFloat(localStorage.getItem("userBodyWeight") || 0)}
                    />
                  )}

                  <ul className="list-disc list-inside mb-2 sets-done">
                    {currentState.sets.map((set, i) => (
                      <li key={i} className="flex items-start gap-2 mb-1">
                        <div className="min-w-0">
                          <span>Set {i + 1}</span> {describeWorkoutSet(set)}
                          <SetNote note={set.note} />
                        </div>
                        <button aria-label={`Delete set ${i + 1}`}
                          onClick={() => {
                            const updatedSets = currentState.sets.filter((_, index) => index !== i);
                            setExerciseStates({ ...exerciseStates, [stateKey]: { ...currentState, sets: updatedSets } });
                          }}
                          className="text-red-400 hover:underline"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>

                  {currentState.completed ? (
                    currentState.note && (
                      <div className="mb-2 text-sm">
                        <strong>Workout Note</strong>
                        <p className="whitespace-pre-wrap break-words">{currentState.note}</p>
                      </div>
                    )
                  ) : (
                    <label className="block mb-2 text-sm">
                      Workout Note <span className="text-gray-400">(optional)</span>
                      <textarea
                        aria-label={`Workout note for ${ex.name}`}
                        className="block w-full mt-1 rounded border border-gray-600 bg-gray-800 p-2 text-white"
                        rows={2}
                        value={currentState.note ?? ""}
                        onChange={(event) => {
                          setExerciseStates({
                            ...exerciseStates,
                            [stateKey]: { ...currentState, note: event.target.value },
                          });
                        }}
                      />
                    </label>
                  )}

                  {!currentState.completed ? (
                    <button
                      onClick={() => {
                        const newCompleted = !currentState.completed;
                        const note = currentState.note?.trim() || "";
                        setExerciseStates({
                          ...exerciseStates,
                          [stateKey]: { ...currentState, note, completed: newCompleted, completedDate: Date.now() },
                        });

                        if (newCompleted) {
                          const updatedLogs = loadExerciseLogs().filter(
                            (log) =>
                              !(log.exerciseId === ex.id && new Date(log.date).toDateString() === viewedDate.toDateString())
                          );
                          const logEntry = {
                            id: uuidv4(),
                            exerciseId: ex.id,
                            name: ex.name,
                            type: viewedCategory,
                            date: viewedDate.getTime(),
                            sets: currentState.sets,
                            ...(note ? { note } : {}),
                            ...(ex.id === bonus?.id || recordedBonus?.exerciseId === ex.id ? { bonus: true } : {}),
                            completed: newCompleted,
                            completedDate: Date.now(),
                          };
                          updatedLogs.push(logEntry);
                          localStorage.setItem("exerciseLogs", JSON.stringify(updatedLogs));
                          setExerciseLogs(updatedLogs);
                          // Dispatch custom event
                          window.dispatchEvent(new Event('exerciseLogsUpdated'));
                        }
                      }}
                      disabled={ex.timed && !currentState.sets.length}
                      className="completion bg-green-600 text-white px-2 py-1 rounded disabled:opacity-50"
                    >
                      Mark as Done
                    </button>
                  ) : (
                    <div className="completed-actions flex items-center space-x-2">
                      <p className="flex items-center text-green-400">
                        <CheckBadgeIcon className="h-4 w-4 mr-1" /> Completed
                      </p>
                      <button
                        onClick={() => {
                          setExerciseStates({ ...exerciseStates, [stateKey]: { ...currentState, completed: false } });
                        }}
                        aria-label={`Undo completion of ${ex.name}`}
                        className="text-yellow-400 hover:underline"
                      >
                        <ArrowUturnLeftIcon className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {otherWorkoutNotes}
    </div>
  );

  return (
    <>
      {workout}
      {renderFinish(viewedCategory === "Rest" || (primaryReady && bonusReady))}
    </>
  );
}

function Navigation({ viewedDate, setViewedDate }) {
  return (
    <div className="flex items-center justify-center space-x-4 mb-8">
      <button onClick={() => setViewedDate(new Date(viewedDate.getFullYear(), viewedDate.getMonth(), viewedDate.getDate() - 1))} className="flex items-center text-sm text-white px-2 py-1 rounded hover:bg-gray-700">
        <ChevronDoubleLeftIcon className="h-4 w-4 mr-1" /> Previous
      </button>
      <button onClick={() => setViewedDate(new Date())} className="flex items-center text-sm text-white px-2 py-1 rounded hover:bg-gray-700">
        <CalendarDaysIcon className="h-4 w-4 mr-1" /> Today
      </button>
      <button onClick={() => setViewedDate(new Date(viewedDate.getFullYear(), viewedDate.getMonth(), viewedDate.getDate() + 1))} className="flex items-center text-sm text-white px-2 py-1 rounded hover:bg-gray-700">
        Next <ChevronDoubleRightIcon className="h-4 w-4 ml-1" />
      </button>
    </div>
  );
}

function SetLogger({ onAddSet, timed, useBodyweight, userBodyWeight }) {
  const [minutes, setMinutes] = useState("");
  const [seconds, setSeconds] = useState("");
  const [reps, setReps] = useState("");
  const [weight, setWeight] = useState(useBodyweight ? userBodyWeight : "");
  const [note, setNote] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const durationSeconds = Number(minutes) * 60 + Number(seconds);
    if (timed ? !Number.isSafeInteger(durationSeconds) || durationSeconds <= 0 : !reps || !weight) return;
    const trimmedNote = note.trim();
    onAddSet({
      ...(timed ? { durationSeconds } : { reps: parseInt(reps), weight: parseFloat(weight) }),
      ...(trimmedNote ? { note: trimmedNote } : {}),
    });
    setMinutes("");
    setSeconds("");
    setReps("");
    setWeight("");
    setNote("");
  };

  return (
    <form onSubmit={handleSubmit} className="mb-4 grid grid-cols-2 gap-2">
      {timed ? (
        <>
          <input className="min-w-0 rounded bg-gray-700 text-white border border-gray-600 p-1" type="number"
            min="0" aria-label="Hold minutes" placeholder="Minutes" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          <input className="min-w-0 rounded bg-gray-700 text-white border border-gray-600 p-1" type="number"
            min="0" max="59" aria-label="Hold seconds" placeholder="Seconds" value={seconds} onChange={(e) => setSeconds(e.target.value)} />
        </>
      ) : (
        <>
          <input className="min-w-0 rounded bg-gray-700 text-white border border-gray-600 p-1" type="number" aria-label="Reps" placeholder="Reps" value={reps} onChange={(e) => setReps(e.target.value)} />
          <input className="min-w-0 rounded bg-gray-700 text-white border border-gray-600 p-1" type="number" aria-label="Weight" placeholder="Weight (lb)" value={weight} onChange={(e) => setWeight(e.target.value)} />
        </>
      )}
      <textarea
        aria-label="Set note (optional)"
        placeholder="Set note (optional)"
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="col-span-2 min-w-0 rounded border border-gray-600 bg-gray-700 p-2 text-sm text-white"
      />
      <button type="submit" className="col-span-2 flex items-center justify-self-end rounded bg-blue-500 px-3 py-1 text-white">
        <PlusIcon className="h-4 w-4 mr-1" /> Add Set
      </button>
    </form>
  );
}

// Calculate weekly volume data for a given week (Monday to Saturday)
function getWeeklyVolumeData(savedLogs, viewedDate) {
  const volumeByDate = {};

  // Get the start of the week (Monday) relative to viewedDate (Sunday)
  const dayOfWeek = viewedDate.getDay();
  const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const startOfWeek = new Date(viewedDate);
  startOfWeek.setDate(viewedDate.getDate() - daysToMonday);
  startOfWeek.setHours(0, 0, 0, 0); // Start at midnight

  // Initialize the 6 days (Monday to Saturday)
  for (let i = 0; i < 6; i++) {
    const currentDay = new Date(startOfWeek);
    currentDay.setDate(startOfWeek.getDate() + i);
    const formattedDate = `${currentDay.getMonth() + 1}-${currentDay.getDate()}`;
    volumeByDate[formattedDate] = 0;
  }

  // Filter logs for the past week (Monday to Saturday)
  const weekStartTimestamp = startOfWeek.getTime();
  const weekEndTimestamp = new Date(startOfWeek);
  weekEndTimestamp.setDate(startOfWeek.getDate() + 5);
  weekEndTimestamp.setHours(23, 59, 59, 999); // End at the last moment of Saturday

  const weeklyLogs = savedLogs.filter((log) => {
    const logDate = new Date(log.date);
    return logDate.getTime() >= weekStartTimestamp && logDate.getTime() <= weekEndTimestamp.getTime();
  });

  // Sum the volume for each day
  weeklyLogs.forEach((log) => {
    const date = new Date(log.date);
    const formattedDate = `${date.getMonth() + 1}-${date.getDate()}`;
    const totalVolume = getWorkoutVolume(log.sets);
    volumeByDate[formattedDate] = (volumeByDate[formattedDate] || 0) + totalVolume;
  });

  // Prepare chart data
  const sortedDates = Object.keys(volumeByDate).sort((a, b) => {
    const [monthA, dayA] = a.split('-').map(Number);
    const [monthB, dayB] = b.split('-').map(Number);
    return new Date(startOfWeek.getFullYear(), monthA - 1, dayA) - new Date(startOfWeek.getFullYear(), monthB - 1, dayB);
  });
  const volumes = sortedDates.map((date) => volumeByDate[date]);

  return {
    labels: sortedDates,
    volumes,
  };
}

// Calculate total volume for a specific week
function getTotalVolumeForWeek(savedLogs, startOfWeek) {
  const weekStartTimestamp = startOfWeek.getTime();
  const weekEndTimestamp = new Date(startOfWeek);
  weekEndTimestamp.setDate(startOfWeek.getDate() + 5);
  weekEndTimestamp.setHours(23, 59, 59, 999);

  const weeklyLogs = savedLogs.filter((log) => {
    const logDate = new Date(log.date);
    return logDate.getTime() >= weekStartTimestamp && logDate.getTime() <= weekEndTimestamp.getTime();
  });

  return weeklyLogs.reduce((sum, log) => {
    const totalVolume = getWorkoutVolume(log.sets);
    return sum + totalVolume;
  }, 0);
}

// Weekly summary chart component
function WeeklySummary({ savedLogs, viewedDate }) {
  const { labels, volumes } = getWeeklyVolumeData(savedLogs, viewedDate);
  const topExercises = getTopExercises(savedLogs, viewedDate);

  // Calculate total volume for this week
  const thisWeekVolume = volumes.reduce((sum, vol) => sum + vol, 0);

  // Calculate total volume for previous week
  const dayOfWeek = viewedDate.getDay();
  const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const startOfThisWeek = new Date(viewedDate);
  startOfThisWeek.setDate(viewedDate.getDate() - daysToMonday);
  startOfThisWeek.setHours(0, 0, 0, 0);
  const startOfLastWeek = new Date(startOfThisWeek);
  startOfLastWeek.setDate(startOfThisWeek.getDate() - 7);
  const lastWeekVolume = getTotalVolumeForWeek(savedLogs, startOfLastWeek);

  // Calculate volume difference
  const volumeDifference = thisWeekVolume - lastWeekVolume;
  const differenceText = volumeDifference >= 0 ? `+${volumeDifference.toLocaleString()}` : volumeDifference.toLocaleString();

  const data = {
    labels,
    datasets: [
      {
        label: `Total Volume (Reps * Weight)`,
        data: volumes,
        ...trendStyle("#bcff32"),
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: chartAnimation,
    interaction: tracking,
    plugins: {
      legend: { display: false },
      title: {
        display: false,
        text: `Weekly Volume (Monday - Saturday)`,
        color: '#fff',
        font: { size: 16 },
      },
      tooltip: {
        ...floatingTip,
        callbacks: {
          label: (context) => `${context.raw} lbs`,
        },
      },
    },
    scales: {
      x: {
        ticks: {
          color: '#fff',
          maxRotation: 0,
          minRotation: 0,
        },
        grid: { display: false },
      },
      y: {
        ticks: {
          color: '#fff',
          maxTicksLimit: 4,
        },
        grid: { color: 'rgba(255, 255, 255, 0.1)' },
        title: {
          display: true,
          text: 'Volume (lbs)',
          color: '#fff',
        },
      },
    },
  };

  return (
    <div className="bg-gray-900 rounded-lg p-4">
      <div className="chart-holder h-50 mb-4">
        <Line plugins={[crosshair]} data={data} options={options} />
      </div>
      <p className="text-gray-400 text-sm text-center text-yellow-500">
        Total volume lifted this week: <strong className="text-green-400">{thisWeekVolume.toLocaleString()} lbs</strong>
      </p>
      <p className="text-gray-400 text-sm text-center">
        Compared to last week: <strong className={volumeDifference >= 0 ? "text-green-400" : "text-red-400"}>{differenceText} lbs</strong>
      </p>
      <div className="mt-8">
  <h2 className="text-green-400 font-bold mb-2 text-lg">Top 10 Exercises This Week</h2>

  {topExercises.length > 0 ? (
    <table className="w-full text-white text-sm">
      <thead>
        <tr className="border-b border-gray-600">
          <th className="text-left py-2 pl-1">Exercise</th>
          <th className="text-right py-2">Volume</th>
          <th className="text-right py-2 pr-2">Change</th>
        </tr>
      </thead>
      <tbody>
        {topExercises.map((ex, i) => {
          const isUp   = ex.delta > 0;
          const isDown = ex.delta < 0;
          const colorClass = isUp ? "text-green-400" : isDown ? "text-red-400" : "text-gray-500";
          const arrow      = isUp ? "↑" : isDown ? "↓" : "→";
          const sign       = isUp ? "+" : isDown ? "−" : "";
          const deltaText  = ex.delta === 0 ? "—" : `${sign}${ex.deltaAbs.toLocaleString()}`;

          return (
            <tr key={i} className="border-b border-gray-700/70 hover:bg-gray-800/40">
              <td className="py-2.5 pl-1">{ex.name}</td>
              <td className="text-right py-2.5 font-medium">{ex.volume.toLocaleString()} lbs</td>
              <td className={`text-right py-2.5 pr-2 font-medium ${colorClass}`}>
                 {deltaText} lbs {arrow}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  ) : (
    <p className="text-gray-400 text-sm mt-2">No exercises logged this week yet.</p>
  )}
</div>
    </div>
  );
}

function getTopExercises(savedLogs, viewedDate) {
  const thisWeekByName = {};
  const prevWeekByName  = {};

  // ── This week (Mon–Sat) ───────────────────────────────────
  const dayOfWeek = viewedDate.getDay();
  const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const startThis = new Date(viewedDate);
  startThis.setDate(viewedDate.getDate() - daysToMonday);
  startThis.setHours(0, 0, 0, 0);

  const thisStart = startThis.getTime();
  const thisEnd   = new Date(startThis);
  thisEnd.setDate(startThis.getDate() + 5);
  thisEnd.setHours(23, 59, 59, 999);

  // ── Previous week ─────────────────────────────────────────
  const startPrev = new Date(startThis);
  startPrev.setDate(startThis.getDate() - 7);
  const prevStart = startPrev.getTime();
  const prevEnd   = new Date(startPrev);
  prevEnd.setDate(startPrev.getDate() + 5);
  prevEnd.setHours(23, 59, 59, 999);

  // Helper to accumulate volume by exercise **name**
  const accumulate = (map, log, startTs, endTs) => {
    const ts = new Date(log.date).getTime();
    if (ts < startTs || ts > endTs || !hasVolumeSets(log)) return;
    const name = log.name.trim();           // ← normalize a bit
    const vol  = getWorkoutVolume(log.sets);

    if (!map[name]) map[name] = 0;
    map[name] += vol;
  };

  savedLogs.forEach(log => {
    accumulate(thisWeekByName, log, thisStart, thisEnd);
    accumulate(prevWeekByName,  log, prevStart, prevEnd);
  });

  // Build result list
  const result = Object.entries(thisWeekByName).map(([name, thisVol]) => {
    const prevVol = prevWeekByName[name] || 0;
    const delta   = thisVol - prevVol;

    return {
      name,
      volume: thisVol,
      delta,
      deltaAbs: Math.abs(delta),
    };
  });

  // Sort by this-week volume descending, take top 10
  return result
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 10);
}
