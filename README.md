# DQMS – Digital Queue Management System for Health Camps (frontend)

**Run:** open the folder and start any static server, then visit http://localhost:8000
`python -m http.server 8000`  (or VS Code "Live Server"). No internet or installs needed.
Opening `index.html` directly also works in most browsers, but live updates between tabs are most reliable over `http://localhost`.

**Login (demo only, checked in the browser):** start at `login.html`.
`admin / admin123` · `reception / reception123` · `dr.meera / doctor123` (also dr.rohan, dr.anil, dr.sneha, dr.farhan, dr.priya).
Admin: Dashboard, Registration, Queue, Reports · Receptionist: first three · Doctor: Doctor Dashboard only · Public Display Board: no login.
Logic is in `js/auth.js`; real authentication and server-side checks come with the Java/MySQL backend.

**Demo flow:** Register patient → Doctor Dashboard (call / complete / skip) → watch `display.html` update live in a second tab.

| Layer (MVC) | File(s) | Later replaced by |
|---|---|---|
| Model (queue rules) | `js/queue.js`, `js/seed.js` | Java classes (Patient, Doctor, QueueManager) |
| Data/service layer | `js/service.js` (localStorage) | REST calls → Java + JDBC + MySQL |
| View + Controller | `*.html`, `js/<page>.js`, `css/` | stays |

Tests for the queue rules: `node tests/queue.test.js`
