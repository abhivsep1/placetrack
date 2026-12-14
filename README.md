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

- **Form lost user input on failed save:** `App.jsx` caught API errors without signalling failure, so `ApplicationForm` reset even when the save was rejected. Fixed by making `handleSubmit` return `true`/`false` and only resetting the form on success.
- **Stats endpoint captured by `/:id` route:** `/stats` declared after `/:id` was treated as an id and rejected with 400. Fixed by declaring `/stats` first; regression test added.

## Screenshots / Demo

Screenshots are in [`docs/screenshots/`](docs/screenshots/):
- Main dashboard with stats bar, form and application list
- Form-reset bug before the fix (error shown, input lost) and after the fix (input kept)
- Stats endpoint 400 error during debugging

## AI Development Experience – Code0

I used Code0 (CodeZero) in VS Code with the GitHub Copilot CLI as the agent backend, in "asks first" mode so every change was shown as a diff and approved by me before being applied. I used it mainly as a reviewer and debugging partner: describing bugs as observed vs expected behaviour, asking for root cause before any fix, and asking it to critique its own output (e.g. whether tests could pass for the wrong reason). Every suggestion was checked against the code and in the running app or test suite. Where I disagreed with a suggestion, I recorded the reasoning instead of applying it.

### Specific tasks where Code0 was used

**1. Codebase review – found a real UI bug**
- **Prompt:** Asked for an architecture summary, the end-to-end flow of the "Add application" form across files, where validation lives and why, and any risks, without changing code.
- **How Code0 helped:** Mapped the flow React form → Axios service → route → validator → controller → Mongoose model. It also flagged that `App.jsx` swallowed submission errors, so `ApplicationForm` reset even when the API rejected a save. It also noted missing auth, missing pagination, and that the future-date rule lives only in the HTTP validator.
- **What I verified:** Opened the files it named to confirm the flow. Reproduced the bug by stopping the API and submitting the form: the error appeared and the input was wiped.
- **Outcome:** Led to fix #2.

**2. Fixing the form-reset bug**
- **Prompt:** Gave the reproduction steps and asked for a fix where the form resets only after a confirmed save, with an explicit success/failure contract instead of relying on exceptions, and the diff shown before applying.
- **How Code0 helped:** `handleSubmit` now returns `true`/`false`; the form resets only when `saved` is true; edit mode is unchanged.
- **What I verified:** Reviewed the diff. With the API stopped, the form keeps the input; with the API running, the form clears and the new row appears.
- **Outcome:** Fixed in `client/src/App.jsx` and `client/src/components/ApplicationForm.jsx`.

**3. Debugging the stats endpoint**
- **Prompt:** Bug report with the observed 400 response vs the expected 200; asked for root cause and an explanation before any fix.
- **How Code0 helped:** Explained that Express matches routes in declaration order, so `/stats` was captured by `/:id` and failed ObjectId validation. Proposed moving `/stats` above `/:id`, and suggested a regression test.
- **What I verified:** Called the endpoint directly, confirmed the stats bar rendered again, and ran the test suite.
- **Outcome:** Fixed in `server/src/routes/applicationRoutes.js`.

**4. Writing regression and coverage tests**
- **Prompt:** Asked for integration tests covering GET by id, a regression for the stats route order, regex special characters in search, and invalid status on update, checking DB state directly rather than only the HTTP response. Then asked it to review whether any test could pass for the wrong reason.
- **How Code0 helped:** Added the tests in the existing Supertest style and reviewed them for false positives.
- **What I verified:** Ran `npm test`. ⚠ [If you did it: reintroduced the route-order bug, confirmed the regression test failed, then restored the fix.]
- **Outcome:** New tests in `server/tests/applications.test.js`; suite passing.

**5. AI code review of error handling**
- **Prompt:** Asked for a PR-style review of `errorHandler.js` and the controller, ranked by severity, with suggestions only.
- **How Code0 helped:** Flagged that non-500 errors return `err.message` to the client, the 404 echoes the full URL including query strings, CastError exposes schema field names, and try/catch is duplicated across handlers.
- **What I verified / decided:** Checked each finding against the code. I agree the message passthrough and URL echo are information-leak risks and logged them as follow-ups. I chose not to add an async wrapper now: all handlers already forward errors correctly, so it improves maintainability rather than fixing a bug.
- **Outcome:** Findings recorded under Known Limitations.

## Known Limitations / Future Work

- No authentication: all applications are shared by anyone using the same database. Next step: JWT auth with per-user data.
- No pagination on the list endpoint.
- Future-date rule for `appliedDate` is enforced in the HTTP validator but not in the Mongoose schema.
- Error handler returns `err.message` for non-500 errors and echoes the request URL on 404; should return generic messages for untrusted errors (found in AI review).
- Dates are stored in UTC; the "next 7 days" window can be off by a few hours across timezones.
- No frontend automated tests yet.