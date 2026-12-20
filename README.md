# BSIT-3-C Attendance Information Management System

A simple attendance system for a class, built with plain HTML, CSS and JavaScript. It needs no installation, no server and no internet connection (apart from the Google Fonts, which fall back to system fonts if offline).

All records are saved in your own browser (localStorage). Nothing is sent anywhere.

## Getting started

1. Unzip the folder and keep these files together:
   - `index.html`
   - `style.css`
   - `script.js`
2. Open `index.html` in a browser (Chrome, Edge, Firefox, Safari).
3. On the first visit, create a teacher account (username and password, at least 6 characters).
4. On later visits, log in with the same account.

The first time you open it with an empty class, 30 sample students and 12 days of sample attendance are added so you can try everything. Remove them any time (see **Sample data** below).

## Features

### Dashboard
- Greeting, today's date and key numbers: students, days recorded, overall attendance, perfect attendance and at-risk students.
- Today's progress, a donut chart of overall Present / Late / Absent / Excused, and a trend chart of the last 12 days.
- "Needs attention" list of at-risk students. Click a name to open their card, or click a trend bar to open that day.

### Attendance
- Pick a date with the date field, ‹ ›, or "Today". Add an optional subject or topic.
- Mark each student **P** (Present), **L** (Late), **A** (Absent) or **E** (Excused). Tap the same letter again to unmark.
- Search by name or student number. Click a status chip (or use the filter menu) to show only that status.
- Add a remark to a student with the ✎ button (for example "sick" or "left early").
- Quick actions: **All present**, **Unmarked → Absent**, **Clear day**. Each can be undone for a few seconds with the **Undo** button.
- A progress bar shows how many students are marked.

**Keyboard shortcuts** (select a student row first):

| Key | Action |
| --- | --- |
| P / L / A / E | Mark the student and move to the next one |
| Backspace / Delete | Unmark the student |
| ↑ / ↓ | Move between students |

### Students
- Add one student (name and optional student number) or paste many names, one per line.
- Search, edit (✎) or remove (✕) students. Removing a student also removes their marks.
- Duplicate names are skipped.

### Reports
- Per-student totals of P, L, A, E, the attendance rate and an OK / At risk status.
- Filter by date range and subject. Sort by name, lowest rate or most absences.
- Click a student's name for their full history, a rate ring and a strip of their last 30 sessions.
- **Download CSV (full grid)**: one row per student, one column per day.
- **Download summary**: one row per student with totals and rate.
- **Print**: a clean print layout of the report.
- Saved days list: open a day to edit it, or delete it.

### Settings
- Class name, at-risk rules, "count Late as attended" option and theme (match device, light or dark).
- Download a backup file, or restore from one.
- Change your password.
- Load or remove the sample data.
- Danger zone: delete all students and attendance.

## How the numbers work

- **Rate** = (Present + Late) ÷ days not excused. If "Count Late as attended" is turned off in Settings, only Present counts.
- **Excused** days are left out of the rate.
- **At risk** = the number of absences reaches your limit (default 3) or the rate falls below your minimum (default 75%). Both can be changed in Settings.

## Sample data

- 30 random students with student numbers and 12 weekdays of attendance, with a few frequently absent students so the at-risk list has examples.
- Remove it from the dashboard banner or from Settings. Your own students and records are never touched.
- Once removed, it does not come back on its own. Load it again from Settings if you want it.

## Backup and moving to another device

Records live only in the browser you used, so a different browser or device starts empty. Also, clearing your browser's site data erases the records.

- Go to **Settings → Download backup** regularly.
- On another browser or device, open the system, create an account, then use **Settings → Restore from file**.

## Privacy and security notes

- Data is stored in your browser only. Anyone with access to your computer and browser profile could read it.
- The login is a convenience lock for this browser. The password is stored as a salted hash, but it is not a replacement for a real server-side account system.
- "Forgot password?" on the login screen erases the account **and** all attendance records in that browser. Download a backup first if you can.

## Troubleshooting

- **The page looks unstyled or does nothing**: make sure `index.html`, `style.css` and `script.js` are in the same folder.
- **"Could not save in this browser"**: the browser is blocking storage (for example private mode). Use a normal window.
- **My records disappeared**: you may be on a different browser or device, or site data was cleared. Restore from a backup.
- **Downloads do not start**: allow downloads for the page in your browser settings.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure |
| `style.css` | Styling, themes and print layout |
| `script.js` | All the logic: login, attendance, reports, backup, sample data |
