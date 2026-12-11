# Campus Helpdesk Architecture

This document describes the implementation currently in this repository. Proposed challenge-completion work is listed separately in [Recommended minimal challenge-completion changes](#12-recommended-minimal-challenge-completion-changes).

## 1. Purpose and scope

**Current (VERIFIED):** Campus Helpdesk is a local browser demo for students to submit campus requests and for desk staff to review, assign, and reply to them. It uses sample messages and browser storage; no backend service is present in the repository.

**Challenge scope (PLANNED):** [PS.md](../PS.md) asks for AI-assisted category, priority, and next-action suggestions, staff review/correction, saved routing with an actionable handoff, and manual routing when suggestions are unavailable.

## 2. Current architecture and style

**VERIFIED:** The app remains a small, browser-rendered application using vanilla HTML, CSS, and JavaScript ES modules. Vite now provides local development and production builds; no application framework or client-side router was added. `index.html` is the page shell; `desk.js` initializes the app and coordinates events; `view.js` builds DOM views; `store.js` still loads sample data and persists browser-local changes. A Supabase project is reported by the project owner, but no current application module imports the client foundation or makes an authentication/database request.

## 3. Repository structure and responsibilities

| Path | Responsibility |
| --- | --- |
| `index.html` | Sign-in, workspace, filters, ticket container, and intake dialog markup. |
| `desk.css` | Visual styling and responsive layout. |
| `desk.js` | Initialization, session selection, filtering, event handlers, and coordination of views and store actions. |
| `view.js` | Request list/ticket rendering, assistant draft UI, manual triage form, and reply composer. |
| `store.js` | Demo accounts and labels; sample loading; request, review, and update storage. |
| `ai.js` | Current triage suggestion function and category-to-team mapping. |
| `rules.js` | Keyword-based category and priority rules used by the current suggestion function. |
| `data/messages.json` | Static sample-message fixture; currently 40 entries. |
| `package.json`, `package-lock.json` | Vite scripts and pinned npm dependency versions, including `@supabase/supabase-js`. |
| `supabase-client.js` | Exports one client initialized from Vite environment variables; currently not imported by the app. |
| `.env.example` | Placeholder names for local Supabase URL and publishable/anon key configuration; contains no project credentials. |
| `README.md` | Local run instructions and demo workflow. |
| `START-HERE.md` | Starter instructions and links to the challenge materials. |
| `PS.md` | Challenge brief and expected demonstration. |
| `DEVLOG.md` | Staff notes about current behavior and observed triage errors. |
| `IDEAS.md` | Backlog notes; these are not evidence of implemented behavior. |
| `.gitignore` | Ignores Python cache, local environment files except `.env.example`, `node_modules/`, and Vite `dist/`. |
| `docs/architecture.md` | This architecture and current-state reference. |

## 4. Module boundaries and dependencies

`desk.js` owns the current UI state and calls store operations or view functions. `view.js` renders UI and receives callbacks from `desk.js`; it imports category labels, store enumerations, and `suggestTriage`. `ai.js` imports the pure rules from `rules.js`. `store.js` has no imports from the other application modules and reads the JSON fixture with `fetch`.

`supabase-client.js` imports `createClient` from `@supabase/supabase-js` and exports one client. It is not connected to `desk.js` or `store.js`; authentication and ticket CRUD remain unchanged.

```mermaid
flowchart TD
    HTML["index.html"] -->|"type=module"| Desk["desk.js"]
    Desk -->|"state, events, callbacks"| View["view.js"]
    Desk -->|"read/write requests"| Store["store.js"]
    View -->|"categories"| Rules["rules.js"]
    View -->|"priorities, statuses, teams"| Store
    View -->|"draft request"| AI["ai.js"]
    AI -->|"categoryFor, priorityFor"| Rules
    Store -->|"fetch sample fixture"| JSON["data/messages.json"]
```

## 5. Current request submission and triage data flow

The intake form can be opened by a student or by staff. Staff intake additionally asks for a reporter name. Submissions are stored locally. Staff can request a draft for the selected request; that draft is computed in the browser by `ai.js` and `rules.js`, then can be copied into editable review/reply fields.

```mermaid
flowchart TD
    Form["Student or staff intake form"] -->|"submit event / FormData"| Desk["desk.js"]
    Desk -->|"submitRequest(values, actor)"| Store["store.js"]
    Store -->|"persist submissions"| Local["localStorage"]
    Local -->|"allRequests(seed)"| Desk
    JSON["data/messages.json"] -->|"readSeed() fetch"| Store
    Store -->|"seed messages"| Desk
    Desk -->|"render selected ticket"| View["view.js"]
    View -->|"Generate AI draft"| AI["suggestTriage(subject, text)"]
    AI --> Rules["categoryFor(text), priorityFor(text)"]
    Rules --> AI
    AI -->|"category, priority, team, handoff, reason"| View
    View -->|"Use draft: populate editable fields"| Review["Manual review / reply fields"]
    Review -->|"Save triage or send update"| Desk
```

### Staff review and persistence flow

`view.js` submits manual triage values to a callback supplied by `desk.js`. The callback trims the handoff and, when status is `assigned`, checks that both a team and handoff are present. `saveReview` then merges the changes into the stored review for that request. Replies use a separate path and are appended to that request's updates.

```mermaid
flowchart TD
    Staff["Staff edits review in view.js"] -->|"form submit"| Desk["desk.js callback"]
    Desk -->|"if assigned: require team + handoff"| Check{"Validation passes?"}
    Check -->|"No"| Notice["Show validation notice"]
    Check -->|"Yes"| Save["saveReview(id, changes, actor)"]
    Save -->|"merge review by request id"| Storage["localStorage reviews"]
    StaffReply["Staff submits reply"] -->|"onSend(text)"| DeskReply["desk.js callback"]
    DeskReply -->|"sendUpdate(id, text, actor)"| Update["Append update with author and timestamp"]
    Update --> Storage
    Storage -->|"allRequests(seed) merges saved reviews"| Render["render() / renderTicket()"]
```

## 6. Entry point and initialization

**VERIFIED:** `index.html` includes `desk.css` and loads `desk.js` with `<script type="module">`. At module evaluation, `desk.js`:

1. Gets the page elements and populates account, status, and priority selectors.
2. Registers sign-in, sign-out, intake, filter, and storage-event handlers.
3. Reads the demo account ID from `sessionStorage` and opens that account's workspace if it is valid.
4. Calls `readSeed()`, which fetches the JSON fixture; on success it renders requests, and on failure it sets the sample-data error state.

## 7. Data sources and storage

- **Sample data (VERIFIED):** `store.js` fetches `./data/messages.json`. `readSeed()` validates basic message fields and derives a subject from the first line of the message. The fixture has 40 records.
- **New submissions (VERIFIED):** `submitRequest()` adds a request to the `submissions` array under the `campus-helpdesk-workspace-v2` localStorage key.
- **Reviews and updates (VERIFIED):** `saveReview()` stores review fields by request ID; `sendUpdate()` appends a timestamped update in that review record.
- **Combined view (VERIFIED):** `allRequests()` combines locally saved submissions with the fetched seed and merges saved review fields into each request.
- **No Supabase requests yet (VERIFIED):** A client initialization module is present, but the current app does not import it or call Supabase Auth or the database. Browser-local data is not a shared multi-user record store.
- **Cross-tab behavior (VERIFIED):** `desk.js` listens for a `storage` event for the application key and rerenders when another same-origin tab changes it.

## 8. Sign-in and session behavior

**VERIFIED:** `store.js` defines three fixed demo accounts: one staff account and two student accounts. The sign-in form selects one of them; `desk.js` stores the selected ID under `campus-helpdesk-demo-account` in `sessionStorage`. Sign-out removes that key.

**Limitations (VERIFIED):** There are no passwords, identity provider, server-issued session, or server-side role checks. The account picker is a walkthrough mechanism, not production authentication. A browser session is tab-scoped; it can survive reload in that tab but is not a durable account system. The store's staff-role checks are client-side JavaScript checks only.

## 9. Triage: local rules versus real AI

**Current implementation (VERIFIED):**

- `ai.js` exports an `async` `suggestTriage()` function, but it does not call an AI model or remote service.
- It calls `categoryFor()` and `priorityFor()` in `rules.js`, maps the category to a team, sets `handoff` to the supplied subject, and returns a fixed reason string.
- `categoryFor()` checks only the first line and uses case-sensitive keyword expressions.
- `priorityFor()` marks any text containing `urgent` as high, checks a small fixed set of phrases for medium, and otherwise returns low.
- `view.js` displays the result as a draft and lets staff copy supported values into editable fields. The manual review path is independent of draft generation.

**Real AI integration (UNKNOWN / not present in this repository):** No provider, model, API endpoint, credentials configuration, or model response handling was found. The `async` function signature alone does not indicate a remote AI call. (The Supabase client foundation is separate and is not connected to triage.)

## 10. Runtime and development setup

**VERIFIED:** The README now documents running Vite from the project directory:

```sh
npm install
npm run dev
```

Open the loopback URL printed by Vite (normally `http://127.0.0.1:5173/`). `npm run build` runs the Vite production build. The current Supabase client module reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, but it is not imported by the app; no credentials are needed for the current demo. `.env.example` contains placeholders only. No deployment configuration was found; whether the app has been deployed elsewhere is **UNKNOWN**.

## 11. Known architectural limitations and technical debt

- All application data changes are local to the browser; there is no shared backend or recovery mechanism.
- Demo sign-in and role selection are client-side only and must not be treated as production authentication.
- `readLocal()` falls back to empty submissions/reviews when reading or parsing localStorage fails, so unavailable/corrupt local state may appear empty.
- Staff-entered reporter names are associated only when they match one of the two demo student accounts; other names have no student account ID.
- The suggestion rules are narrow and produce known priority errors; the handoff is copied from the subject rather than generated as an action.
- Assignment validation requires team and handoff only; it allows an assigned request with no category or priority.
- The sample fixture contains January 2027 timestamps; whether those dates are intentional is **UNKNOWN**.
- No automated tests or test-runner configuration were found in the repository. The README documents a manual demo, not a repeatable automated test suite.

## 12. Recommended minimal challenge-completion changes

These are recommendations, not current behavior. They do not require a framework or architectural redesign.

1. Decide and document the intended AI provider and required credentials or service setup (**UNKNOWN** from current repository evidence), then replace the local-only `suggestTriage()` implementation with that integration.
2. Make the suggestion return and validate the challenge fields: category, priority, a next action, receiving team, and an actionable handoff. Treat model output as untrusted draft content.
3. Keep the existing staff review/edit/approve flow and manual fallback; require the fields needed for a complete assignment before saving the assigned status.
4. Add focused tests for the rule behavior or model-response validation, staff correction/approval, persisted review reload, and the manual fallback. No test framework is currently configured.
