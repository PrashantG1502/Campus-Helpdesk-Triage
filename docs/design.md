# Student Portal and Campus Helpdesk UI Design System

This document is the finalized visual and interaction reference for the Student Portal. It combines verified existing Campus Helpdesk behavior with proposed design requirements for future pages.

## Status labels

- **VERIFIED:** Present in the inspected source and code behavior.
- **PROPOSED:** Required design direction, but not evidence that the page or implementation exists.
- **PLANNED:** A documented requirement that needs implementation work.

## 1. Project Overview

The project is a Student Portal that includes a Campus Helpdesk module.

The design must be:

- Simple and clean.
- Modern without decorative excess.
- Easy for students to navigate.
- Consistent across every page.
- Responsive across desktop, tablet, and mobile.
- Focused on usability, not visual effects.

**PROPOSED:** The entire portal should feel like one product, with a shared shell, typography, controls, spacing, status language, and feedback patterns.

## 2. Official Colour Palette

These four colours are the only approved base palette:

| Colour | Hex | Use |
| --- | --- | --- |
| Pure White | `#FFFFFF` | Main page backgrounds and content surfaces |
| Medium Blue | `#3474B9` | Primary actions, active navigation, important links |
| Light Grey | `#E9EDF2` | Card backgrounds, borders, dividers, secondary sections |
| Charcoal | `#303945` | Main text, headings, labels |

### Strict restrictions

- No purple.
- No powder blue.
- No cream or off-white base colours.
- No dull navy or unrelated decorative colours.
- No gradients.
- Use no more than small functional accents for success, warning, or error feedback.
- Do not add decorative background shapes or decorative shadows.

**VERIFIED:** The existing stylesheet currently uses older colours such as `#212820`, `#263f34`, `#f3f1e9`, and `#fffef9`. These are retained only as existing implementation colours and must be replaced when the Student Portal design is implemented.

## 3. Design Goals

- Keep navigation simple and predictable.
- Establish clear page, section, and card hierarchy.
- Use consistent spacing and alignment.
- Use readable sans-serif typography.
- Keep button, input, card, table, dialog, and badge styles consistent.
- Make forms short, clear, and easy to validate.
- Keep dashboards and pages free of unnecessary visual clutter.

## 4. Overall Layout

### Sidebar

**PROPOSED:**

- Use a fixed or collapsible portal sidebar on desktop.
- Keep labels short and recognizable.
- Pair navigation labels with familiar, consistent icons.
- Use Medium Blue for the active navigation item.
- Separate secondary actions, account actions, and primary navigation clearly.
- Preserve the same sidebar width, icon size, and spacing across pages.

**VERIFIED:** The current Helpdesk workspace uses a left rail containing Requests, New request/Log a message, account identity, and Sign out. The current implementation is in [index.html](../index.html) and [desk.js](../desk.js).

### Top Navigation

**PROPOSED:**

- Show the portal name or current page title.
- Keep profile, account, notification, and sign-out actions compact.
- Do not duplicate sidebar navigation unless it improves mobile navigation.
- Keep page actions near the page heading or in the header.

### Main Content

**PROPOSED:**

- Start with one clear page heading.
- Use concise supporting text only when it helps the current task.
- Organize repeated content in consistently styled cards or tables.
- Use predictable spacing between headings, controls, filters, cards, and footers.
- Avoid oversized decorative banners or hero areas.

## 5. Typography

- Use a clean sans-serif font.
- Use page titles for the highest hierarchy.
- Use section headings for major content groups.
- Use labels for form fields and controls.
- Use smaller body text only where it remains readable.
- Use consistent font weights and line height.
- Do not use decorative, script, or display fonts.

**PROPOSED typography scale:**

| Text role | Guidance |
| --- | --- |
| Page title | Large, bold, clear, no excessive letter spacing |
| Section heading | Medium, bold, visually distinct from body text |
| Card title | Medium or small, bold |
| Label | Small, clear, placed consistently above or beside controls |
| Body | Normal weight with readable line height |
| Helper/error text | Compact, placed beside or immediately below the relevant field |

**VERIFIED:** The current stylesheet uses `"Segoe UI", system-ui, sans-serif` for body text and Georgia for large headings, but this is existing behavior, not the finalized Student Portal typography direction.

## 6. Reusable UI Components

### Buttons

- **Primary:** Medium Blue background, Pure White text, used for the main action on a screen or form.
- **Secondary:** Pure White or Light Grey background, Charcoal text, Medium Blue border or link styling when appropriate.
- Use consistent height, padding, border radius, and label capitalization.
- Keep destructive actions visually limited and never use the primary palette for an accidental destructive action.
- Disable submit actions while an operation is pending and provide accessible pending text.

**VERIFIED:** The current app has primary/secondary-style buttons and submit buttons in [index.html](../index.html), [view.js](../view.js), and [desk.css](../desk.css).

### Inputs and forms

- Use Charcoal labels and Pure White input surfaces.
- Use Light Grey borders and Medium Blue focus indicators.
- Keep labels persistent; placeholders supplement rather than replace labels.
- Show validation text next to the affected field where possible.
- Use native inputs, selects, textareas, and dialog elements where practical.
- Maintain consistent error, helper, and required-field presentation.

