# Campus Helpdesk UI Design

This document records the current interface based on the source. Recommendations are separated from existing behavior; the interface has not been redesigned.

## 1. Design goals

**INFERRED from the interface and [DEVLOG.md](../DEVLOG.md):** Keep student reporting simple, let staff review the original request beside triage controls, and make the responsible team and handoff visible. The interface is labelled as a local sample-data demo in [index.html](../index.html), not as a production service.

## 2. Roles and current access

| Role | Current interface access |
| --- | --- |
| Student demo accounts | See requests whose `studentId` matches the selected account; search and filter by status; submit a request; see its status, assigned team, and updates. The priority filter and staff review controls are hidden. |
| Staff demo account | See all requests; search and filter by status and priority; log a request for a named reporter; generate a draft; edit and save triage; send student updates. |

**VERIFIED:** Roles are selected from fixed demo accounts in [store.js](../store.js). Visibility and staff-only controls are selected in [desk.js](../desk.js) and [view.js](../view.js). This is client-side demo role selection, not authenticated production access. Student ownership depends on matching the stored `studentId`.

## 3. Screen, panel, form, and navigation inventory

| Screen/panel | Current contents and behavior | Source |
| --- | --- | --- |
| Sign-in | Introductory copy, demo-account selector, and Sign in form. | [index.html](../index.html), [desk.js](../desk.js) |
| Workspace rail | Requests and New request/Log a message buttons; current account and Sign out. | [index.html](../index.html), [desk.js](../desk.js) |
| Page header | Role-specific heading/description and a second intake button. | [index.html](../index.html), [desk.js](../desk.js) |
| Filters | Search and status for both roles; priority for staff. | [index.html](../index.html), [desk.js](../desk.js) |
| Request list | Request count and selectable request rows. | [index.html](../index.html), `renderList()` in [view.js](../view.js) |
| Selected-request panel | Original report, status, staff review/reply controls or student assignment summary, and update history. | [index.html](../index.html), `renderTicket()` in [view.js](../view.js) |
| Intake dialog | Student name for staff intake, subject, location, message, error text, and submit/close controls. | [index.html](../index.html), `openIntake()` in [desk.js](../desk.js) |

The Requests navigation button resets filters and rerenders the same workspace; New request opens the intake dialog. These controls do not navigate to separate routes.

## 4. UI components and responsibilities

- `options()` populates account and filter selectors in [view.js](../view.js).
- `renderList()` creates request buttons and status/priority badges.
- `renderTicket()` composes the selected report and its role-dependent controls.
- `assistant()` presents the generated draft and the Use draft action.
- `manualReview()` creates category, priority, team, status, and handoff fields.
- `updateComposer()` creates the staff reply form; `history()` displays saved updates.
- `el()` creates DOM nodes and assigns user-facing content through `textContent`.
- `announce()` in [desk.js](../desk.js) writes to the shared status notice; `render()` selects visible and selected requests and supplies callbacks to `renderTicket()`.

**VERIFIED wiring, not end-to-end proof:** Source handlers connect the visible forms and buttons to callbacks in [desk.js](../desk.js) and [view.js](../view.js). A source inspection alone does not establish that each save flow succeeds in every browser/storage condition.

## 5. Request list and selected-request layout

**VERIFIED:** On wide screens, `.desk-grid` places the request list on the left and selected details on the right. The request list has its own vertical scrolling limit. Rows show an ID and sender for staff, or ID and received time for students, plus subject and status; staff also see a priority badge when one exists. The detail panel shows the original report and, for staff, review and reply controls. For students, a team is shown when assigned; the team handoff is not shown in the student view.

The list/detail layout and row contents are implemented in [desk.css](../desk.css) and `renderList()`/`renderTicket()` in [view.js](../view.js).

## 6. AI draft and manual triage interface

**Current (VERIFIED):** Staff see a “Triage assistant” panel with a Generate AI draft button, a status/result area, and a Use draft action when a recommendation exists. The draft is displayed separately from the editable manual triage form. Applying it fills supported review fields and the reply box; staff still need to save triage or send the reply separately.

The label “Generate AI draft” does not mean a real AI service is connected: `suggestTriage()` in [ai.js](../ai.js) currently uses local rules. The draft UI and fallback/error copy are in `assistant()` in [view.js](../view.js). The manual review fields are created in `manualReview()` in [view.js](../view.js).

## 7. Form validation and user feedback

- Sign-in uses a fixed selector; the selected account is checked in [desk.js](../desk.js).
- Intake subject and message have native `required` attributes in [index.html](../index.html). The submit handler also checks trimmed values and requires a reporter for staff intake in [desk.js](../desk.js).
- Intake validation and save failures appear in `#intake-error` (`role="alert"`); successful intake displays the new request ID in the shared notice.
- The reply textarea is required and the submit handler ignores blank trimmed text in `updateComposer()` in [view.js](../view.js).
- Manual triage has no required category/priority/team controls in [view.js](../view.js). The [desk.js](../desk.js) callback blocks status `assigned` only when team or handoff is missing.
- Successful triage/reply and save failures use the shared `#notice` (`role="status"`). Assignment validation also writes there. AI generation reports preparation, success, fallback, and error messages in its result region.

