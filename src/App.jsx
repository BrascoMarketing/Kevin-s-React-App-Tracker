import { useState, useEffect } from "react";
import ExerciseFormPanel from "./components/ExerciseFormPanel";
import ExerciseLibraryColumns from "./components/ExerciseLibraryColumns";
import DayView from "./components/DayView";
import VolumeChart from "./components/VolumeChart";
import WorkoutTypeVolumeChart from "./components/WorkoutTypeVolumeChart";
import { loadExerciseLogs } from "./utils/storage";
import CalendarPanel from "./components/CalendarPanel";
import DailyProgressRing from './components/DailyProgressRing';
import { UserCircleIcon } from "@heroicons/react/24/solid";
import UserProfileModal from "./components/UserProfileModal";
import CategoryManager from "./components/CategoryManager";
import ConditioningSettings from "./components/ConditioningSettings";
import ConditioningHistory from "./components/ConditioningHistory";
import WorkoutFinish from "./components/WorkoutFinish";
import { loadConditioning, loadConditioningLogs } from "./utils/conditioning";
import AssessmentForm from "./components/AssessmentForm";
import FitnessAssessments from "./components/FitnessAssessments";
import TrainingSchedule from "./components/TrainingSchedule";
import { availableAssessments, loadAssessments } from "./utils/assessments";
import WeeklyScheduleBuilder from "./components/WeeklyScheduleBuilder";


