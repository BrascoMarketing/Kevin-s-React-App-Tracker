import { useState } from "react";
import { XCircleIcon } from '@heroicons/react/24/outline';
import { loadConditioning, loadConditioningLogs, validConditioning, validConditioningLogs, weekdays } from "../utils/conditioning";
import { validAssessments } from "../utils/assessments";
import { parseCountdownDate } from "../utils/countdown";

export default function UserProfileModal({ onClose, setNotification, countdownDate, saveCountdownDate, assessments, saveAssessments }) {
   const [inputWeight, setInputWeight] = useState(() => {
    return localStorage.getItem("userBodyWeight") || "";
  });  
  const [inputCountdownDate, setInputCountdownDate] = useState(countdownDate);

  const handleSave = () => {
    localStorage.setItem("userBodyWeight", inputWeight);
    saveCountdownDate(inputCountdownDate);
    setNotification("Profile updated successfully!");
    setTimeout(() => setNotification(""), 3000);
    onClose();
  };

  const handleExport = () => {
  const data = {
    exercises: JSON.parse(localStorage.getItem("exercises") || "{}"),
    categoryOrder: JSON.parse(localStorage.getItem("categoryOrder") || "{}"),
    weeklySchedule: JSON.parse(localStorage.getItem("weeklySchedule") || "{}"),
    exerciseCategories: JSON.parse(localStorage.getItem("exerciseCategories") || "[]"),
    exerciseLogs: JSON.parse(localStorage.getItem("exerciseLogs") || "[]"),
    userBodyWeight: localStorage.getItem("userBodyWeight") || "",
    countdownDate,
    conditioning: loadConditioning(),
    conditioningLogs: loadConditioningLogs(),
    assessments,
  };

  // Get current date in YYYYMMDD format
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0'); // Months are 0-based, so add 1
  const day = String(today.getDate()).padStart(2, '0');
  const dateString = `${year}${month}${day}`;

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `workout-tracker-backup-${dateString}.json`; // Updated filename
  link.click();

  URL.revokeObjectURL(url);
};

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const importedData = JSON.parse(event.target.result);
        const hasSettings = Object.hasOwn(importedData, "conditioning");
        const hasAssessments = Object.hasOwn(importedData, "assessments");
        if (hasAssessments && !validAssessments(importedData.assessments)) throw new Error("Invalid assessment data");
        const hasLogs = Object.hasOwn(importedData, "conditioningLogs");
        if (hasSettings && !validConditioning(importedData.conditioning)) throw new Error("Invalid conditioning settings");
        if (hasLogs && !validConditioningLogs(importedData.conditioningLogs)) throw new Error("Invalid conditioning history");
        if (Object.hasOwn(importedData, "countdownDate")) {
          const date = importedData.countdownDate;
          if (date !== "" && !parseCountdownDate(date)) throw new Error("Invalid countdown date");
          saveCountdownDate(date);
        }
        if (importedData.exercises) localStorage.setItem("exercises", JSON.stringify(importedData.exercises));
        if (importedData.categoryOrder) localStorage.setItem("categoryOrder", JSON.stringify(importedData.categoryOrder));
        if (importedData.weeklySchedule) localStorage.setItem("weeklySchedule", JSON.stringify(importedData.weeklySchedule));
        if (importedData.exerciseCategories) localStorage.setItem("exerciseCategories", JSON.stringify(importedData.exerciseCategories));
        if (importedData.exerciseLogs) localStorage.setItem("exerciseLogs", JSON.stringify(importedData.exerciseLogs));
        if (importedData.userBodyWeight) localStorage.setItem("userBodyWeight", importedData.userBodyWeight);

        if (hasSettings) localStorage.setItem("conditioning", JSON.stringify(importedData.conditioning));
        if (hasLogs) localStorage.setItem("conditioningLogs", JSON.stringify(importedData.conditioningLogs));

        if (hasAssessments) saveAssessments(importedData.assessments);

        setNotification("Backup restored successfully! Please refresh to see changes.");
        setTimeout(() => setNotification(""), 3000);
        onClose();
      } catch (err) {
        console.error("Import failed", err);
        setNotification("Failed to import backup. Please check the file format.");
        setTimeout(() => setNotification(""), 3000);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="modal-backdrop fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50">
      <div className="relative max-h-[90vh] overflow-y-auto bg-zinc-900 text-white p-6 rounded-lg space-y-4 w-full max-w-3xl">

        <button 
          onClick={onClose} 
          className="absolute transition duration-300 ease-in-out top-2 right-2 text-white-400 hover:text-blue-500"
          aria-label="Close"
        >
          <XCircleIcon className="h-6 w-6" />
        </button>

        
        <div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8">

          <div className="lg:col-span-1 space-y-4">
            <h2 className="text-xl font-bold mb-2">Your Profile</h2>
            <label className="block mb-1 font-semibold">Body Weight (lbs)</label>
            <input
              type="number"
              value={inputWeight}
              onChange={(e) => setInputWeight(e.target.value)}
              className="w-full bg-gray-700 text-white border border-gray-600 rounded p-2"
            />
            <label className="block font-semibold">
              Countdown Target Date
              <input
                type="date"
                value={inputCountdownDate}
                onChange={(e) => setInputCountdownDate(e.target.value)}
                className="block w-full mt-1 bg-gray-700 text-white border border-gray-600 rounded p-2 [color-scheme:dark]"
              />
            </label>
            {inputCountdownDate && (
              <button type="button" onClick={() => setInputCountdownDate("")} className="text-sm text-gray-300 underline">
                Clear countdown date
              </button>
            )}
            <div className="flex justify-end space-x-2 mt-2">
              <button onClick={onClose} className="px-3 py-1 rounded bg-gray-600 hover:bg-gray-500">
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={inputCountdownDate !== "" && !parseCountdownDate(inputCountdownDate)}
                className="px-3 py-1 rounded bg-green-600 hover:bg-green-500 disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </div>


          <div className="lg:col-span-1 space-y-4">
            <div>
              <h2 className="text-xl font-bold mb-2">Data</h2>
              <h3 className="text-sm font-semibold mb-1 mt-4">Backup Your Data</h3>
              <button onClick={handleExport} className="w-full bg-blue-600 hover:bg-blue-500 text-white p-2 mt-2 rounded">
                Download Backup
              </button>
            </div>

            <div>
              <h3 className="text-sm font-semibold mb-1">Restore from Backup</h3>
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="w-full bg-gray-700 text-white border border-gray-600 rounded p-2 mt-2"
              />
            </div>
          </div>

          <section className="space-y-3 border-t border-white/20 pt-4 sm:col-span-2">
            <h2 className="text-xl font-bold">Fitness Assessment Settings</h2>
            <label className="block font-semibold">
              Weekly assessment day
              <select value={assessments.day} onChange={(event) => saveAssessments({ ...assessments, day: event.target.value })}
                className="mt-1 block w-full rounded border border-gray-600 bg-gray-700 p-2 text-white sm:max-w-xs">
                <option value="">Off</option>
                {weekdays.map((day) => <option key={day}>{day}</option>)}
              </select>
            </label>
            <fieldset className="space-y-2">
              <legend className="mb-2 font-semibold">Enabled assessments</legend>
              {assessments.exercises.filter((exercise) => !exercise.archived).map((exercise) => (
                <label key={exercise.id} className="flex items-start gap-2 text-sm">
                  <input className="mt-1" type="checkbox" checked={exercise.enabled} onChange={(event) => {
                    const enabled = event.target.checked;
                    saveAssessments({
                      ...assessments,
                      exercises: assessments.exercises.map((item) => item.id === exercise.id ? { ...item, enabled } : item),
                    });
                  }} />
                  <span className="min-w-0 break-words">{exercise.name}</span>
                </label>
              ))}
            </fieldset>
          </section>

        </div>


          
        </div>

        

      </div>
    </div>
  );
}
