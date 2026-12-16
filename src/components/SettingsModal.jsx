import { useState } from "react";
import {
  BoltIcon, CalendarDaysIcon, PlusCircleIcon, RectangleStackIcon, TagIcon, XMarkIcon,
} from "@heroicons/react/24/outline";
import CategoryManager from "./CategoryManager";
import ConditioningSettings from "./ConditioningSettings";
import ExerciseFormPanel from "./ExerciseFormPanel";
import ExerciseLibraryColumns from "./ExerciseLibraryColumns";
import WeeklyScheduleBuilder from "./WeeklyScheduleBuilder";
import "./SettingsModal.css";

const sections = [
  { name: "Weekly Schedule", icon: CalendarDaysIcon },
  { name: "Conditioning Settings", icon: BoltIcon },
  { name: "Exercise Library", icon: RectangleStackIcon },
  { name: "Add New Exercise", icon: PlusCircleIcon },
  { name: "Manage Categories", icon: TagIcon },
];

export default function SettingsModal({
  dialog, conditioning, saveConditioning, exercises, setExercises, categoryOrder, setCategoryOrder,
  exerciseCategories, setExerciseCategories, weeklySchedule, setWeeklySchedule,
}) {
  const [active, setActive] = useState(sections[0].name);
  const [notification, setNotification] = useState("");

  function saveSchedule(schedule) {
    localStorage.setItem("weeklySchedule", JSON.stringify(schedule));
    setWeeklySchedule(schedule);
  }

  return (
    <dialog ref={dialog} className="settings-modal" aria-labelledby="settings-title"
      onClick={event => {
        if (event.target === event.currentTarget) dialog.current.close();
      }}>
      <div className="settings-frame">
        <header>
          <h2 id="settings-title">Settings</h2>
          <button aria-label="Close settings" onClick={() => dialog.current.close()}>
            <XMarkIcon width="24" />
          </button>
        </header>
        <nav aria-label="Settings sections">
          {sections.map(section => (
            <button key={section.name} aria-pressed={active === section.name} onClick={() => setActive(section.name)}>
              <section.icon width="21" />{section.name}
            </button>
          ))}
        </nav>
        <select className="settings-picker" aria-label="Settings section" value={active}
          onChange={event => setActive(event.target.value)}>
          {sections.map(({ name }) => <option key={name}>{name}</option>)}
        </select>
        <div className="settings-content">
          {notification && <p role="status" className="settings-notice">{notification}</p>}
          <div hidden={active !== "Weekly Schedule"}>
            <WeeklyScheduleBuilder exerciseCategories={exerciseCategories} schedule={weeklySchedule} onChange={saveSchedule} />
          </div>
          <div hidden={active !== "Conditioning Settings"}>
            <ConditioningSettings settings={conditioning} onSave={saveConditioning} />
          </div>
          <div hidden={active !== "Exercise Library"}>
            <h2 className="mb-4">Exercise Library</h2>
            <ExerciseLibraryColumns exercises={exercises} setExercises={setExercises}
              categoryOrder={categoryOrder} setCategoryOrder={setCategoryOrder}
              exerciseCategories={exerciseCategories} setNotification={setNotification} />
          </div>
          <div hidden={active !== "Add New Exercise"}>
            <ExerciseFormPanel setExercises={setExercises} setCategoryOrder={setCategoryOrder}
              exerciseCategories={exerciseCategories} setNotification={setNotification} />
          </div>
          <div hidden={active !== "Manage Categories"}>
            <CategoryManager categories={exerciseCategories} setCategories={setExerciseCategories}
              setCategoryOrder={setCategoryOrder} setExercises={setExercises} setNotification={setNotification}
              schedule={weeklySchedule} onScheduleChange={saveSchedule} />
          </div>
        </div>
      </div>
    </dialog>
  );
}
