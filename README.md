# PlaceTrack – Placement Application Tracker (MERN)

PlaceTrack is a full-stack MERN application that helps students keep track of campus and off-campus placement applications. During placement season a student applies to dozens of companies, each with its own online assessment (OA), interview rounds and deadlines, and these usually end up scattered across emails, WhatsApp groups and spreadsheets. PlaceTrack keeps them in one place, shows where each application stands in the pipeline, and flags OAs/interviews coming up in the next 7 days.

## Features

- **Add applications** with company, role, status, applied date, next OA/interview/deadline date, package (LPA) and notes
- **Status pipeline**: move an application through `Applied → OA → Interview → Offer / Rejected` straight from the list
- **Edit and delete** applications (delete asks for confirmation)
- **Search** by company or role (debounced, case-insensitive)
- **Filter** by status
- **Dashboard stats**: total count, count per status, and the number of active applications with a date in the next 7 days (Offer/Rejected excluded)
- **Upcoming dates** due within 7 days are highlighted in the list
- **Validation on both sides**: instant client-side form errors, plus server-side validation that returns field-level error messages
- **Error handling**: consistent JSON error responses (400 / 404 / 500), malformed JSON handling, invalid ID handling, and UI messages when the API is unreachable

## Technologies Used

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite, Axios, plain CSS |
| Backend | Node.js, Express 4, express-validator, Morgan, CORS |
| Database | MongoDB with Mongoose 8 |
| Testing | Jest, Supertest, mongodb-memory-server |
| AI tool | Code0 VS Code extension |

## Architecture

```
React (Vite, :5173)  ──/api──►  Express API (:5000)  ──Mongoose──►  MongoDB
   components                     routes → validators → controllers → model
   api service layer              central error handler
```

```
placetrack/
├── client/                      # React frontend
│   ├── src/
│   │   ├── api/applications.js  # Axios service layer + error normaliser
│   │   ├── components/
│   │   │   ├── StatsBar.jsx
│   │   │   ├── Filters.jsx
│   │   │   ├── ApplicationForm.jsx   # add/edit form + client validation
│   │   │   └── ApplicationList.jsx   # table, inline status change
│   │   ├── App.jsx              # state, data loading, handlers
│   │   └── index.css
│   └── vite.config.js           # dev proxy /api → :5000
└── server/                      # Express backend
    ├── src/
    │   ├── config/db.js         # MongoDB connection
    │   ├── models/Application.js
    │   ├── validators/applicationValidators.js
    │   ├── middleware/validate.js, errorHandler.js
    │   ├── controllers/applicationController.js
    │   ├── routes/applicationRoutes.js
    │   ├── app.js               # express app (imported by tests)
    │   └── server.js            # connects DB + starts server
    └── tests/
        ├── validation.test.js   # validation/error tests (no DB)
        └── applications.test.js # CRUD integration tests (in-memory MongoDB)
```

**Request flow:** route → express-validator rules → `validate` middleware (returns 400 with field errors) → controller → Mongoose model (schema validation as a second layer) → JSON response. Any thrown error goes to the central `errorHandler`.

### API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/applications?status=&search=` | List with optional filter/search |
| GET | `/api/applications/stats` | Counts per status + upcoming in 7 days |
| GET | `/api/applications/:id` | Get one |
| POST | `/api/applications` | Create |
| PUT | `/api/applications/:id` | Update (partial allowed) |
| DELETE | `/api/applications/:id` | Delete |

Example error response:
```json
{ "success": false, "message": "Validation failed",
  "errors": [{ "field": "company", "message": "Company must be 2-100 characters" }] }
```

## Setup & Installation

**Prerequisites:** Node.js 18+, plus either a local MongoDB or a free MongoDB Atlas cluster.

```bash
git clone <your-repo-url>
cd placetrack

# Backend
cd server
npm install
cp .env.example .env      # then set MONGO_URI (local or Atlas connection string)

# Frontend
cd ../client
npm install
```

## Running the Application

Open two terminals:

```bash
# Terminal 1 – API on http://localhost:5000
cd server
npm run dev

# Terminal 2 – React app on http://localhost:5173
cd client
npm run dev
```

Then open http://localhost:5173.

### Running the tests

```bash
cd server
npm test
```

`applications.test.js` uses `mongodb-memory-server`, which downloads a MongoDB binary the first time it runs (this needs internet once). It never touches your real database.

## Testing Summary

| Area | What is tested |
|---|---|
| Create | default status, DB write verified, unknown fields ignored |
| Read | list, status filter, search, regex special characters in search |
| Update | status change, untouched fields preserved, invalid update rejected and DB unchanged |
| Delete | removal verified in DB |
| Errors | 404 for unknown id/route, 400 for invalid id, invalid status, future date, negative package, malformed JSON |
| Stats | per-status counts, 7-day upcoming window, Rejected excluded |

Manual testing of the UI workflows (add, edit, inline status change, delete, search, filter, API-down message) is described in the next section.

### Bugs found & fixed

<!-- Fill in with the real bugs you hit. Examples of the kind of thing to note: -->
- `GET /api/applications/stats` was matched by the `/:id` route and returned "Invalid application id". Fixed by declaring `/stats` before `/:id`.
- Searching for `c++` crashed the regex (`Invalid regular expression`). Fixed by escaping user input before building the `RegExp`.
- <!-- add yours -->

## Screenshots / Demo

<!-- Add screenshots to docs/screenshots and keep these links, or link a Loom video -->
| Dashboard | Validation errors |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Validation](docs/screenshots/validation.png) |

Demo video: <!-- Loom / Drive link -->

## AI Development Experience – Code0

<!-- WRITE THIS YOURSELF after actually using Code0. Keep it honest. A few sentences:
     how you used it, where it was useful, where you had to correct it, and how you verified its output. -->

### Specific tasks where Code0 was used

<!-- Use 3–5 REAL tasks. For each one, cover:
     Task / What I asked Code0 / How it helped / What I verified independently / Outcome -->

**1. <Task name>**
- **Prompt / request:**
- **How Code0 helped:**
- **What I verified myself:**
- **Outcome:**

**2. <Task name>**
- **Prompt / request:**
- **How Code0 helped:**
- **What I verified myself:**
- **Outcome:**

**3. <Task name>**
- **Prompt / request:**
- **How Code0 helped:**
- **What I verified myself:**
- **Outcome:**

## Known Limitations / Future Work

- No user authentication: all applications are shared by anyone using the same database. Next step would be JWT auth with per-user data.
- No pagination: fine for a single student's few dozen applications, but the list endpoint would need `limit`/`skip` for large data.
- Dates are stored in UTC and the "next 7 days" window is calculated on the server, so there can be an edge case of a few hours across timezones.
- No frontend automated tests yet (React Testing Library would be the next addition).
- No reminders or notifications for upcoming dates.
