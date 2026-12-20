# SpendWise – Personal Expense Tracker

SpendWise is a small full-stack MERN app for recording day-to-day spending and seeing where the money goes each month.

**The problem:** most people can't say what they spent last month or on what. Bank statements mix everything together, and spreadsheets are tedious to keep up. SpendWise makes logging an expense a five-second task and turns the entries into a monthly breakdown by category.

![SpendWise desktop view](docs/screenshots/desktop.png)

---

## Features

| Area | What you can do |
|---|---|
| **Record** | Add an expense with title, amount, category, date and an optional note |
| **Edit / delete** | Edit any expense in place, or delete it after a confirmation prompt |
| **Find** | Search by title, filter by category and date range, and page through results (10 per page). Shows the count and total for the current filter. |
| **Monthly summary** | Pick a month to see total spend, the number of expenses, and a per-category breakdown with bars (MongoDB aggregation) |
| **Validation** | The same rules run in the browser (instant feedback) and in the API (authoritative): required fields, amount > 0 with at most 2 decimals, a fixed category list, a real date not in the future, and length limits |
| **Error handling** | Field-level messages, friendly API errors, a "server unreachable" state with a Retry button, and a 503 when the database is down |
| **Responsive** | Two-column layout on desktop, single column on mobile |

### User workflows

1. **Log an expense:** fill in the form, then **Add expense**. The list and the monthly summary refresh, and a confirmation toast appears.
2. **Fix a mistake:** **Edit** on a row loads it into the form (the row is highlighted). Then **Save changes**, or **Cancel**.
3. **Review spending:** choose a month in *Monthly summary* to see the category breakdown.
4. **Find something:** type in *Search*, or narrow by category and dates. **Clear** resets all filters.

---

## Technologies

| Layer | Technology |
|---|---|
| Database | **MongoDB** with **Mongoose 9** (schema, indexes, aggregation pipeline) |
| API | **Node.js** (≥ 20) + **Express 5** (native async error handling), CORS, dotenv |
| Frontend | **React 19** + **Vite 8**, plain CSS (no UI framework) |
| Testing | Node's built-in test runner + **Supertest** (API, against a real MongoDB); **Vitest** + **React Testing Library** (UI) |
| Tooling | npm scripts, `concurrently` to run the API and UI together |

---

## Architecture

```
expense-tracker/
├── shared/
│   └── expenseRules.js        # Validation rules used by BOTH server and client
├── server/                    # Express REST API
│   ├── src/
│   │   ├── app.js             # Builds the Express app (no listen, so tests can use it)
│   │   ├── server.js          # Connects to MongoDB, starts HTTP, graceful shutdown
│   │   ├── config/            # env.js (settings), db.js (Mongoose connection)
│   │   ├── models/            # Expense.js (schema, indexes, JSON shape)
│   │   ├── routes/            # expenseRoutes.js (URL → controller)
│   │   ├── controllers/       # expenseController.js (request handling)
│   │   ├── validators/        # queryValidators.js (list filters, month)
│   │   ├── middleware/        # errorHandler, requireDb, validateObjectId
│   │   └── utils/             # ApiError, date helpers
│   ├── scripts/seed.js        # Sample data
│   └── tests/                 # Rule unit tests + API integration tests
├── client/                    # React SPA
│   └── src/
│       ├── api/expensesApi.js # The only place that calls fetch()
│       ├── hooks/useApi.js    # Data loading with abort/debounce
│       ├── components/        # ExpenseForm, ExpenseList, FilterBar, MonthlySummary, …
│       └── utils/format.js    # Currency/date formatting
└── docs/screenshots/
```

**Request flow:**

```
React component → expensesApi (fetch) → Vite proxy /api → Express route
  → requireDb → validateObjectId → controller → shared validation → Mongoose → MongoDB
  ← { data } on success, or { error: { message, details } } via the central errorHandler
```

**Design decisions**

- **One set of validation rules.** `shared/expenseRules.js` is plain JavaScript imported by the API and the React form, so the browser and the server can't disagree. The server still re-validates every request, and the Mongoose schema is a final guard.
- **Whitelisted input.** The validator builds a new object containing only known fields, so a client can't set `_id`, `createdAt` and similar. Query parameters must be plain strings, so `?category=a&category=b` is rejected instead of reaching MongoDB as an array.
- **Dates are calendar days.** Dates are stored as UTC midnight and returned as `YYYY-MM-DD`, so an expense never moves to a different day because of timezones. The "not in the future" check uses the latest date anywhere on Earth (UTC+14), so no user is told that their today is in the future.
- **Consistent API responses.** Success returns `{ data, … }`. Every error goes through one `errorHandler` and returns `{ error: { message, details? } }` with a proper status (400, 404, 413, 503, 500). 500 errors never leak internals.
- **Thin controllers, testable app.** `createApp()` builds the app without listening, so Supertest drives the real middleware stack.
- **No stale UI.** Requests are aborted when filters change, and search is debounced by 300 ms, so a slow response can't overwrite a newer one.

### REST API

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description | Success |
|---|---|---|---|
| GET | `/health` | API and database status | 200 |
| GET | `/expenses?q=&category=&from=&to=&page=&limit=` | List expenses, newest first, filtered and paginated. Includes `pagination` and `totalAmount`. | 200 |
| GET | `/expenses/summary?month=YYYY-MM` | Monthly total and per-category totals (defaults to the current month) | 200 |
| GET | `/expenses/:id` | One expense | 200 |
| POST | `/expenses` | Create an expense | 201 + `Location` |
| PUT | `/expenses/:id` | Replace an expense's editable fields | 200 |
| DELETE | `/expenses/:id` | Delete an expense | 204 |