**VERIFIED:** The Helpdesk intake dialog has subject, location, and message fields with native validation attributes in [index.html](../index.html). The submit handler trims and validates required values in [desk.js](../desk.js).

### Cards

- Use Pure White content surfaces or Light Grey secondary surfaces where appropriate.
- Use thin Light Grey borders instead of excessive shadows.
- Keep card padding consistent and content hierarchy clear.
- Use cards only for grouped, repeated, or operational information.
- Do not place cards inside cards.

### Tables

- Use Charcoal text, Light Grey headers/dividers, and sufficient row spacing.
- Keep column names clear and aligned.
- Use responsive behavior instead of horizontal page overflow.
- Provide mobile alternatives such as stacked rows or scroll-contained tables when needed.

### Sidebar navigation

- Use clear labels, familiar icons, and a Medium Blue active state.
- Keep hover and focus states visibly distinct.
- Do not change navigation styling from page to page.

### Status badges

- Use text plus a visible status indicator or badge.
- Keep status names short and consistent.
- Functional warning, error, and success colours may be added sparingly, but do not replace the base Student Portal palette.
- Never communicate status by colour alone.

### Modals and dialogs

- Use a clear title and short description where needed.
- Include visible close and submit actions.
- Trap keyboard focus and restore it after closing.
- Use a labelled heading and `aria-labelledby` or an equivalent accessible name.
- Do not use a modal for content that can remain on a normal page.

**VERIFIED:** The current Helpdesk uses a native `<dialog>` for complaint intake in [index.html](../index.html).

### Loading, empty, success, and error states

- Loading: use short text or a restrained indicator and disable the repeated action.
- Empty: explain whether there is truly no data or no matches for filters.
- Success: use a short confirmation with status announcement.
- Error: identify what failed and provide the next valid action.
- Keep feedback in the relevant page, dialog, or status region.

**VERIFIED:** The current app uses shared notices, dialog alert text, AI result text, empty-request copy, and temporary AI button text. It does not currently provide a complete loading-state system.

## 7. Student Portal Pages

The following pages are **PROPOSED** visual requirements until source implementation verifies them:

| Page | Proposed design requirement |
| --- | --- |
| Student Login | Simple Pure White form surface, clear college/student identity fields, Medium Blue primary action, concise recovery action, and clear validation feedback. |
| Dashboard | A clear summary view with concise cards or tables for the student’s most relevant information, no decorative clutter. |
| Attendance | Readable attendance summaries and a table or chart that remains clear on smaller screens. |
| Timetable | Structured time-based table or list with consistent labels and no horizontal overflow. |
| Courses | Organized course cards or tables with clear course names, sections, and navigation. |
| Assignments | Assignment lists with status and due information, clear sorting/filtering, and readable actions. |
| Results and Grades | Well-labelled grade tables or cards with consistent status and semester organization. |
| Fee Details | Clear amount, payment, due-date, and status information with plain labels and a restrained primary action. |
| Campus Helpdesk | Student complaint form, request list, filters, selected details, status history, and staff triage controls where authorized. |
| Notices | Ordered notice list or cards with title, date, category/status, and clear detail navigation. |
| Profile and Settings | Organized account information and settings sections with clear save/cancel actions. |

**Not verified:** Attendance, timetable, courses, assignments, results, fees, general notices, and profile/settings pages are not established in the inspected source. Their presence here is a design requirement only.

## 8. Campus Helpdesk Design Requirements

### Existing verified functionality

**VERIFIED in the current source:**

- Students can open an intake dialog and submit subject, location, and message data in the local demo.
- Staff and student demo roles have separate request views.
- Staff can search, filter, open details, edit triage fields, and send updates.
- The request list and selected-ticket layout use a split grid on wide screens.
- The assistant panel generates a draft that staff can copy into editable review fields.
- `suggestTriage()` is a local keyword-rule function, not an external AI service.
- Staff can manually save category, priority, team, status, and handoff.
- Students can see status, assigned team, and update history; staff see the triage and reply tools.
- Shared notices and inline dialog errors provide success and validation feedback.

This demo role selection is **not production authentication**. It uses fixed demo accounts and browser storage rather than verified Supabase identities.

### Final visual requirements

- Present complaint subject and status prominently.
- Keep original complaint text visually separate from staff triage and updates.
- Use one consistent status-badge component.
- Put search and filters on a compact row or stacked controls on mobile.
- Keep the request list scroll-contained on desktop and vertically usable on tablet/mobile.
- Show selected request details clearly without cards nested inside cards.
- Use the primary Medium Blue action for the most important intake or save action.
- Keep AI draft content visually distinct but clearly labelled as a suggestion.
- Allow staff to edit every proposed triage field before saving.
- Keep manual review and assignment available independently of AI draft generation.
- Show team assignment, handoff, status, and update history in clear labels.
- Preserve the original request beside triage controls on sufficiently wide screens.
- Keep validation errors close to the action or field that caused them.

