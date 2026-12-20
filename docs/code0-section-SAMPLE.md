> **SAMPLE ONLY: ILLUSTRATIVE, NOT REAL RESULTS.**
> Nobody ran these activities. This file only shows the *shape* of the README section
> (wording, level of detail). Do not copy it into `README.md` as if it happened.
> Replace every row with what you actually saw in Code0, then delete this banner.

## AI development experience: Code0

**How I used Code0:** Installed the CodeZero extension (frigga.code0), connected Claude Code as the model provider, indexed the repo from GitHub, and used **Normal** chat mode so every edit needed my approval. [EXAMPLE: replace with your real setup and any friction you hit.]

| # | Development activity | How Code0 helped | What I verified independently | Outcome |
|---|---|---|---|---|
| 1 | Understanding the codebase: trace "add expense" from the form to MongoDB | [EXAMPLE] Listed the files in the request path and summarised each step. | [EXAMPLE] Opened every file it named and compared with the code. Checked whether it included `App.jsx` (`handleSave`) and the `requireDb` middleware, or skipped them. | [EXAMPLE] Trace was correct / missed X / invented Y. |
| 2 | Testing: unit tests for `parseListQuery` and `parseMonthQuery` | [EXAMPLE] Test Writer produced `server/tests/queryValidators.test.js`. | [EXAMPLE] Ran `npm test --prefix server`. Changed `from > to` to `from < to` on purpose and checked that a test failed. | [EXAMPLE] N tests passed; mutation caught / not caught. |
| 3 | Feature: "Sort by" (newest, oldest, highest amount) in the API and `FilterBar.jsx` | [EXAMPLE] Planned mode: proposed a plan, then edited the controller, validator and component. | [EXAMPLE] Read the diff. Sent invalid `sort` values and checked for 400. Tried each option in the browser. | [EXAMPLE] Worked / needed corrections: ... |
| 4 | Debugging: `/summary` returns 400 "not a valid expense id" after moving the route below `/:id` | [EXAMPLE] Diagnosed the cause. | [EXAMPLE] Confirmed route order by reverting the change and re-running `npm test`. | [EXAMPLE] Found the route-order cause / did not. |

**Overall impressions:** [EXAMPLE: what worked, what was wrong or slow, free-tier limits, how plan approval felt, what you would use it for again.]