Example validation error:

```json
POST /api/expenses  { "title": "", "amount": -3, "category": "X", "date": "2999-01-01" }
→ 400
{
  "error": {
    "message": "Validation failed",
    "details": {
      "title": "Title is required",
      "amount": "Amount must be greater than 0",
      "category": "Category must be one of: Food, Transport, Housing, Utilities, Health, Entertainment, Shopping, Education, Other",
      "date": "Date cannot be in the future"
    }
  }
}
```

---

## Setup and installation

**Prerequisites**

- Node.js 20 or newer (developed on Node 26)
- MongoDB 6+ running locally, or a MongoDB Atlas connection string

**Steps**

```bash
# 1. Get the code
git clone <your-repo-url>
cd expense-tracker

# 2. Install dependencies for root, server and client
npm run install:all

# 3. Configure the API
cp server/.env.example server/.env        # Windows: copy server\.env.example server\.env
#    Edit server/.env if MongoDB isn't at mongodb://127.0.0.1:27017

# 4. (Optional) load 25 sample expenses. This REPLACES all expenses in the database.
npm run seed
```

Optional client settings live in `client/.env` (see `client/.env.example`): `VITE_CURRENCY` (default `INR`) and `VITE_API_URL`.

## Running the application

```bash
npm run dev
```

This starts both processes:

- API: http://localhost:5000 (`/api/health` should report `"database": "connected"`)
- Web app: **http://localhost:5173** (open this one)

To run them separately: `npm run dev --prefix server` and `npm run dev --prefix client`.
For a production build of the UI: `npm run build` (output in `client/dist`).

## Testing

```bash
npm test          # runs server tests, then client tests
```

| Suite | Count | What it covers |
|---|---|---|
| `server/tests/expenseRules.test.js` | 19 | Each validation rule, including edge cases: 0.07 float precision, leap years, Feb 30, timezone cut-off, unknown fields dropped |
| `server/tests/expenses.api.test.js` | 22 | Every endpoint against a **real MongoDB test database**. Checks HTTP responses and what is actually stored: create/read/update/delete, failed updates leave data untouched, pagination, filters, regex-safe search, monthly aggregation, 400/404/413/503, malformed JSON |
| `client/src/api/expensesApi.test.js` | 5 | Query building, JSON bodies, 204 handling, error mapping, unreachable server |
| `client/src/components/ExpenseForm.test.jsx` | 5 | Client validation, submit and reset, API field errors shown, edit mode and cancel |

The API tests use `MONGODB_URI_TEST` (default `mongodb://127.0.0.1:27017/spendwise_test`). That database is wiped before each test and dropped at the end.

**Bugs found and fixed during testing**

- In the filter bar, the "From" and "To" date inputs overlapped on desktop. Fixed by moving search to its own row and using `minmax(0, 1fr)` grid columns.
- On narrow screens, the expense table forced the page wider than the viewport. Fixed with a shrinkable grid column (`minmax(0, 1fr)`), so the table scrolls inside its card instead.

---

## Screenshots

| Desktop | Mobile |
|---|---|
| ![Desktop](docs/screenshots/desktop.png) | ![Mobile](docs/screenshots/mobile.png) |

<!-- TODO (author): add a short GIF or video of adding, editing and deleting an expense, and of a validation error. -->

---

## AI development experience: Code0

<!--
  TODO (author): Fill this section in yourself after using the Code0 extension
  (marketplace: frigga.code0) on this codebase. Describe only what you actually
  did. Reviewers may ask you about any of it. Delete these comments when done.
-->

**How I used Code0:** _TODO: one or two sentences on how you set it up (model provider, chat mode) and where it fit into your workflow._

| # | Development activity | How Code0 helped | What I verified independently | Outcome |
|---|---|---|---|---|
| 1 | _TODO_ | _TODO_ | _TODO_ | _TODO_ |
| 2 | _TODO_ | _TODO_ | _TODO_ | _TODO_ |
| 3 | _TODO_ | _TODO_ | _TODO_ | _TODO_ |
| 4 | _(optional)_ | | | |
| 5 | _(optional)_ | | | |

**Overall impressions:** _TODO: what worked well, what didn't, and what you would use it for again._

---

## Known limitations

- **No authentication.** It's a single-user app, and anyone who can reach the API can read and change all expenses. User accounts (for example, JWT and a `userId` on each expense) would be the next step.
- **Single currency.** Amounts carry no currency. The display currency is set once with `VITE_CURRENCY`.
- **Floating-point money.** Amounts are stored as JS numbers, rounded to 2 decimals on input and in totals. That's fine at this scale. A finance-grade app would store integer minor units (paise or cents) or `Decimal128`.
- **Offset pagination.** `skip`/`limit` is simple but slows down on very large collections. Cursor (date + id) pagination would scale better.
- **Title search uses a regex** (escaped, case-insensitive). It isn't a full-text index, so it can't use an index for substring matches.
- **Delete uses the browser's `confirm()` dialog** rather than a custom modal, and there is no undo.
- **No end-to-end browser tests.** The UI is covered by component tests and the API by integration tests. Full click-through testing (for example, Playwright) is not included.
- **The "future date" rule allows up to the current date in UTC+14**, so for a few hours a day, users in western timezones can enter tomorrow's date.