### Helpdesk states

| State | Design requirement |
| --- | --- |
| Loading | Show a compact loading state for complaint data and draft generation. |
| Empty list | Distinguish zero owned/available requests from zero filtered matches. |
| Empty details | Prompt staff or a student to select a request. |
| Validation error | Use clear text, `role="alert"`, and focus the first invalid field when practical. |
| Success | Use a concise status notice and update the relevant list/detail view. |
| AI draft | Label as staff-reviewable local suggestion; never present it as an approved or external AI decision. |

## 9. Responsive Design

### Desktop

- Show the sidebar navigation.
- Use a spacious main content area.
- Organize tables, cards, filters, and detail panels into stable grid columns.
- Avoid unnecessary wrapping or hidden primary actions.

### Tablet

- Adapt navigation to a compact sidebar or horizontal navigation pattern.
- Reduce content and card spacing modestly.
- Keep the Helpdesk list/detail experience usable without horizontal overflow.
- Preserve readable form labels and table values.

### Mobile

- Use compact navigation that does not cover content.
- Stack cards, sections, and Helpdesk detail panels vertically.
- Stack form fields and primary/secondary actions.
- Convert wide tables to scroll-contained tables or stacked records.
- Keep text, controls, status badges, and modal actions within the viewport.

**VERIFIED:** The existing responsive CSS switches the rail and workspace layout at `930px` and further stacks sign-in, filters, and Helpdesk detail content at `650px` in [desk.css](../desk.css).

## 10. Accessibility

- Use semantic HTML and a single clear page heading hierarchy.
- Use persistent, visible form labels.
- Ensure every interactive control is keyboard reachable.
- Provide a visible Medium Blue or contrasting focus indicator.
- Do not communicate status only by colour; include text.
- Place clear validation messages next to the relevant control.
- Use native or properly implemented accessible dialogs.
- Use `role="status"` for non-interrupting feedback and `role="alert"` for immediate validation errors.
- Announce selected ticket or page changes when a rerender could otherwise be unclear.
- Verify contrast for Charcoal text, Medium Blue actions, Light Grey surfaces, and functional accents.

**VERIFIED:** Existing [index.html](../index.html) includes document language, headings, main/navigation landmarks, native forms, and a labelled dialog. [desk.css](../desk.css) defines keyboard focus styling.

**LIMITATION:** Contrast ratios, screen-reader behavior, and list semantics have not been verified in source tests.

## 11. Strict Design Restrictions

- No purple.
- No gradients.
- No cream, off-white, powder blue, or dull navy as base surfaces.
- No unnecessary or unrelated colour combinations.
- No excessive shadows.
- No decorative or large ambient animations.
- No cluttered dashboards.
- No oversized decorative elements or hero graphics.
- No inconsistent card, button, badge, or dialog styles.
- No unnecessary UI components.
- No style that creates a different visual system on each portal page.

Functional success, warning, and error colours are permitted only when needed and must not be introduced as decorative palette additions.

## 12. Implementation Guidelines

- Inspect the existing source before implementation.
- Preserve existing Helpdesk functionality, data flow, and user workflows.
- Reuse existing components where practical rather than rebuilding unrelated surfaces.
- Introduce shared layout and component styles only when they remove duplication.
- Keep HTML organized and semantic.
- Keep CSS organized by layout, reusable components, and page-specific overrides.
- Keep JavaScript behavior separate from visual styling.
- Do not add a production authentication or backend feature unless it is actually implemented and tested.
- Test desktop, tablet, and mobile layouts.
- Verify login, navigation, forms, dialogs, buttons, filters, triage, and reply actions after any UI change.
- Treat this document as the design reference for future Student Portal UI work.

## 13. Current-to-Proposed Summary

| Area | Verified current implementation | Proposed finalized design |
| --- | --- | --- |
| Authentication | The current source uses demo-account role selection and browser storage. | Production-ready identity and account actions may be redesigned only after real authentication is implemented. |
| Portal navigation | Helpdesk rail/navigation is a local demo workspace. | Reusable Student Portal sidebar/top-navigation shell with consistent active states. |
| Helpdesk | Request list, details, intake dialog, triage, AI draft, manual review, and update history exist in source. | Apply the official palette, typography, component, responsive, and accessibility standards. |
| Attendance and academic pages | Not present in the inspected source. | Design only; do not claim implementation. |
| External AI | Not connected; `suggestTriage()` uses local rules. | Keep draft behaviour human-reviewed; implement external AI only through an approved backend and documented provider contract. |

## 14. Final Verification

Before implementation or release, verify:

- Pure White is `#FFFFFF`.
- Medium Blue is `#3474B9`.
- Light Grey is `#E9EDF2`.
- Charcoal is `#303945`.
- No purple or gradients were introduced.
- Existing Helpdesk behavior remains intact.
- New pages do not claim functionality that is not implemented.
- Dialog, table, card, button, and navigation styles are consistent.
- Desktop, tablet, and mobile layouts do not overflow or hide primary actions.
- Keyboard and assistive-technology behavior is tested.
