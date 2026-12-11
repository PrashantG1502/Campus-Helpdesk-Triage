# Frontend-Backend Integration Preparation

This document prepares the existing static frontend for a later Supabase or other backend integration. It does not implement backend integration and does not replace the current demo behavior.

## Status labels

- **VERIFIED:** Directly visible in the current source or workflow documentation.
- **OBSERVED ON UNMERGED NIKHIL BRANCH:** Present in Member 2's remote `nikhil` branch, but not integrated into the current `prakhar` branch.
- **ASSUMPTION:** A likely integration need, not an implementation claim.
- **UNCONFIRMED:** Requires confirmation from Member 2 before implementation.

## 1. Current Frontend Architecture

**VERIFIED:** The app is a static ES-module application:

- `index.html` provides the sign-in screen, workspace shell, topbar, request filters, request panel, and intake dialog.
- `desk.js` owns current UI state and application event handlers.
- `view.js` renders request rows, ticket details, triage controls, AI draft panels, and update history.
- `store.js` owns demo accounts, local request storage, seed loading, triage persistence, and staff replies.
- `ai.js` calls local `rules.js` functions. It is not an external AI service.
- `rules.js` calculates categories and priorities locally.
- `desk.css` provides all current styling and responsive behavior.

The current data flow is:

```mermaid
flowchart LR
    HTML[index.html] --> Desk[desk.js]
    Desk --> View[view.js]
    Desk --> Store[store.js]
    Store --> Local[(localStorage)]
    Store --> Seed[data/messages.json]
    View --> Rules[rules.js]
    View --> AI[ai.js]
```

**VERIFIED:** There is no framework, client-side router, API client, or server persistence in the current `prakhar` implementation. Request rendering is driven by `allRequests(state.seed)` and `render()`.

## 2. Existing Demo-Data Dependencies

### 2.1 Demo account selection

**VERIFIED:** `store.js` exports a fixed `accounts` array with:

- `staff`: Meghna Rao, role `Staff`
- `aman`: Aman Verma, role `Student`
- `sara`: Sara Khan, role `Student`

`desk.js` reads the selected account ID from `sessionStorage` key `campus-helpdesk-demo-account`, finds the account in `accounts`, and calls `openWorkspace(account)`.

The frontend currently depends on these fields:

- `account.id`
- `account.name`
- `account.role`
- `account.label`

The account picker and sign-in form are in `index.html`. Sign-out removes the demo account key but does not clear complaint data.

**Future integration requirement:** Replace only the account-resolution boundary. The UI should receive one normalized actor object and continue deriving visible headings, controls, and role actions from that object.

### 2.2 Hardcoded user information

**VERIFIED:** Student names and staff names are hardcoded in `store.js`. The seeded complaint sender names are matched against those demo names to derive `studentId` in `readSeed()`.

**Future integration requirement:** Use backend-provided display identity and student identity. Do not rely on matching reporter names to create ownership.

### 2.3 Local request storage

**VERIFIED:** `store.js` uses browser `localStorage` key `campus-helpdesk-workspace-v2` for:

- New submissions.
- Triage/review values.
- Staff update history.

`readLocal()` returns empty submissions/reviews if reading or parsing fails. `persist()` writes the complete local structure.

**Future integration requirement:** Request reads and writes should move behind explicit frontend interfaces, but existing UI data shapes should remain stable during the first integration pass unless a coordinated contract update occurs.

### 2.4 Fixed request counts

**VERIFIED:** `desk.js` calculates the overview cards directly from `owned` requests:

- Open requests: status is not `resolved`.
- Assigned requests: status is `assigned`, `active`, or `waiting`.
- Recent updates: total update records in the owned request list.

The count cards are in `index.html` and must remain based on the same normalized request array used by the request list.

**Future integration requirement:** Backend pagination or filtering must not make dashboard counts inconsistent with the list. Confirm whether the backend provides counts or whether the frontend should calculate them from one returned dataset.

### 2.5 Local session restoration

**VERIFIED:** `desk.js` restores the demo session at module startup by reading `sessionStorage` and matching `accounts`. It does not validate server identity or session expiry.

**Future integration requirement:** Restore an authenticated session through Member 2's session interface, then normalize the result to the UI actor shape.

### 2.6 Hardcoded departments and teams

