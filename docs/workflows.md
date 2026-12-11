# Campus Helpdesk Workflows

This describes the current code paths, not an idealized workflow. “Validation” below means checks present in the browser code; there is no server-side validation. Source wiring is not proof that every storage or browser condition works end to end.

## 1. Startup and demo sign-in

- **Starting condition:** The static app is served over HTTP and [index.html](../index.html) loads `desk.js` as a module.
- **Action / handler:** At module evaluation, [desk.js](../desk.js) populates account/status/priority selectors, registers event handlers, reads `campus-helpdesk-demo-account` from `sessionStorage`, and calls `readSeed()`. Submitting `#signin-form` looks up the selected account and calls `openWorkspace()`.
- **Data read/changed:** Fixed account definitions and seed data come from `accounts` and `data/messages.json` in [store.js](../store.js). Sign-in writes the account ID to `sessionStorage`.
- **Validation:** The selected ID must match an entry in `accounts`; otherwise the handler returns without opening the workspace. There are no credentials.
- **Success:** The account-specific workspace opens. The request list is rendered again after sample loading completes.
- **Error/incomplete:** `readSeed()` errors set `state.seedError`; an error notice is shown when a signed-in workspace is open. There is no initial loading indicator. `sessionStorage.setItem()` is outside a catch, so blocked storage can interrupt sign-in.

## 2. Student request visibility and ownership

- **Starting condition:** A student demo account is selected and `render()` runs.
- **Action / handler:** `render()` in [desk.js](../desk.js) calls `allRequests(state.seed)` and filters to `request.studentId === state.actor.id`; search and status filters further reduce the visible list.
- **Data read/changed:** `allRequests()` in [store.js](../store.js) combines saved submissions and sample rows, then merges any saved review by request ID. Seed ownership is assigned only when the sender exactly matches a demo student account name.
- **Validation:** This is a client-side equality filter, not identity verification or a privacy boundary. Student search does not include sender name; the priority filter is ignored/hidden for students.
- **Success:** A matching request list is shown; the first visible request is selected automatically. Student details show status, assigned team when present, and update history.
- **Error/incomplete:** Other sample senders and unmatched staff-intake reporters have no demo student ID, so they do not appear in either student's list. Invalid localStorage data is treated as empty by `readLocal()`, which can make saved data appear absent.

## 3. Staff request browsing and filtering

- **Starting condition:** The staff demo account is active.
- **Action / handler:** `render()` in [desk.js](../desk.js) includes all requests. Search listens to `input`; status and priority selectors listen to `change`. Selecting a row calls `select()`, rerenders, and focuses the selected row. The Requests button clears filters and rerenders.
- **Data read/changed:** Search covers ID, subject, report text, and sender for staff. Status and priority compare against the merged review. Browsing does not itself persist changes.
- **Validation:** Filters use values populated from the supported status/priority maps. No validation is required for a search query.
- **Success:** The count shows visible versus owned requests; the first visible request is selected when the prior selection is no longer visible.
- **Error/incomplete:** An empty result uses “No requests match this view.” There is no distinct empty-queue message or initial sample loading state. The Requests button does not navigate to another page; it only resets filters.

## 4. New request submission

- **Starting condition:** A signed-in student or staff member opens the intake dialog via the rail or page-header button. `openIntake()` resets the form and error text, shows/marks reporter required for staff, then calls `showModal()`.
- **Action / handler:** The user submits `#intake-form`; its handler in [desk.js](../desk.js) reads `FormData`, trims reporter, subject, location, and message, and calls `submitRequest()` in [store.js](../store.js).
- **Data read/changed:** `submitRequest()` reads the current local submissions/reviews, creates a request ID and timestamp, assigns the student actor as owner or tries to match a staff-entered reporter to one of the two demo students, then persists the new submission.
- **Validation:** HTML requires subject/message and enforces `maxlength`. The handler checks trimmed subject/message and requires a reporter for staff. Location is optional. No server validation exists.
- **Success:** The dialog closes, filters reset, the request is selected, the list rerenders, and a notice displays its ID.
- **Error/incomplete:** Validation errors appear in `#intake-error`. Exceptions from request creation/storage are caught and show a generic save error. A staff reporter that does not match a demo student is saved with an empty `studentId`, so it is not visible to student demo accounts.

### Request submission sequence

