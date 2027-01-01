# Fitness Tracker

A simple, fully offline fitness tracker built with React and Tailwind CSS.  
Log exercises, track progress by day, and build your exercise library — all stored in your browser's LocalStorage.

## DEMO

[Demo](https://brascomarketing.github.io/Kevin-s-React-App-Tracker/)

## Features

- Manage your own Exercise Library (Add, Rename, Reorder, Delete)
- Categorize exercises by default loaded Push, Pull, and Legs categories
- OR Create your own custom categories and assign exercises to one or many categories
- Choose which day of the week the category will use (Everyday defaults to "Rest" day)
- Log sets with reps and weight for any day
- Designate exercises as 'body weight' and the "Weight" input will prepopulate
- Mark exercises as completed (with commit-style confirmation)
- Navigate forward or backward through days to review or add logs
- All data stored locally in your browser's LocalStorage (no account required)
- Dark Mode Only UI (because light mode is banned here)
- Easily Backup/Restore all of your data (exercises, workout history, categories, EVERYTHING!)

## Components

### Ambient Mode

Select the mountain icon in the header to watch the valley change with the time of day. The sun, moon phase and moonlight follow the device clock, even when the clock display is off. The clouds and stars are decorative. Reduced motion keeps the scene still and refreshes its lighting each minute.

The tracker runs [SunCalc](https://github.com/mourner/suncalc) locally using a reference point from the [IANA time zone database](https://data.iana.org/time-zones/tzdb/zone.tab). Select the map pin for more accurate local timing. The tracker requests a single browser location, rounds the coordinates to a tenth of a degree and keeps them in memory until you turn the pin off or exit Ambient Mode. If the lookup fails, the time zone still works.

### CalendarPanel

Displays status of past workouts with the ability to load that day's stats into the main view

### CategoryManager

Allows the creation of custom categories. Created categories can be renamed and or deleted. App preloads with 'Push', 'Pull', 'Legs', and 'Freestyle' if no categories exist in the user's LocalStorage

### CategorySwitch

Component used in the Edit Exercise component to enable/disable categories on a per/exercises basis through the use of toggle switches.

### DailyProgressRing

Calculates and displays a progress chart (Donut) based on the total number of exercises for the day (estimating 3 sets each unless overridden in the exercises settings)

### DayView

After you finish your scheduled exercises, use **Add bonus exercise** for each extra exercise. Each has its own sets and notes. Choose **Add sets** on a completed exercise to reopen it, then **Mark as Done** to save everything in the same history entry. **Remove** takes a bonus out of that day's workout only.

### ExerciseEditModal

Popup window that allows renaming an exercise, setting the category/categories it appears, turning on/off the Body Weight mechanism.

### ExerciseFormPanel

Add exercises in this component. Fields for name, category, target number of sets, and Use Bodyweight?

### ExerciseLibraryColumns

All stored categories will appear in this component along with the editable exercises assigned to each

### UserProfileModal

Open **Profile and backups** from the initials or person icon in the header. Edit your display name, app title and optional subtitle, then select **Save**. The initials come from the first and last words of your name. Clear the name to show a person icon or clear the title to use **Fitness Tracker**.

Existing installations keep their original header on upgrade. Renaming the tracker updates the dashboard, browser tab, reports and personal best labels while preserving your workout history. The same popup also manages body weight, the program start date and the countdown.

Each browser profile stores one tracker locally. Full backups include the saved profile. Restoring a backup made before these fields were added keeps your current name, title and subtitle.

### VolumeChart

Line chart displaying the accumulated Volume (reps x weight) over the course of a week, month, or all time. Also displays the total

### WeeklyScheduleBuilder

Select **Edit schedule** on the Weekly Training Schedule or go to **Settings → Weekly Schedule**. Choose a primary workout or Rest for each day. Combine Couch to 5K, HIIT, Core Circuit and Recovery / Mobility independently, including on rest days. The × selector sets the number of Core Circuit rounds. Changes save automatically.

Run reminders and the recovery spacing guide follow the selected run days. HIIT days are shared with Conditioning Settings and control when the circuit is offered. Select a Core Circuit link to view the exercise guide. Full backups include the schedule. Older schedules use the original run, core and mobility days and keep their saved HIIT days.

### WorkoutTypeVolumeChart

Displays a progress chart based on the current day's exercise type for a better gauge of progress that the Total Volume Chart doesn't provide.

## Built With

- [React](https://reactjs.org/)
- [Vite](https://vitejs.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [@hello-pangea/dnd](https://github.com/hello-pangea/dnd) (Drag and Drop library)
- [@heroicons.com/](https://heroicons.com/)

## Coming Soon

- History Log
- Streak Tracker
- Progressive Overload Notification
- AI Integration
- Scalable Data Management
- App store versions