**VERIFIED:** `store.js` exposes frontend team keys and labels:

- `network`, `facilities`, `accounts`, `student`, `labs`, `exams`

`ai.js` maps rule categories to these keys. `view.js` renders team selectors and displays team labels.

**UNCONFIRMED:** A stable backend department contract has not been confirmed in the current `prakhar` implementation.

**OBSERVED ON UNMERGED NIKHIL BRANCH:** Member 2's backend references department names and category-related keys, including a department lookup based on team names. Exact synchronization between frontend team keys and database department identifiers remains unresolved.

### 2.7 Local request history

**VERIFIED:** Each local review stores an `updates` array. `sendUpdate()` appends `{ text, author, at }` records to that array.

**Future integration requirement:** Use backend-provided update records with an approved author identifier and display name. Ordering and pagination must be confirmed by Member 2.

### 2.8 Demo role handling

**VERIFIED:** `desk.js` treats exact role `Staff` as staff. `store.js` and `desk.js` enforce demo mutations through browser-side checks.

**ASSUMPTION:** A future normalized role will include at least `student`, `staff`, or `admin`, but no role contract is confirmed on the current branch.

## 3. Authentication Data Requirements

### 3.1 Existing frontend expectations

The current UI consumes:

| UI need | Current demo source | UI consumer |
| --- | --- | --- |
| User ID | `account.id` | Request ownership and state |
| Display name | `account.name` | Sidebar, topbar, staff update author |
| Role | `account.role` | Workspace headings and staff/student control visibility |
| Session selection | `sessionStorage` account ID | Startup session restoration |
| Account label | `account.label` | Sign-in selector |

The current UI also reads `role === "Staff"` directly. Future role normalization must replace this assumption consistently.

### 3.2 Backend actor shape observed on unmerged branch

**OBSERVED ON UNMERGED NIKHIL BRANCH:** Member 2's `auth.js` and `backend.js` use a profile-style actor containing values including:

- `id`
- `role`
- `enrollment_number`
- `display_name`
- `college_email`
- `department_id`

The profile is retrieved after Supabase Auth session restoration. This is not integrated into `prakhar` and must not be assumed to be the final contract.

### 3.3 Required conflicts to resolve

- Current UI expects `name`; observed backend profile uses `display_name`.
- Current UI expects role `Staff`; observed backend profile uses lower-case role values such as `student`, `staff`, and `admin`.
- Current sign-in is demo-account selection; the observed Member 2 branch has Supabase sign-in, registration, and reset forms.
- Current sign-out only removes browser session storage; backend sign-out requires a server/session operation.
- Session expiry and auth-state-change handling do not exist in the current demo UI.

**UNCONFIRMED:** Member 2 must confirm whether frontend normalization should occur in an adapter module or whether UI components should consume profile fields directly.

### 3.4 Required backend responsibilities

Awaiting confirmation from Member 2:

- Sign in.
- Sign out.
- Restore an existing session.
- Retrieve the current authenticated user/profile.
- Confirm whether email verification is required before workspace access.
- Confirm the exact role values.
- Confirm staff department and direct-assignment data.

No API endpoint or Supabase query is proposed here.

## 4. Request Data Requirements

The existing UI consumes the following logical fields:

| UI field | Existing source shape | Current UI consumer |
| --- | --- | --- |
| Request ID | `request.id` | Count, list, ticket header, selected state |
| Title/subject | `request.subject` | Request rows and ticket heading |
| Description | `request.text` | Search, AI draft, original report section |
| Location | `request.location` | Ticket location section |
| Channel | `request.channel` | Ticket metadata |
| Sender | `request.sender` | Staff request rows and ticket metadata |
| Student identity | `request.studentId` | Student ownership filtering |
| Created date | `request.receivedAt` | Student list metadata and ticket timestamp |
| Category | `request.review.category` | Triage form and AI draft |
| Priority | `request.review.priority` | Staff badge, priority filter, triage form |
| Status | `request.review.status` | Status badge, status filter, triage form |
| Assigned team | `request.review.team` | Team assignment display and selector |
| Handoff | `request.review.handoff` | Triage form and assigned-work display |
| Updates | `request.review.updates[]` | Update history and dashboard update count |

### 4.1 Request list mapping

**VERIFIED:** `renderList()` consumes:

- `id`
- `subject`
- `review.status`
- `review.priority` for staff
- `sender` for staff
- `receivedAt` for students

The search in `desk.js` searches ID, subject, text, and sender for staff. Backend filtering should preserve this behavior or confirm how server-side search is exposed.

### 4.2 Request detail mapping

**VERIFIED:** `renderTicket()` consumes:

- `id`
- `subject`
- `sender`
- `channel`
- `receivedAt`
- `location`
- `text`
- `review.team`
- `review.handoff`
- `review.status`
- `review.updates`

### 4.3 Triage mapping

**VERIFIED:** `manualReview()` consumes category, priority, team, status, and handoff. `saveReview()` is local and accepts changes plus a demo actor.

**UNCONFIRMED:** Member 2 must confirm exact database column names and whether category/priority/status use lowercase enum values or display labels.

**OBSERVED ON UNMERGED NIKHIL BRANCH:** Observed backend values include lowercase category, priority, and status values plus `department_id`, `assigned_staff_id`, `handoff`, and update `body`.

These observed values must be coordinated with `view.js` select values before integration.

### 4.4 Student and staff update mapping

**VERIFIED:** The UI expects each update to contain:

- `text`
- `author`
- `at`

Backend updates should preserve or provide equivalent display values.

**UNCONFIRMED:** Whether author is stored as a profile ID, display name, or both.

## 5. Dashboard Data Requirements

The dashboard cards in `index.html` are written from one `owned` request array in `desk.js`:

- Open requests: `owned.filter(status !== "resolved")`
- Assigned requests: statuses `assigned`, `active`, or `waiting`
- Recent updates: sum of `request.review.updates.length`

**Current dependency:** This array currently comes from `allRequests(state.seed)`. It includes static seed records and browser-local submissions.

**Future backend requirement:**

- Retrieve the same authorized request set used for the request list.
- Apply the same student, staff, department, and assignment authorization rules.
- Calculate counts from normalized request data or provide a verified count interface.
- Avoid separate dashboard requests that return a different record scope.
- Recalculate after create, triage, assignment, and update operations.

**UNCONFIRMED:** Whether “recent updates” should mean total update count, update count in the current view, or updates received within a time period.

## 6. Staff Workflow Requirements

### 6.1 Incoming or assigned queue

The frontend requires a backend role-aware request collection that already applies the current user's authorized scope.

Expected responsibilities:

- Retrieve incoming or assigned requests for staff.
- Apply staff department or direct-assignment filtering.
- Preserve the same fields consumed by `renderList()` and `renderTicket()`.

Awaiting Member 2 confirmation.

### 6.2 Triage update

The frontend requires a backend operation that can accept the logical values:

- Category.
- Priority.
- Assigned team or department.
- Status.
- Handoff text.

The UI should not send role claims itself. Authorization should be enforced by the backend.

### 6.3 Assignment

The frontend requires team/department resolution and assignment confirmation. It must receive a normalized team value for re-rendering, or it must receive department data that can be mapped without assumptions.

Awaiting Member 2 confirmation.

### 6.4 Replies

The frontend requires a reply operation and a refreshed or returned update list. `view.js` sends only trimmed reply text plus the UI actor context to `desk.js`.

Awaiting Member 2 confirmation for author, timestamp, and update-list fields.

## 7. Loading and Error-State Requirements

### Existing states

**VERIFIED:**

- AI draft has “Preparing” text and temporary button disable behavior.
- Intake validation and save failures use `#intake-error`.
- Shared successes and failures use `#notice`.
- Empty request lists display “No requests match this view.”
- Empty ticket detail displays a select-request prompt.
- Update history shows “No updates have been sent.”

### Missing states

The following UI states are not complete:

- Initial request-loading indicator.
- Distinction between a true empty queue and filtered/no-match results.
- Authentication failure/loading state.
- Network failure versus authorization failure.
- Session-expired or signed-out-after-token-expiry state.
- Request-submission pending/duplicate protection state.
- Unauthorized request-detail state.
- Backend unavailable state.
- Retry behavior for failed request reads or writes.
- Triage/reply pending states.

**Future integration requirement:** Add explicit request/auth loading states without removing existing `#notice`, `#intake-error`, or `role="status"`/`role="alert"` feedback regions.