```mermaid
sequenceDiagram
    actor User as Student or staff
    participant UI as index.html dialog
    participant Desk as desk.js
    participant Store as store.js
    participant LS as localStorage
    participant View as view.js

    User->>UI: Open intake
    UI->>Desk: Click handler calls openIntake()
    Desk->>UI: Reset, role-adjust fields, showModal()
    User->>UI: Fill and submit
    UI->>Desk: Submit event / FormData
    Desk->>Desk: Trim and check required values
    alt Invalid values
        Desk->>UI: Set intake-error
    else Valid values
        Desk->>Store: submitRequest(values, actor)
        Store->>LS: Read saved state
        Store->>Store: Create ID, owner, channel, timestamp
        Store->>LS: Persist submission
        alt Storage/creation throws
            Store-->>Desk: Throw
            Desk->>UI: Show save error
        else Persist succeeds
            Store-->>Desk: Return request ID
            Desk->>UI: Close dialog, reset filters
            Desk->>Store: allRequests(seed) during render()
            Store->>LS: Read submissions/reviews
            Store-->>Desk: Merge saved and seed requests
            Desk->>View: renderList() and renderTicket()
            Desk->>UI: Announce saved request ID
        end
    end
```

## 5. AI draft generation

- **Starting condition:** Staff has a selected request; `renderTicket()` in [view.js](../view.js) includes the assistant panel.
- **Action / handler:** Clicking Generate AI draft disables the button, clears the old draft, sets a preparing message, and calls `suggestTriage()` from [ai.js](../ai.js).
- **Data read/changed:** The UI passes ID, subject, location, text, and current review values. `suggestTriage()` uses only `subject` and `text`, calls `categoryFor()` and `priorityFor()` in [rules.js](../rules.js), maps category to team, copies subject into handoff, and returns a fixed reason. No saved data changes during generation.
- **Validation:** No report schema or output validation occurs in the triage function. UI rendering displays only recognized category/priority/team labels and non-empty strings.
- **Success:** The panel displays a review prompt and generated fields. Staff can choose Use draft to copy supported values into editable review/reply controls.
- **Error/incomplete:** Exceptions show a generic assistant error and leave manual triage available. The “not connected” branch is present for falsy results, but this implementation returns an object for valid string input. It is local rules, not an external AI call; it does not return `reply` or a distinct next action.

## 6. Manual triage review and correction

- **Starting condition:** Staff has a selected ticket. The manual form is rendered by `manualReview()` in [view.js](../view.js), regardless of whether a draft was generated.
- **Action / handler:** Staff edits category, priority, team, status, and handoff, then submits the form. `manualReview()` converts its `FormData` to an object and calls the callback supplied by `render()` in [desk.js](../desk.js).
- **Data read/changed:** The callback trims handoff and passes changes, request ID, and actor to `saveReview()` in [store.js](../store.js).
- **Validation:** The form has no required category/priority/team fields. The desk callback checks only that team and handoff are present when status is `assigned`. `saveReview()` also checks `actor.role === "Staff"`; that check is in client-side code.
- **Success:** `write()` catches store errors, then rerenders and announces “Triage saved.” The review is merged into localStorage by request ID.
- **Error/incomplete:** Missing team/handoff on an assigned request shows a notice and does not save. Storage or role errors produce a generic “could not be saved” notice. Assigned requests may still be saved without category or priority.

## 7. Assignment and handoff

- **Starting condition:** Staff is editing the selected request's manual triage form.
- **Action / handler:** Staff selects a team, enters a handoff, sets status to Assigned, and submits. This uses the manual-review submit handler and `render()` callback described above.
- **Data read/changed:** Team, handoff, and status are part of the review stored by `saveReview()`; they are not sent to an external team or routing service.
- **Validation:** Only team and non-empty trimmed handoff are required for Assigned. Category and priority are not enforced. The handoff control has a 600-character limit.
- **Success:** After saving, the staff ticket shows an “Assigned work” section when both team and handoff exist. A student sees the assigned team when one is present, but not the handoff.
- **Error/incomplete:** An invalid assigned form is not persisted and receives a notice. A saved review with a team/handoff can be displayed to staff even if its status is not Assigned. There is no external routing/notification integration.

## 8. Staff reply submission

