import { fullBackup, annualArchive, downloadJson, storageKiB } from "../utils/backup";
import { localDateString } from "../utils/assessments";
import { useState } from "react";
import { XCircleIcon } from '@heroicons/react/24/outline';
import { validConditioning, validConditioningLogs, weekdays } from "../utils/conditioning";
import { validAssessments } from "../utils/assessments";
import { parseCountdownDate } from "../utils/countdown";
import { validRunProgress } from "../utils/couchTo5k";

export default function UserProfileModal({ kickoff, saveKickoff, years, backup, markBackup, onClose, setNotification, countdownDate, saveCountdownDate, assessments, saveAssessments, saveRunProgress }) {
   const [inputWeight, setInputWeight] = useState(() => {
    return localStorage.getItem("userBodyWeight") || "";
  });  
  const [inputCountdownDate, setInputCountdownDate] = useState(countdownDate);

  const [start, setStart] = useState(kickoff);
  const [year, setYear] = useState(String(years[0]));
  const [message, setMessage] = useState("");
  const snapshot = () => fullBackup(kickoff, countdownDate, assessments);

  const handleSave = () => {
    saveKickoff(start);
    localStorage.setItem("userBodyWeight", inputWeight);
    saveCountdownDate(inputCountdownDate);
    setNotification("Profile updated successfully!");
    setTimeout(() => setNotification(""), 3000);
    onClose();
  };

  function handleExport() {
    downloadJson(snapshot(), "workout-tracker-backup");
    markBackup("requested", localDateString());
    setMessage("Download requested. Check the saved file below to verify it.");
  }

  async function verify(event) {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = "";
    try {
      const saved = JSON.parse(await file.text());
      if (!Object.hasOwn(saved, "couchTo5k")) saved.couchTo5k = [];
      if (JSON.stringify(saved) !== JSON.stringify(snapshot())) {
        setMessage("This file differs from the current full backup. No data was restored.");
        return;
      }
      markBackup("verified", localDateString());
      setMessage("File verified against current saved data. No data was restored.");
    } catch {
      setMessage("Could not verify that file.");
    }
  }

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const importedData = JSON.parse(event.target.result);
        if (importedData.kind === "annual-report") {
          setMessage("A single-year report cannot restore the tracker. Choose a full backup.");
          return;
        }
        if (Object.hasOwn(importedData, "kickoff") && (!parseCountdownDate(importedData.kickoff) || importedData.kickoff < "1900-01-08")) {
          throw new Error("Invalid kickoff date");
        }
        const hasSettings = Object.hasOwn(importedData, "conditioning");
        const hasRuns = Object.hasOwn(importedData, "couchTo5k");
        if (hasRuns && !validRunProgress(importedData.couchTo5k)) throw new Error("Invalid Couch to 5K progress");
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
        if (importedData.kickoff) saveKickoff(importedData.kickoff);
        if (importedData.exercises) localStorage.setItem("exercises", JSON.stringify(importedData.exercises));
        if (importedData.categoryOrder) localStorage.setItem("categoryOrder", JSON.stringify(importedData.categoryOrder));
        if (importedData.weeklySchedule) localStorage.setItem("weeklySchedule", JSON.stringify(importedData.weeklySchedule));
        if (importedData.exerciseCategories) localStorage.setItem("exerciseCategories", JSON.stringify(importedData.exerciseCategories));
        if (importedData.exerciseLogs) localStorage.setItem("exerciseLogs", JSON.stringify(importedData.exerciseLogs));
        if (importedData.userBodyWeight) localStorage.setItem("userBodyWeight", importedData.userBodyWeight);

        if (hasSettings) localStorage.setItem("conditioning", JSON.stringify(importedData.conditioning));
        if (hasLogs) localStorage.setItem("conditioningLogs", JSON.stringify(importedData.conditioningLogs));

        if (hasAssessments) saveAssessments(importedData.assessments);
        if (hasRuns) saveRunProgress(importedData.couchTo5k);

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
            <label className="block font-semibold">Operation Second Chapter kickoff
              <input type="date" value={start} min="1900-01-08" max="9999-12-31"
                onChange={e => setStart(e.target.value)} className="block w-full mt-1 bg-gray-700 border border-gray-600 rounded p-2" />
            </label>
            <p className="text-sm text-gray-300">The seven days before kickoff are baseline week.</p>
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
                disabled={!parseCountdownDate(start) || start < "1900-01-08" || (inputCountdownDate !== "" && !parseCountdownDate(inputCountdownDate))}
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
              <div className="mt-3 space-y-2 text-sm">
                <p>Local storage estimate: {storageKiB().toLocaleString()} KiB for this origin</p>
                <p>Last full download requested: {backup.requested || "Unknown"}</p>
                <p>Last file verified: {backup.verified || "None"}</p>
                <label className="block">Verify full backup without restoring
                  <input type="file" accept=".json" onChange={verify} className="block w-full py-2" />
                </label>
                <p role="status" className="text-green-400">{message}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <select aria-label="Report year" value={year} onChange={e => setYear(e.target.value)} className="bg-gray-700 p-2 rounded">
                    {years.map(y => <option key={y}>{y}</option>)}
                  </select>
                  <button className="bg-gray-700 p-2 rounded" onClick={() =>
                    downloadJson(annualArchive(snapshot(), year), "training-report-" + year)}>Export year JSON</button>
                </div>
                <p>Annual reports are for analysis only. Use a full backup for restores.</p>
              </div>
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
