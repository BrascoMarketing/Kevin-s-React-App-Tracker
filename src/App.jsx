import AmbientMode from "./components/AmbientMode";
import { useState, useEffect, useMemo, useRef } from "react";
import SettingsModal from "./components/SettingsModal";
import DayView from "./components/DayView";
import VolumeChart from "./components/VolumeChart";
import WorkoutTypeVolumeChart from "./components/WorkoutTypeVolumeChart";
import { loadExerciseLogs } from "./utils/storage";
import { loadProfile, PROFILE_KEY } from "./utils/profile";
import CalendarPanel from "./components/CalendarPanel";
import DailyProgressRing from './components/DailyProgressRing';
import TrainingHeader from "./components/TrainingHeader";
import UserProfileModal from "./components/UserProfileModal";
import { useReporting } from "./utils/useReporting";
import TrainingReport, { PeriodPicker } from "./components/TrainingReport";
import { kickoffDefault, shift } from "./utils/reports";
import { sessionHighlights } from "./utils/sessionHighlights";
import { parseCountdownDate } from "./utils/countdown";
import WorkoutFinish from "./components/WorkoutFinish";
import { loadConditioning, loadConditioningLogs } from "./utils/conditioning";
import AssessmentForm from "./components/AssessmentForm";
import FitnessAssessments from "./components/FitnessAssessments";
import TrainingSchedule from "./components/TrainingSchedule";
import { loadWeeklyActivities, trainingWeek } from "./data/trainingSchedule";
import CouchTo5k from "./components/CouchTo5k";
import { loadRunProgress } from "./utils/couchTo5k";
import { availableAssessments, loadAssessments, localDateString } from "./utils/assessments";