- **Starting condition:** Staff has a selected ticket; `renderTicket()` adds the reply composer.
- **Action / handler:** Staff submits the reply form. `updateComposer()` in [view.js](../view.js) trims the text and calls `onSend()` only if the trimmed text is non-empty; `render()` supplies a callback that calls `sendUpdate()`.
- **Data read/changed:** `sendUpdate()` in [store.js](../store.js) reads the saved review and appends reply text, staff author, and timestamp to its `updates`.
- **Validation:** The textarea has `required` and a 1200-character limit. The handler ignores a whitespace-only value after trimming, but gives no specific feedback for that case. `sendUpdate()` checks staff role in client-side code.
- **Success:** The update is persisted, the ticket rerenders with its update history, and a notice says “Update sent to the student.”
- **Error/incomplete:** Storage/role exceptions are caught by `write()` and reported with a generic save notice. No email, push, or external student notification is sent; the update is only in browser storage.

## 9. Status updates and persistence

- **Starting condition:** A review has been saved or a staff reply has been sent.
- **Action / handler:** Status changes are selected in the manual triage form and saved with “Save triage.” Student and staff views are built by `render()`/`renderTicket()`; `history()` displays saved updates. A `storage` event listener in [desk.js](../desk.js) rerenders when another same-origin tab changes `campus-helpdesk-workspace-v2`.
- **Data read/changed:** `localStorage` key `campus-helpdesk-workspace-v2` stores a submissions array and reviews keyed by request ID. `allRequests()` merges these with the static sample fixture. The sample JSON itself is not modified.
- **Validation:** `readLocal()` handles JSON parse/storage-read errors by returning empty submissions/reviews. `persist()` can throw; mutation handlers catch it and display a generic notice.
- **Success:** Local submissions/reviews/updates are available again on later renders and reloads in the same browser origin/profile. The demo account ID is separately stored in `sessionStorage`.
- **Error/incomplete:** There is no server or cross-device synchronization. A failed read can look like an empty data set; a failed write does not persist the attempted mutation. Replies and status changes do not trigger external notifications.

## 10. Sign-out and session behavior

- **Starting condition:** A demo workspace is open.
- **Action / handler:** Clicking Sign out runs the handler in [desk.js](../desk.js).
- **Data read/changed:** It removes `campus-helpdesk-demo-account` from `sessionStorage`, clears the selected actor/request and ticket/list DOM, hides the workspace, shows sign-in, and focuses the account picker. It does not clear localStorage requests/reviews/updates.
- **Validation:** No additional confirmation or server revocation occurs.
- **Success:** The sign-in screen is shown. On a later reload in the same tab, the removed account ID is no longer used.
- **Error/incomplete:** `sessionStorage.removeItem()` is not wrapped in a catch. Sign-in is only a demo selector; sign-out is not server-side session termination.

## 11. Dead ends and incomplete paths

- **VERIFIED:** No obvious primary form/button is visibly disconnected in the inspected source: sign-in, sign-out, request navigation, intake buttons/close/submit, filters, request selection, draft generation, draft application, manual triage, and reply submission each have handlers.
- **VERIFIED:** Requests navigation only resets filters and rerenders; it does not change route or screen.
- **VERIFIED:** Staff intake for a name other than the two demo students creates an unowned request from student perspective.
- **VERIFIED:** The draft UI can display a proposed reply if one is returned, but current `suggestTriage()` does not return one. The assistant's falsy “not connected” branch is not reached by its normal implementation.
- **VERIFIED:** Assignment validation omits category and priority. The “student update” is a locally stored update, not an actual notification.
- **MANUAL VERIFICATION NEEDED:** This document traces event wiring and storage calls; it does not prove that submissions, triage, replies, refresh persistence, cross-tab updates, or failure paths work in each target browser.

## 12. Manual verification checklist

Use synthetic data and the documented local server in [README.md](../README.md):

1. Sign in as each student and staff account; reload the same tab and verify the demo session behavior.
2. Verify sample and newly submitted requests appear only in the expected demo account view; test staff-entered matching and unmatched reporter names.
3. Exercise search, status, priority, request selection, and the Requests filter-reset button.
4. Submit valid and invalid intake forms; refresh and check whether a saved request remains.
5. Generate drafts for ordinary, negated-urgent, and urgent safety examples; verify the observed output against [triage.md](./triage.md).
6. Save a manual triage with and without team/handoff; verify category/priority omissions, status display, and student-visible assignment details.
7. Send a reply, inspect history as the matching student account, and reload; verify that no external notification is implied.
8. Test unavailable/corrupt browser storage and sample-fetch failure to check the displayed error behavior.

No expected behavior beyond the current handlers is implied by this checklist.
