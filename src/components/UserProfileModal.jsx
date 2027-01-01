import { fullBackup, annualArchive, downloadJson, storageKiB } from "../utils/backup";
import { localDateString } from "../utils/assessments";
import { useEffect, useRef, useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { validConditioning, validConditioningLogs, weekdays } from "../utils/conditioning";
import { validAssessments } from "../utils/assessments";
import { parseCountdownDate } from "../utils/countdown";
import { validRunProgress } from "../utils/couchTo5k";
import { originalActivities, validWeeklyActivities } from "../data/trainingSchedule";
import { DEFAULT_TITLE, normalizeProfile, profileLimits } from "../utils/profile";
import ProfileBadge from "./ProfileBadge";
import "./UserProfileModal.css";

export default function UserProfileModal({
  profile, saveProfile, kickoff, saveKickoff, years, backup, markBackup, onClose,
  setNotification, countdownDate, saveCountdownDate, assessments, saveAssessments, saveRunProgress,
  saveSchedule, saveConditioning, setActivities,
}) {
  const dialog = useRef(null);
  useEffect(() => {
    const popup = dialog.current;
    popup.showModal();
    return () => popup.close();
  }, []);

  const [draft, setDraft] = useState(profile);
  const [inputWeight, setInputWeight] = useState(() => localStorage.getItem("userBodyWeight") || "");
  const [inputCountdownDate, setInputCountdownDate] = useState(countdownDate);
  const [start, setStart] = useState(kickoff);
  const [year, setYear] = useState(String(years[0]));
  const [message, setMessage] = useState("");
  const [importError, setImportError] = useState("");
  const snapshot = () => fullBackup(kickoff, countdownDate, assessments, profile);

  const handleSave = (event) => {
    event.preventDefault();
    saveProfile(normalizeProfile(draft));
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
      const current = snapshot();
      const hasProfile = Object.hasOwn(saved, "profile");
      const hasActivities = Object.hasOwn(saved, "weeklyActivities");
      if (!hasProfile) delete current.profile;
      if (!hasActivities) delete current.weeklyActivities;
      if (JSON.stringify(saved) !== JSON.stringify(current)) {
        setMessage("This file differs from the current full backup. No data was restored.");
        return;
      }
      if (!hasProfile || !hasActivities) {
        setMessage("Your training data matches. Download a new backup to include all profile and schedule settings.");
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
    e.target.value = "";
    setImportError("");

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const importedData = JSON.parse(event.target.result);
        if (importedData.kind === "annual-report") {
          setImportError("A single-year report cannot restore the tracker. Choose a full backup.");
          return;
        }
        // Validate before changing any saved data. Older backups leave the current profile intact.
        const restoredProfile = Object.hasOwn(importedData, "profile") ? normalizeProfile(importedData.profile) : null;
        if (Object.hasOwn(importedData, "kickoff") && (!parseCountdownDate(importedData.kickoff) || importedData.kickoff < "1900-01-08")) {
          throw new Error("Invalid kickoff date");
        }
        const hasSettings = Object.hasOwn(importedData, "conditioning");
        const hasActivities = Object.hasOwn(importedData, "weeklyActivities");
        if (hasActivities && !validWeeklyActivities(importedData.weeklyActivities)) throw new Error("Invalid weekly activities");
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
        if (importedData.weeklySchedule) saveSchedule(importedData.weeklySchedule);
        if (hasActivities) setActivities(importedData.weeklyActivities);
        else if (importedData.weeklySchedule) setActivities(originalActivities);
        if (importedData.exerciseCategories) localStorage.setItem("exerciseCategories", JSON.stringify(importedData.exerciseCategories));
        if (importedData.exerciseLogs) localStorage.setItem("exerciseLogs", JSON.stringify(importedData.exerciseLogs));
        if (importedData.userBodyWeight != null) localStorage.setItem("userBodyWeight", importedData.userBodyWeight);

        if (hasSettings) saveConditioning(importedData.conditioning);
        if (hasLogs) localStorage.setItem("conditioningLogs", JSON.stringify(importedData.conditioningLogs));

        if (hasAssessments) saveAssessments(importedData.assessments);
        if (hasRuns) saveRunProgress(importedData.couchTo5k);
        if (restoredProfile) saveProfile(restoredProfile);

        setNotification("Backup restored successfully! Please refresh to see changes.");
        setTimeout(() => setNotification(""), 3000);
        onClose();
      } catch (err) {
        console.error("Import failed", err);
        setImportError("Failed to import backup. Please check the file format.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <dialog ref={dialog} className="profile-modal" aria-label="Profile and backups" onCancel={onClose}>
      <button onClick={onClose} className="absolute top-2 right-2 p-2 text-gray-300 hover:text-white" aria-label="Close">
        <XMarkIcon className="h-6 w-6" />
      </button>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8">
          <form className="profile-form" onSubmit={handleSave}>
            <h2>Your Profile</h2>
            <div>
              <label htmlFor="profile-name">Display name</label>
              <div className="mt-1 flex items-center gap-3">
                <input id="profile-name" type="text" autoComplete="name" placeholder="Your name" maxLength={profileLimits.displayName}
                  value={draft.displayName} onChange={event => setDraft({ ...draft, displayName: event.target.value })} />
                <ProfileBadge name={draft.displayName} />
              </div>
            </div>
            <label>
              App title
              <input type="text" placeholder={DEFAULT_TITLE} maxLength={profileLimits.title}
                value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} />
            </label>
            <label>
              Subtitle
              <input type="text" placeholder="Optional" maxLength={profileLimits.subtitle}
                value={draft.subtitle} onChange={event => setDraft({ ...draft, subtitle: event.target.value })} />
            </label>
            <label>
              Body Weight (lbs)
              <input type="number" step="any" value={inputWeight} onChange={e => setInputWeight(e.target.value)} />
            </label>
            <label>
              Program start date
              <input type="date" value={start} min="1900-01-08" max="9999-12-31"
                onChange={e => setStart(e.target.value)} aria-describedby="baseline-hint" />
            </label>
            <p id="baseline-hint" className="text-sm text-gray-300">The previous seven days are your baseline week.</p>
            <label>
              Countdown Target Date
              <input type="date" value={inputCountdownDate} onChange={e => setInputCountdownDate(e.target.value)} />
            </label>
            {inputCountdownDate && (
              <button type="button" onClick={() => setInputCountdownDate("")} className="text-sm text-gray-300 underline">
                Clear countdown date
              </button>
            )}
            <div className="flex justify-end space-x-2 mt-2">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded bg-gray-700 hover:bg-gray-600">
                Cancel
              </button>
              <button
                type="submit"
                disabled={!parseCountdownDate(start) || start < "1900-01-08" || (inputCountdownDate !== "" && !parseCountdownDate(inputCountdownDate))}
                className="px-5 py-2 rounded bg-[var(--lime)] text-gray-900 font-bold disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </form>

          <div className="lg:col-span-1 space-y-4">
            <div>
              <h2>Backups</h2>
              <p className="text-sm text-gray-300 mt-4">Full backups include your saved profile, settings and workout history.</p>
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
              <label htmlFor="restore-backup" className="text-sm font-semibold mb-1">Restore from Backup</label>
              <input
                id="restore-backup"
                type="file"
                accept=".json"
                onChange={handleImport}
                className="w-full bg-gray-700 text-white border border-gray-600 rounded p-2 mt-2"
              />
              {importError && <p role="alert" className="text-sm text-red-300 mt-2">{importError}</p>}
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
    </dialog>
  );
}