function App() {
  const ambient = useRef(null);
  const settingsDialog = useRef(null);
  const [settingsSection, setSettingsSection] = useState("Weekly Schedule");
  function editSchedule() {
    setSettingsSection("Weekly Schedule");
    settingsDialog.current.showModal();
  }
  const [profile, setProfile] = useState(loadProfile);
  useEffect(() => {
    document.title = [profile.title, profile.subtitle].filter(Boolean).join(" | ");
    // Remember the initial choice before a new user's activity looks like legacy data.
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  }, [profile]);

  const [today, setToday] = useState(() => localDateString());
  useEffect(() => {
    let timer;
    function refresh() {
      clearTimeout(timer);
      const now = new Date();
      setToday(localDateString(now));
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(refresh, midnight - now + 100);
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const [kickoff, setKickoff] = useState(() => {
    const saved = localStorage.getItem("kickoff");
    return parseCountdownDate(saved) && saved >= "1900-01-08" ? saved : kickoffDefault;
  });
  function saveKickoff(day) {
    localStorage.setItem("kickoff", day);
    setKickoff(day);
  }
  const [backup, setBackup] = useState(() => ({
    requested: localStorage.getItem("backup-requested"), verified: localStorage.getItem("backup-verified"),
  }));
  function markBackup(kind, day) {
    localStorage.setItem("backup-" + kind, day);
    setBackup(prev => ({ ...prev, [kind]: day }));
  }
  const lastBackup = [backup.requested, backup.verified].filter(Boolean).sort().at(-1);
  const due = !parseCountdownDate(lastBackup) || shift(lastBackup, 7) <= today;

  const [conditioning, setConditioning] = useState(loadConditioning);
  const [conditioningLogs, setConditioningLogs] = useState(loadConditioningLogs);

  function saveConditioning(settings) {
    localStorage.setItem("conditioning", JSON.stringify(settings));
    setConditioning(settings);
  }

  const [runProgress, setRunProgress] = useState(loadRunProgress);

  function saveRunProgress(progress) {
    localStorage.setItem("couchTo5k", JSON.stringify(progress));
    setRunProgress(progress);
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

  const [weeklySchedule, setWeeklySchedule] = useState(() => JSON.parse(localStorage.getItem("weeklySchedule")) || {});
  const [activities, setActivities] = useState(loadWeeklyActivities);
  const week = trainingWeek(weeklySchedule, activities, conditioning.days);

  useEffect(() => {
    localStorage.setItem("weeklyActivities", JSON.stringify(activities));
  }, [activities]);

  function saveSchedule(schedule) {
    localStorage.setItem("weeklySchedule", JSON.stringify(schedule));
    setWeeklySchedule(schedule);
  }

  
  const [exerciseLogs, setExerciseLogs] = useState(loadExerciseLogs());
  const report = useReporting(today, kickoff, exerciseLogs, conditioningLogs, assessments, profile.title);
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

  const viewedLogs = useMemo(() => exerciseLogs.filter(log =>
    new Date(log.date).toDateString() === viewedKey
  ), [exerciseLogs, viewedKey]);

  const totalLoggedSetsForViewedDay = viewedLogs.reduce((sum, log) => sum + log.sets.length, 0);

  const viewedPlan = week[viewedDate.getDay()];
  const { day: viewedDayName, primary: viewedCategory } = viewedPlan;
  const highlights = useMemo(() => sessionHighlights(
    viewedDate, viewedCategory, viewedLogs.filter(log => log.completed), exerciseLogs, kickoff
  ), [viewedDate, viewedCategory, viewedLogs, exerciseLogs, kickoff]);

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
    <AmbientMode dialog={ambient} />
    <div className="dashboard">
        <TrainingHeader profile={profile} date={viewedDate} today={today} onSelectDate={setViewedDate} week={week} logs={exerciseLogs}
          openSettings={() => settingsDialog.current.showModal()}
          openAmbient={() => ambient.current.showModal()}
          countdownDate={countdownDate} openProfile={() => setIsProfileOpen(true)} />

        {isProfileOpen && (
          <UserProfileModal kickoff={kickoff} saveKickoff={saveKickoff} years={report.years} backup={backup} markBackup={markBackup}
            profile={profile} saveProfile={setProfile}
            onClose={() => setIsProfileOpen(false)}
            setNotification={setNotification}
            countdownDate={countdownDate}
            saveCountdownDate={saveCountdownDate}
            assessments={assessments}
            saveAssessments={saveAssessments}
            saveRunProgress={saveRunProgress}
            saveSchedule={saveSchedule} saveConditioning={saveConditioning} setActivities={setActivities}
          />
        )}

        {assessmentEditor && (
          <AssessmentForm editor={assessmentEditor} exercises={assessments.exercises}
            onSave={saveAssessmentEdit} onClose={() => setAssessmentEditor(null)} />
        )}

        {/* First Row */}
        <div className="session-grid">
          
          <div className="flex min-w-0 flex-col gap-4">
            <CouchTo5k key={`${viewedKey}-${viewedPlan.run}`} date={viewedDate} weekday={viewedDayName} scheduled={viewedPlan.run}
              progress={runProgress} onSave={saveRunProgress} />
            {assessments.day === viewedDayName && availableAssessments(assessments.exercises).length > 0 && (
              <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/20 bg-white/10 p-3 text-white">
                <p className="text-sm">Fitness Assessment day</p>
                <button className="rounded bg-gray-700 px-3 py-2 text-sm hover:bg-gray-600"
                  onClick={() => setAssessmentEditor({ kind: "record" })}>Log Assessment</button>
              </section>
            )}
            <DayView exercises={exercises} plan={viewedPlan} records={highlights.records} programTitle={profile.title}
              exerciseCategories={exerciseCategories}
              categoryOrder={categoryOrder} // <- this must exist
              viewedDate={viewedDate}
              isPast={localDateString(viewedDate) < today}
              setViewedDate={setViewedDate}
              setExerciseLogs={setExerciseLogs}
              renderFinish={(ready) => (
                <WorkoutFinish programTitle={profile.title} highlights={highlights} date={viewedDate} weekday={viewedDayName} category={viewedCategory}
                  strengthLogs={viewedLogs.filter((log) => log.completed)} ready={ready}
                  settings={conditioning} onLogsChange={setConditioningLogs} />
              )} />
          </div>

          <aside className="metrics">
            {viewedCategory !== "Rest" && (
              <section className="panel">
                  <h2>Session progress</h2>
                  <DailyProgressRing targetSets={targetSets} loggedSets={totalLoggedSetsForViewedDay}
                    viewedLogs={viewedLogs} />
              </section>
            )}
            <section className="panel">
              <PeriodPicker report={report} />
              {viewedCategory !== "Rest" && report.valid && (
                  <WorkoutTypeVolumeChart logs={report.logs} workoutType={viewedCategory} exerciseCategories={exerciseCategories} />
              )}
            </section>
          </aside>
        </div>
        <button className="backup-link" onClick={() => setIsProfileOpen(true)}>
          {due ? "Weekly backup due / Open backup settings" : "Manage backups"}
          {backup.verified && " / Last verified " + backup.verified}
        </button>
        <div className="analytics">
            <section className="panel">
              <h2>Total Volume / {report.label}</h2>
              <VolumeChart logs={report.logs} />
            </section>
            <section className="panel">
              <h2>Workout Log</h2>
              <CalendarPanel viewedDate={viewedDate} setViewedDate={setViewedDate} logs={exerciseLogs} countdownDate={countdownDate} />
            </section>
        </div>

        <FitnessAssessments programTitle={profile.title} data={assessments} onSave={saveAssessments} onEdit={setAssessmentEditor} />
        <TrainingSchedule profile={profile} week={week} viewedDayName={viewedDayName} onEdit={editSchedule} />
        <TrainingReport report={report} history={exerciseLogs} conditioning={conditioningLogs} assessments={assessments} />

        <SettingsModal
          dialog={settingsDialog}
          active={settingsSection} setActive={setSettingsSection}
          conditioning={conditioning}
          saveConditioning={saveConditioning}
          exercises={exercises}
          setExercises={setExercises}
          categoryOrder={categoryOrder}
          setCategoryOrder={setCategoryOrder}
          exerciseCategories={exerciseCategories}
          setExerciseCategories={setExerciseCategories}
          weeklySchedule={weeklySchedule}
          saveSchedule={saveSchedule}
          week={week} setActivities={setActivities}
        />
    </div>
    </>
  );  
}

export default App;
