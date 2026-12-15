# SmartMess – Smart Mess Access & Crowd Management System (Demo)

A frontend-only demonstration prototype for a college cafeteria (mess).
Students, staff and administrators manage mess entry, queues, seating and
crowd levels from one React app. **There is no backend, database, API or real
login. All hardware (QR scanner, RFID reader, cameras, seat sensors) is
simulated**, and every simulated control is marked with a yellow
`SIMULATED` tag or a dashed yellow border.

Built with **React 18 + Vite 6, plain JavaScript and plain CSS**. Charts and the
floor plan are hand-made with HTML/CSS/SVG (no chart or UI libraries).

---

## 1. How to run

Requirements: **Node.js 18 or newer** (includes npm).

```bash
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173).

After `npm install`, the app needs no internet connection.

Other commands:

```bash
npm run build     # production build into dist/
npm run preview   # serve the production build locally
```

Data is saved in the browser's **localStorage**, so the demo state survives
a page refresh. To start over: **Admin → Configuration → Reset** (click twice
to confirm).

### Publish on GitHub Pages

The project already contains `.github/workflows/deploy.yml`, which builds the
app and publishes it on every push to `main`.

1. Create a repository on GitHub and push this folder to its `main` branch.
2. On GitHub open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab and wait for "Deploy to GitHub Pages" to finish.
   The site appears at `https://<your-username>.github.io/<repo-name>/`.

GitHub Pages is free for public repositories. A private repository needs a
paid GitHub plan for Pages. `vite.config.js` uses `base: './'`, so the app
works under any repository name.

---

## 2. Demo walkthrough (about 10 minutes)

The app opens on a demo login screen with three roles. The sample data is a
busy lunch: 14 students inside, 6 queue tickets, some occupied seats, and a
simulated crowd. Aarav Sharma (the default demo student) starts **outside**.

### Part A – Student (Aarav Sharma)

1. **Login → Enter as Student.** Show the **Dashboard**: occupancy, entrance
   status, queue waiting time, free seats, current meal period, "My status"
   and the four live zones.
2. **Entry Pass.** Show the digital pass (QR pattern, RFID number, meal plan).
   - Click **Simulate failed scan**: entry is denied (red message, logged).
   - Click **Scan QR at entry gate**: entry verified, status turns green and
     occupancy goes up by 1.
   - Click **Tap RFID card at entry** again: **duplicate entry is blocked**.