## 8. Loading, empty, success, and error states

| State | Current behavior |
| --- | --- |
| Loading | No initial sample-data loading indicator. The AI button temporarily says “Preparing a draft…” and is disabled during generation. |
| Empty | `renderList()` shows “No requests match this view.” `renderTicket()` prompts to select a request if none is present. `history()` says no updates have been sent. |
| Success | Shared notice reports request saved, triage saved, or update sent. AI draft generation displays a review prompt. |
| Error | Sample-data load failure is announced after a workspace opens. Intake validation/save errors use the dialog alert. Assignment validation and local save failures use the shared notice. AI failure offers manual triage as fallback. |

**Missing or incomplete (VERIFIED):** There is no initial loading state for sample requests, no distinct “no requests exist yet” message versus filtered-empty results, and no field-specific validation feedback for incomplete triage.

## 9. Visual system and responsive behavior

**VERIFIED from [desk.css](../desk.css):**

- Colors are defined in `:root`: ink `#212820`, muted `#515b50`, paper `#f3f1e9`, surface `#fffef9`, line `#d9dbce`, evergreen `#263f34`, and accent `#88402c`. Other component colors are declared directly in the stylesheet.
- Body text uses `"Segoe UI", system-ui, sans-serif`; top-level headings use Georgia. Base font size is `16px` and body line-height is `1.45`.
- Spacing and some type sizes use `rem`, `clamp()`, and grid/flex gaps. Buttons and form controls have borders, padding, and rounded corners.
- At widths up to `930px`, the rail becomes a wrapping horizontal row and the workspace becomes one column. At widths up to `650px`, sign-in and request details stack, filters use two columns, and the request list gets a shorter scroll area.
- Contrast ratios have not been measured in this repository; color declarations alone do not verify accessibility contrast.

## 10. Accessibility considerations

**Present (VERIFIED):** `index.html` uses a document language, headings, `main`, `nav`, named sections, native forms and labels, and a native `<dialog>` with a labelled heading. The skip link targets `#main`. Generated form fields are wrapped in labels. The AI result uses `role="status"`; intake errors use `role="alert"`. Buttons and native form controls support keyboard interaction. [desk.css](../desk.css) defines a visible `:focus-visible` outline, and `select()` in [desk.js](../desk.js) returns focus to the selected request button after rerendering.

**Limitations:** The skip link target is inside the initially hidden workspace, so it is not a useful destination before sign-in. The request list is a `div` of buttons rather than list markup. Selected-ticket changes do not have a dedicated live announcement region. Contrast has not been tested with a contrast checker or assistive technology.

## 11. Verified design issues

| Issue | Evidence and impact | Minimal fix |
| --- | --- | --- |
| Skip link points into a hidden workspace before sign-in. | `#main` is inside `#workspace[hidden]` in [index.html](../index.html); the skip link is visible on the sign-in screen. | Make the skip destination available in the active screen, or hide/retarget the link until the workspace is shown. |
| No sample-data loading state. | `readSeed()` is awaited in [desk.js](../desk.js), but the request list has no pending indicator; a quick sign-in can initially look like an empty queue. | Show a concise loading message until seed loading settles. |
| Filtered-empty and truly empty queues share the same copy. | `renderList()` in [view.js](../view.js) uses “No requests match this view” whenever its input array is empty. | Use distinct copy for zero owned requests versus filters with no matches. |
| Triage fields can be left incomplete. | `manualReview()` in [view.js](../view.js) has no required category/priority controls; `render()` in [desk.js](../desk.js) checks only team and handoff for Assigned. | Show field-level feedback and validate the challenge-required assignment fields before assigning. |
| Ticket-list semantics and detail announcements are limited. | The list container is a `div` in [index.html](../index.html), and `renderTicket()` replaces detail content without a live region. | Add appropriate list semantics and announce selected-ticket changes where assistive technology needs them. |
| Contrast and screen-reader behavior have not been verified. | [desk.css](../desk.css) declares colors/focus styles, but no accessibility test configuration or results are present. | Verify key text/control combinations and manually test keyboard and screen-reader flows. |

## 12. Minimal design fixes for current workflows

Recommended, without changing the overall layout or adding screens:

1. Make skip navigation valid for the currently visible screen.
2. Distinguish sample loading, no owned requests, and filters with zero matches.
3. Give triage validation clear field-level feedback and focus an error or the first invalid field.
4. Provide list semantics and a clear announcement when the selected request changes.
5. Verify contrast and keyboard/dialog behavior at the documented responsive widths.