function App() {
  const [conditioning, setConditioning] = useState(loadConditioning);
  const [conditioningLogs, setConditioningLogs] = useState(loadConditioningLogs);

  function saveConditioning(settings) {
    localStorage.setItem("conditioning", JSON.stringify(settings));
    setConditioning(settings);
  }

  const [assessments, setAssessments] = useState(loadAssessments);
  const [assessmentEditor, setAssessmentEditor] = useState(null);

  function saveAssessments(data) {
    localStorage.setItem("assessments", JSON.stringify(data));
    setAssessments(data);
  }

  function saveAssessmentEdit(item) {
    const key = assessmentEditor.kind === "exercise" ? "exercises" : "records";
    const items = assessments[key];
    const updated = items.some((existing) => existing.id === item.id)
      ? items.map((existing) => existing.id === item.id ? item : existing)
      : [...items, item];
    saveAssessments({ ...assessments, [key]: updated });
    setAssessmentEditor(null);
  }

  const [countdownDate, setCountdownDate] = useState(() => localStorage.getItem("countdownDate") || "");

  function saveCountdownDate(date) {
    localStorage.setItem("countdownDate", date);
    setCountdownDate(date);
  }

  const [weeklySchedule, setWeeklySchedule] = useState(() => {
  const saved = localStorage.getItem("weeklySchedule");
  return saved ? JSON.parse(saved) : {
    Sunday: "Rest",
    Monday: "Rest",
    Tuesday: "Rest",
    Wednesday: "Rest",
    Thursday: "Rest",
    Friday: "Rest",
    Saturday: "Rest",
  };
});

  
  const [exerciseLogs, setExerciseLogs] = useState(loadExerciseLogs());
  const [viewedDate, setViewedDate] = useState(new Date());
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [notification, setNotification] = useState("");
  const [exerciseCategories, setExerciseCategories] = useState([]);
  const viewedKey = viewedDate.toDateString();
  useEffect(() => {
    // Load exercise logs
    const logs = loadExerciseLogs();
    setExerciseLogs(logs);

  }, []);
  
  
  const [exercises, setExercises] = useState(() => {
  const saved = localStorage.getItem("exercises");
    return saved ? JSON.parse(saved) : {};
  });

  const [categoryOrder, setCategoryOrder] = useState(() => {
  const saved = localStorage.getItem("categoryOrder");
  if (saved) {
    const parsed = JSON.parse(saved);

    // Ensure "Unassigned" exists if not present
    if (!parsed.Unassigned) {
      parsed.Unassigned = [];
    }

    return parsed;
  }

  // Default structure with "Unassigned" included
  return {
    Unassigned: [],
    Rest: [],
    Push: [],
    Pull: [],
    Legs: [],
    Freestyle: [],
  };
}); 
  

  useEffect(() => {
    localStorage.setItem("exercises", JSON.stringify(exercises));
  }, [exercises]);

  useEffect(() => {
    if (exerciseCategories.length > 0) {
      localStorage.setItem("exerciseCategories", JSON.stringify(exerciseCategories));
    }
  }, [exerciseCategories]);

  useEffect(() => {
    localStorage.setItem("categoryOrder", JSON.stringify(categoryOrder));
  }, [categoryOrder]);

  useEffect(() => {
    console.log("Loaded categoryOrder:", categoryOrder);
  }, [categoryOrder]);

  useEffect(() => {
    console.log("Loaded exercises:", exercises);
  }, [exercises]);

  const viewedLogs = exerciseLogs.filter(log =>
    new Date(log.date).toDateString() === viewedKey
  );

  const totalLoggedSetsForViewedDay = viewedLogs.reduce((sum, log) => sum + log.sets.length, 0);

  const viewedDayName = viewedDate.toLocaleDateString("en-US", { weekday: "long" });
  const viewedCategory = weeklySchedule[viewedDayName];

  const todayExerciseObjects = (categoryOrder[viewedCategory] || [])
  .map((id) => exercises[id])
  .filter((ex) => ex); // Filter out any undefined (safety)
  const targetSets = todayExerciseObjects.reduce(
    (sum, ex) => sum + (ex.targetSets || 3),
    0
  );

  useEffect(() => {
  const saved = localStorage.getItem("exerciseCategories");
  if (saved) {
    setExerciseCategories(JSON.parse(saved));
  } else {
    const defaultCategories = [
      { id: crypto.randomUUID(), name: "Push" },
      { id: crypto.randomUUID(), name: "Pull" },
      { id: crypto.randomUUID(), name: "Legs" },
      { id: crypto.randomUUID(), name: "Freestyle" },
    ];
    setExerciseCategories(defaultCategories);
    localStorage.setItem("exerciseCategories", JSON.stringify(defaultCategories));
  }
}, []);

return (
    <>
      {notification && (
          <div className="fixed top-0 left-0 w-full bg-green-600 text-white text-center py-2 z-50 shadow-md">
            {notification}
          </div>
        )}    
    <div>      
      <div className="fixed inset-0 bg-gradient-to-br from-gray-900 via-zinc-800 to-black"></div>

      <div className="relative z-10 p-4 pt-12 sm:p-12 space-y-4">
        <div className="flex justify-end text-gray-200 mb-4">
          <button onClick={() => setIsProfileOpen(true)} className="absolute top-4 right-4">
            <UserCircleIcon className="h-6 w-6 text-white" />
          </button>          
        </div>

        {/*Profile Modal Trigger*/}
        {isProfileOpen && (
          <UserProfileModal
            onClose={() => setIsProfileOpen(false)}
            setNotification={setNotification}
            countdownDate={countdownDate}
            saveCountdownDate={saveCountdownDate}
            assessments={assessments}
            saveAssessments={saveAssessments}
          />
        )}

        {assessmentEditor && (
          <AssessmentForm editor={assessmentEditor} exercises={assessments.exercises}
            onSave={saveAssessmentEdit} onClose={() => setAssessmentEditor(null)} />
        )}

        {/* First Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          
          <div className="flex min-w-0 flex-col gap-4">
            {assessments.day === viewedDayName && availableAssessments(assessments.exercises).length > 0 && (
              <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/20 bg-white/10 p-3 text-white">
                <p className="text-sm">Fitness Assessment day</p>
                <button className="rounded bg-gray-700 px-3 py-2 text-sm hover:bg-gray-600"
                  onClick={() => setAssessmentEditor({ kind: "record" })}>Log Assessment</button>
              </section>
            )}
            <DayView exercises={exercises}
              exerciseCategories={exerciseCategories}
              categoryOrder={categoryOrder} // <- this must exist
              viewedDate={viewedDate}
              setViewedDate={setViewedDate}
              setExerciseLogs={setExerciseLogs}
              renderFinish={(ready) => (
                <WorkoutFinish date={viewedDate} weekday={viewedDayName} category={viewedCategory}
                  strengthLogs={viewedLogs.filter((log) => log.completed)} ready={ready}
                  settings={conditioning} onLogsChange={setConditioningLogs} />
              )} />
          </div>

          <div className="min-w-0">
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
    {/* Box 1 */}
    {viewedCategory !== 'Rest' && (
    <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 shadow-lg">
      <h2 className="text-white text-xl font-bold mb-4">Today's Progress</h2>
      <DailyProgressRing
        targetSets={targetSets}
        loggedSets={totalLoggedSetsForViewedDay}
        exerciseLogs={exerciseLogs}
        viewedDate={viewedDate}
      />
    </div>
    )}

    {/* Box 2 */}
    {viewedCategory !== 'Rest' && (
    <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 shadow-lg">
      <WorkoutTypeVolumeChart logs={exerciseLogs} viewedDate={viewedDate} exerciseCategories={exerciseCategories} />
    </div>
    )}

    {/* Box 3 - Updated to two columns wide (was 1) */}
    <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 shadow-lg lg:col-span-2">
      <h2 className="text-white text-xl font-bold">Total Volume</h2>
      <h3 className="text-gray-500 text-xs font-bold mb-4">(Reps x Weight)</h3>
      <VolumeChart logs={exerciseLogs} />
    </div>

    {/* Box 4 */}
    <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 shadow-lg lg:col-span-2">
      <h2 className="text-white text-xl font-bold mb-4">Workout Log</h2>          
      <CalendarPanel viewedDate={viewedDate} setViewedDate={setViewedDate} logs={exerciseLogs} countdownDate={countdownDate} />
    </div>
    <ConditioningHistory logs={conditioningLogs} />
    <FitnessAssessments data={assessments} onSave={saveAssessments} onEdit={setAssessmentEditor} />
    <TrainingSchedule viewedDayName={viewedDayName} />
  </div>
</div>

          
          
        </div>
        
        <ConditioningSettings settings={conditioning} onSave={saveConditioning} />

        {/* Second Row */}
        <div className="pt-4 space-y-4">
          <ExerciseLibraryColumns
            exercises={exercises}
            setExercises={setExercises}
            categoryOrder={categoryOrder}
            setCategoryOrder={setCategoryOrder}
            setNotification={setNotification}
            exerciseCategories={exerciseCategories}
          />

        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="">
            <CategoryManager
              setNotification={setNotification}
              setCategories={setExerciseCategories}
              categories={exerciseCategories}
              categoryOrder={categoryOrder}
              setCategoryOrder={setCategoryOrder}
            />
          </div>
          <div className="">
            <WeeklyScheduleBuilder
              exerciseCategories={exerciseCategories}
              setWeeklySchedule={setWeeklySchedule}
            />
          </div>
          <div className="">
              <ExerciseFormPanel
                exercises={exercises}
                setExercises={setExercises}
                categoryOrder={categoryOrder}
                setCategoryOrder={setCategoryOrder}
                exerciseCategories={exerciseCategories}
                setNotification={setNotification} 
              />
            </div>
        </div>


      </div>
    </div>
    </>
  );  
}

export default App;