## 8. Known Compatibility Conflicts with Member 2's Branch

### 8.1 Authentication markup

**OBSERVED ON UNMERGED NIKHIL BRANCH:** The branch replaces the demo account picker with sign-in, registration, and reset fields.

**Conflict:** `desk.js` on `prakhar` expects `account-picker`, while Member 2's `desk.js` expects enrollment/email/password/auth-mode elements.

Resolution requires coordinated markup and controller changes. This document only identifies the conflict.

### 8.2 Actor shape

- Current actor: `id`, `name`, `role`, `label`.
- Observed profile: `id`, `display_name`, `role`, `enrollment_number`, `college_email`, `department_id`.

The UI needs a normalization boundary or a single agreed shape.

### 8.3 Role values

- Current UI: exact `Staff`.
- Observed backend: lowercase `student`, `staff`, `admin`.

Every role check and heading/action condition must use one normalized contract.

### 8.4 Request shape

- Current UI: flattened subject/text/review fields.
- Observed backend: complaint fields and nested or separate complaint-update data.

Member 2 must confirm whether frontend mapping is a separate adapter or whether request objects will be normalized in the backend interface.

### 8.5 Team identifiers

- Current frontend keys: `network`, `facilities`, `accounts`, `student`, `labs`, `exams`.
- Observed backend mapping includes category/team names and `department_id`.

This remains unresolved until Member 2 provides the supported department contract.

### 8.6 Request reload behavior

**OBSERVED ON UNMERGED NIKHIL BRANCH:** Member 2's `listComplaints()` maps `review.team` to an empty string and does not reconstruct it from `department_id` in the visible UI branch context.

**UNCONFIRMED:** Whether this is retained after integration or corrected by Member 2.

### 8.7 Password recovery UI

**OBSERVED ON UNMERGED NIKHIL BRANCH:** Member 2 provides reset-email and password-update functions, but no confirmed password-update form is described in the current `prakhar` UI.

A future integration should coordinate reset-link state, new-password fields, and session invalidation without changing demo sign-in behavior prematurely.

## 9. Questions Requiring Backend Confirmation

1. What is the canonical actor shape and role value format?
2. Where should actor normalization occur: frontend adapter or backend response?
3. What are the exact request and update field names?
4. Are request IDs public reference strings or internal UUID values in UI links/state?
5. What fields are returned for staff queue versus student-owned requests?
6. What is the canonical department/team ID and display-name contract?
7. How are assigned staff versus department access returned to the frontend?
8. Does the backend provide dashboard counts or only request collections?
9. What request pagination, sorting, and search behavior is supported?
10. What update ordering, author fields, and timestamps are supported?
11. What status, category, priority, and team enum values are accepted?
12. How does session restoration and expired-session behavior work?
13. Which operations require staff only, student only, or admin only?
14. What is the expected error response shape for UI loading/error handling?
15. Is there a confirmed recovery-link callback state and password-change UI contract?
16. How should duplicate request submissions be prevented or identified?

No guessed answers are included here.

## 10. Step-by-Step Future Integration Plan

1. Preserve the current demo implementation while frontend integration work is prepared.
2. Agree the normalized actor shape and role values with Member 2.
3. Agree the request, review, department, and update data contract.
4. Add a small frontend adapter layer that can map demo data and future backend data into the existing `request.review` shape.
5. Keep `view.js` consuming normalized UI fields even if backend field names differ.
6. Replace `accounts` sign-in resolution only after the backend interface is confirmed.
7. Add session restoration and auth-state handling alongside the existing demo session until the team agrees to remove demo behavior.
8. Replace `allRequests()`/`submitRequest()`/`saveReview()`/`sendUpdate()` calls through coordinated interfaces.
9. Add backend-backed dashboard counts or calculate them from the same authorized request collection.
10. Preserve existing filters and selected-request state while request data becomes asynchronous.
11. Add loading, authentication, network, authorization, submission, and expired-session UI states.
12. Verify student, staff, triage, reply, reload, and sign-out workflows against dummy Supabase data.
13. Reconcile Member 2's team/department contract with Member 1's selectors and labels.
14. Run responsive and console checks after every integration step.
15. Remove demo-only behavior only after all teammates agree and live tests pass.

This plan intentionally does not contain implementation code or Supabase queries.