3. **Food Queue.** Click **Register for queue**: a queue number (e.g. #37),
   your position and estimated waiting time appear. Status = "Registered".
4. **Choose Seat.** Click a **red** seat: the system refuses (already taken).
   Click a **green** seat, then **Confirm seat**: the seat turns yellow
   ("your seat") on the floor plan.
5. Click **Start dining timer**. On **Dining Timer** show the running clock,
   **Request 5 more min** (max 2 times), but don't finish yet.
6. Optional: use the **Demo student** box in the top bar to switch to another
   student, and show that Aarav's seat is now red and cannot be taken.
6a. **Feedback.** Give 2 stars without a comment: the Send button stays
   locked and asks for a few words. Add a comment ("Queue was slow"), pick
   **Waiting time** and zone **Z02 Queue & Waiting**, and send. It appears
   under **My feedback** with status **New**.

### Part B – Staff

7. **Switch role → Enter as Staff.** **Overview** shows stats, live alerts
   (e.g. a student over their dining time) and zone occupancy.
8. **Queue & Counters.** Find Aarav's ticket: **Verify** → **Call to counter**
   → **Food collected**. Show **Serve next**, **Verify all**, and setting a
   counter to *restocking/closed* (the estimated wait changes).
9. **Gate & Verification.** Use the **Scan simulator**: pick a student,
   choose QR or RFID, and try **Successful entry scan**, **Failed scan**,
   **Manual verification**, **Exit scan**. Pick *Isha Das* or another student
   marked "(plan expired)" to show an automatic denial. The **Students inside**
   table has an **Exit** button for each student.
   Use **Congestion surge +20** to show entrance congestion turning
   High/Critical, then **Verify & admit 5**.
10. **Seating.** Click any seat and **Mark unavailable**, **Mark occupied**
    or **Release**. The "Over dining time" list shows overstaying students.
11. **Crowd Monitor.** Click **Rush hour**: every zone and the floor plan
    fill up and alerts appear. Use the **+5 / −5** buttons per zone, the
    5-step flow buttons, then **Calm period**. Tick **Auto-simulate** to show
    the crowd moving live.
12. **Alerts & Corrections.** Click **Simulate failure** on the **QR code
    scanner**: an alert appears and QR scans now fail (try one on the Gate
    page; RFID and manual still work). Restore it. Fail the **entrance
    camera**: the entrance count freezes with a "last known value" note.
    Post an **Announcement**; it shows on every student dashboard. Try a
    **manual count correction**.
12a. **Student Feedback.** Aarav's feedback is at the top, marked New, and a
    "Low-rated feedback waiting" alert is shown. Type a reply and click
    **Resolve**. Show the average rating, rating chart, and the breakdown by
    category and by zone. Use the **New / Acknowledged / Resolved** filters.

### Part C – Student again, then Admin

13. Switch back to Aarav: the queue ticket shows **Food collected**. On
    **Dining Timer** click **Finish & release seat**; the seat turns green.
    On **Feedback**, the staff reply now shows under his feedback.
14. **Enter as Admin.** **Operations Overview**: registered students,
    occupancy, seat donut, queue statistics, zone chart, entries-per-hour
    chart, live occupancy trend, alerts and activity log.
15. **Live Floor Plan**: the **Zone hierarchy** table lists Z01–Z04 with
    capacity, live count, percentage and status; the floor plan is made of
    the same four zones. Then **Students & Log** (search students, full log)
    and **Feedback** (the same board staff use).
16. **Configuration**: change each zone's capacity under **Zone capacities**
    (e.g. Z03 to 8, Z04 to 60 seats), then **Save**; the floor plan, zone
    table and percentages update at once.
    Set the **meal period** manually. Finally **Reset to sample lunch crowd**.

---

## 3. Features vs. requirements

| Requirement | Where |
|---|---|
| Role selection / demo login | `pages/Login.jsx` |
| Student dashboard (occupancy, entrance, queue wait, seats, meal period, quick access) | `pages/student/StudentHome.jsx` |
| Entry & exit (QR/RFID, success/failure, duplicate prevention, in/out counts) | `pages/student/EntryPass.jsx`, `pages/staff/StaffGate.jsx` |
| Queue (register, number, position, wait, staff verify / serve / complete / cancel) | `pages/student/StudentQueue.jsx`, `pages/staff/StaffQueue.jsx` |
| Seating (numbered 2D layout, colours, no double booking, staff manual updates) | `components/FloorPlan.jsx`, `pages/*/…Seating.jsx` |
| Dining session (timer, extra time, finish releases seat) | `pages/student/StudentDining.jsx` |
| Zone hierarchy Z01–Z04, each with configurable capacity, live occupancy, %, status | `state/selectors.js` (`ZONES`, `getZones`), `components/ui.jsx` (`ZoneTable`, `ZoneCard`), `components/FloorPlan.jsx`, `pages/admin/AdminConfig.jsx` |
| Crowd monitoring (overall + 4 zones, capacity, %, Low/Moderate/High/Critical) | `components/ui.jsx` (`ZoneCard`), `pages/staff/StaffCrowd.jsx` |
| Feedback system (star rating, category, zone, comment, anonymous; staff reply / acknowledge / resolve; summary charts) | `pages/student/StudentFeedback.jsx`, `components/Feedback.jsx`, `state/reducer.js` (`FEEDBACK_*`) |
| Entrance congestion (in, out, waiting, queue length, level, wait, sim buttons) | `components/monitors.jsx` (`EntrancePanel`) |
| Staff dashboard (verification, queue, counters, seats, zones, alerts, corrections) | `pages/staff/*` |
| Admin dashboard (totals, charts, configurable seats & capacities, reset) | `pages/admin/*` |
| Sensor failures, rush hour, auto-simulation | `components/monitors.jsx`, `state/reducer.js` |
| localStorage persistence | `state/store.jsx` |

### Crowd level rules

| Occupancy of capacity | Level |
|---|---|
| below 40% | Low (green) |
| 40–69% | Moderate (yellow) |
| 70–89% | High (orange) |
| 90% and above | Critical (red) |

### Zone hierarchy

The four zones together form the complete mess floor plan. Each zone has
its own capacity (Admin → Configuration), live occupancy, occupancy
percentage and crowd status.

| Zone | Name | Primary purpose | Default capacity |
|---|---|---|---|
| Z01 | Entrance & Exit | Student access and verification | 30 |
| Z02 | Queue & Waiting | Queue registration and management | 40 |
| Z03 | Food Distribution | Food collection and serving | 20 |
| Z04 | Dining & Seating | Seat allocation and dining | 48 (= seats) |

### Feedback rules

- Rating 1 to 5 stars is required; 1 or 2 stars also needs a short comment.
- Each feedback has a category and an optional zone (Z01–Z04 or general).
- Anonymous feedback hides the student's name from staff.
- One feedback per student per minute (stops double-sending).
- Status goes New → Acknowledged → Resolved; staff replies are shown to the student.
- New feedback with 1 or 2 stars raises a staff alert.

### How the numbers are calculated

- **Overall occupancy** = verified students inside + simulated people in the
  queue and food areas + simulated guests on seats.
- **Zones:** Z01 Entrance & Exit = people waiting for verification; Z02 Queue
  & Waiting = registered or verified tickets + simulated queue; Z03 Food
  Distribution = tickets at a counter + simulated; Z04 Dining & Seating =
  occupied seats (Z04 capacity = number of seats).
- **Zone %** = live occupancy ÷ that zone's capacity.
- **Queue wait** = (people ahead × minutes per student) ÷ open counters.
- **Gate wait** = waiting × seconds per verification ÷ working lanes (QR and
  RFID each count as a lane; with both down, manual checks are 3× slower).

---

## 4. Project structure

```
src/
  main.jsx              entry point
  App.jsx               role-based layout and page switching (no router)
  styles.css            all styling (colour palette in :root)
  data/demoData.js      demo students, counters, default settings, sample state
  state/
    store.jsx           useReducer + localStorage + timers (snapshot, auto-sim)
    reducer.js          ALL business rules: entry, exit, queue, seats, dining, simulation
    selectors.js        derived numbers: zones, occupancy, wait times, alerts
  components/
    ui.jsx              Panel, StatCard, badges, capacity bars, zone cards, toast
    charts.jsx          bar chart, line chart, donut, timer ring, QR pattern (SVG)
    FloorPlan.jsx       interactive floor plan made of zones Z01–Z04, numbered seats
    Feedback.jsx        feedback board, summary charts and star display
    Picker.jsx          drop-down list drawn by the app (works in previews and phones)
    monitors.jsx        entrance panel, alerts, activity log, sensors, crowd simulation
    Layout.jsx          sidebar and top bar
  pages/
    Login.jsx
    student/            Dashboard, Entry Pass, Food Queue, Choose Seat, Dining Timer, Crowd Status, Feedback
    staff/              Overview, Gate, Queue & Counters, Seating, Crowd Monitor, Alerts & Corrections (+ Student Feedback)
    admin/              Overview, Live Floor Plan, Students & Log, Configuration (+ Feedback)
```

### Design notes (useful for viva questions)

- **Single source of truth.** All data lives in one state object managed by
  `useReducer`. Screens never keep their own copies of numbers; they call
  selectors, so every dashboard always agrees.
- **Rules in one place.** Every button calls `act('ACTION', {...})`. The
  reducer checks the rules (meal plan active, not already inside, seat still
  free, ticket verified before serving…) and returns a message shown as a
  toast. This is where a real backend API would plug in later.
- **Predictable simulation.** The store passes the current time and random
  numbers into each action, so the reducer itself is a pure function.
- **Persistence.** The state is saved to `localStorage` after every change
  and loaded on start. Timers use saved timestamps, so a dining session keeps
  counting after a refresh.
- **No real hardware.** The QR code is a drawn pattern, not a scannable code.
  In a real system, the scan buttons would be replaced by scanner/reader
  events and the simulated crowd by camera or sensor counts.
