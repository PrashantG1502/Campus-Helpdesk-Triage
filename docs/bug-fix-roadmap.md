# Campus Helpdesk Bug-Fix Roadmap

This is a plan based on the current source, [PS.md](../PS.md), [DEVLOG.md](../DEVLOG.md), [IDEAS.md](../IDEAS.md), [START-HERE.md](../START-HERE.md), and the completed audits in `docs/`. It does not record fixes as complete. **All issues below are OPEN until their acceptance checks pass.**

## 1. Project status

**VERIFIED:** The project is a local vanilla HTML/CSS/JavaScript demo. It loads 40 sample requests, provides student/staff demo accounts, stores changes in browser `localStorage`, and has a staff review form plus a local keyword-based triage draft.

**Not complete against the challenge:** Triage is not connected to a real AI service; priority and category rules have verified errors; the suggested handoff is copied from the subject; assignment validation does not require category or priority. Manual triage, local persistence, and staff replies are present in code but their full write/refresh workflows still need end-to-end verification.

No application fixes have been made as part of this roadmap. Existing findings are documented in [triage.md](triage.md), [workflows.md](workflows.md), [security.md](security.md), [design.md](design.md), [architecture.md](architecture.md), and [deployment.md](deployment.md).

## 2. Severity definitions and scope

- **Blocker:** A stated challenge requirement is absent, or public/real-data use would be unsafe. Local sample-demo use may still be possible.
- **High:** Core triage or assignment behavior can mislead staff or leave a required workflow incomplete.
- **Medium:** A role, persistence, or verification path is incomplete but a small demo may continue.
- **Low:** Data/documentation issue that does not prevent the core walkthrough.

Fix existing challenge workflows first. Do not assume every issue below fits six hours. No new framework, unrelated feature, or redesign is in scope. Repeated-report detection in [IDEAS.md](../IDEAS.md) is a backlog idea, not a six-hour commitment.

## 3. Verified issues and work items

### BLK-01 — Real AI triage is not implemented

- **Severity/status:** **Blocker / OPEN** for full challenge completion.
- **Description/evidence:** `suggestTriage()` in [ai.js](../ai.js) calls `categoryFor()` and `priorityFor()` in [rules.js](../rules.js); it makes no model/API request. `PS.md` asks for AI-assisted category, priority, and next action.
- **Reproduction:** Run the local demo, sign in as staff, select a ticket, and choose Generate AI draft. Inspect [ai.js](../ai.js): output is computed locally; no provider configuration exists.
- **Expected:** A real, configured AI integration supplies a validated draft while keeping staff review and manual routing.
- **Proposed fix:** First get a provider, server-side integration approach, data-handling approval, and credentials process. Only then implement the integration at the existing `suggestTriage()` boundary; never put a private key in browser code.
- **Owner/dependencies:** Member 2 leads the triage-output boundary with Member 1; **blocked on project lead/user** to choose provider and arrange any account, API access, and secure server-side configuration. **NOT CONFIGURED.**
- **Acceptance:** A request reaches the selected provider through a protected integration; response/error/invalid-output cases are handled; no key is exposed to the browser; draft remains editable and is never auto-approved. If prerequisites are not supplied, keep this issue OPEN and clearly label the current rules as a demo fallback.

### HIGH-01 — Priority rules misclassify negation and urgent incidents

- **Severity/status:** **High / OPEN.**
- **Description/evidence:** `priorityFor()` in [rules.js](../rules.js) makes any text containing `urgent` High and otherwise only recognizes `stopped`, `can't open`, `doesn't open`, or `wrong room` as Medium. The browser audit reproduced M04 (“not urgent”) as **High** and M17 (multiple people vomiting after mess water) as **Low**. M05, M27, and M36 also have safety language without a matching priority trigger (code-derived in [triage.md](triage.md)).
- **Reproduction:** In staff view, generate drafts for M04 and M17; compare the displayed priority with the report meaning. Inspect M05/M27/M36 against the current conditions in `priorityFor()`.
- **Expected:** Negated/non-urgent mentions do not cause false High; reports indicating immediate safety/health risk are surfaced for urgent human review under an agreed policy.
- **Proposed fix:** Member 1 defines a small explicit priority rubric with staff, then corrects negation/context and adds targeted safety handling. Do not invent non-safety service-level thresholds.
- **Owner/dependencies:** Member 1. Depends on a staff/project-lead decision for priority policy.
- **Acceptance:** Regression checks demonstrate M04 is not High; M17 and agreed safety cases M05/M27/M36 are flagged according to the approved policy; normal examples do not become High merely for mentioning “urgent.” Human review remains mandatory.

### HIGH-02 — Category matching is case- and position-sensitive

- **Severity/status:** **High / OPEN.**
- **Description/evidence:** `categoryFor()` and `keywordHits()` in [rules.js](../rules.js) inspect only the first line, do not trim/lowercase it, and use case-sensitive regexes. M06 begins with “Fees” and is code-derived as Other; M08 begins with whitespace and mixed-case `wIfI` and is also Other.
- **Reproduction:** Generate drafts for M06 and M08. Confirm their current categories against the exact first-line logic.
- **Expected:** Leading/trailing whitespace and capitalization do not change a clear category match; category selection considers the report content needed to identify the main issue. Ambiguous/mixed reports remain reviewable rather than being presented as certain.
- **Proposed fix:** Member 1 normalizes text before matching and agrees with Member 2 on how the full report is considered. Keep tie/ambiguity behavior explicit and preserve a manual correction path.
- **Owner/dependencies:** Member 1; coordinate the returned category values with Member 2. Depends on the six-category vocabulary already in `rules.js`.
- **Acceptance:** M06 maps to Accounts and M08 to Network; normal fixtures continue to map to their intended categories; ambiguous cases have a deterministic, documented staff-review outcome.

### HIGH-03 — Suggested handoff is not an action

- **Severity/status:** **High / OPEN.**
- **Description/evidence:** `suggestTriage()` in [ai.js](../ai.js) returns `handoff: subject`; it returns no `nextAction` or `reply`. For imported requests, `readSeed()` in [store.js](../store.js) derives subject from the beginning of the report. [DEVLOG.md](../DEVLOG.md) and [PS.md](../PS.md) call for an actionable handoff/next action.
- **Reproduction:** Generate a draft for an imported request and inspect the handoff; compare it with the requested action/location/timing.
- **Expected:** Staff receive an editable draft that tells the receiving team what to check/do and preserves relevant location/timing where present.
- **Proposed fix:** Member 2 aligns the draft shape with Member 1's triage logic; provide an actionable handoff, not a copied subject. Keep staff editing and manual entry available.
- **Owner/dependencies:** Member 2, coordinated with Member 1. Real-AI wording depends on BLK-01; a useful local/demo handoff can be completed independently if time allows.
- **Acceptance:** M05/M17/M27/M36 and ordinary fixtures have a handoff containing a concrete next step and relevant supplied details; staff can edit it; a blank or unusable suggestion does not block manual routing.

### HIGH-04 — Assignment can be saved without category or priority

- **Severity/status:** **High / OPEN.**
- **Description/evidence:** `render()` in [desk.js](../desk.js) blocks status `assigned` only when team or trimmed handoff is missing. `manualReview()` in [view.js](../view.js) does not mark category or priority as required. `saveReview()` in [store.js](../store.js) merges the submitted values without checking completeness.
- **Reproduction:** As staff, select a request, leave category and priority blank, choose a team, enter a handoff, set Assigned, and save.
- **Expected:** An approved assignment contains the fields required by the challenge: category, priority, receiving team, and actionable handoff. Manual triage must remain possible without generating a draft.
- **Proposed fix:** Member 2 adds clear validation to the existing manual form/callback and preserves entered values when validation fails.
- **Owner/dependencies:** Member 2; coordinate field/output expectations with Member 1.
- **Acceptance:** Assigned status cannot be saved with missing required fields; validation identifies the missing fields; complete manual and corrected-draft assignments save and reload successfully.

### MED-01 — Staff intake can create a request no demo student can see

- **Severity/status:** **Medium / OPEN.**
- **Description/evidence:** `submitRequest()` in [store.js](../store.js) maps a staff-entered name only to the two fixed student accounts; unmatched names get an empty `studentId`. Student `render()` filtering in [desk.js](../desk.js) then excludes that request.
- **Reproduction:** Sign in as staff, log a message for a name other than either demo student, then sign in as each student and look for the request.
- **Expected:** The demo makes the ownership outcome explicit; a request intended for a demo student is visible to that student, and an unknown reporter is not silently treated as a linked student.
- **Proposed fix:** Confirm the intended handling of unmatched staff reporters. For this two-student demo, validate/select a supported demo owner or show that the request has no linked demo account; do not imply identity verification.
- **Owner/dependencies:** Member 2 if included after the core triage fixes; depends on project lead confirming expected demo ownership behavior.
- **Acceptance:** Matching and unmatched reporter cases have explicit, tested outcomes; no request is silently presented as belonging to a student when it has no matching account.

### MED-02 — Local read failures can look like an empty queue

- **Severity/status:** **Medium / OPEN.**
- **Description/evidence:** `readLocal()` in [store.js](../store.js) catches storage/JSON errors and returns empty submissions/reviews. This can hide unavailable or malformed saved data; writes can still fail later.
- **Reproduction:** In a disposable browser profile, make the app storage unavailable or malformed, then reload and compare the displayed queue with the expected local data. Do not use valuable browser data for this check.
- **Expected:** The UI distinguishes a storage read failure from a genuinely empty queue and does not imply saved data was safely loaded.
- **Proposed fix:** Make the read-failure state visible without adding a backend or replacing the current storage architecture.
- **Owner/dependencies:** Member 2, only after the core workflow; manual test scenario prepared by Member 3.
- **Acceptance:** A simulated read failure produces an explicit error state; a genuinely empty store remains distinguishable; ordinary localStorage reads continue to render saved data.

### MED-03 — End-to-end workflow verification is missing

- **Severity/status:** **Medium / OPEN.**
- **Description/evidence:** No test suite or test-runner configuration is present in the project listing. Previous inspection confirmed page load and reproduced M04/M17 draft outputs, but did not exercise request/review/reply writes through refresh.
- **Reproduction:** Follow the current workflows in [workflows.md](workflows.md); note which write, reload, and cross-tab paths have not yet been checked.
- **Expected:** The six-hour demo's student intake → staff review/correction → assignment → student-visible update path has recorded pass/fail results.
- **Proposed fix:** Start with a synthetic-data manual regression checklist; add a small automated test only if it can be done without introducing tooling or delaying higher-priority fixes.
- **Owner/dependencies:** Member 3 owns manual test execution, concise bug reports, and screenshots; Member 1/2 fix reported defects. Member 3 does not own implementation or integration.
- **Acceptance:** Every agreed case has a recorded result, browser/context, and screenshot where useful; all blocker/high acceptance checks pass or remain explicitly OPEN. No issue is marked fixed on code inspection alone.

### BLOCK-02 — Demo-only security and persistence prevent public/real-data use

- **Severity/status:** **Blocker for public or real-data use / not a blocker for a synthetic local demo / OPEN.**
- **Description/evidence:** Sign-in is a client-side account picker in [desk.js](../desk.js); request ownership and role checks are client-side in [desk.js](../desk.js) and [store.js](../store.js); changes live in browser `localStorage`. [deployment.md](deployment.md) and [security.md](security.md) document no backend, real authentication, shared persistence, or production hosting configuration.
- **Reproduction:** Inspect the sign-in flow and `submitRequest()`, `saveReview()`, `sendUpdate()`; all execute in the browser. The repository has no production deployment manifest.
- **Expected:** Public use with real reports has trusted server-side identity/authorization, shared persistence, approved data handling, and secure hosting.
- **Proposed fix:** Keep the current app sample-only for the hackathon. Treat production architecture as a separate approved project; do not claim client-side checks are authorization.
- **Owner/dependencies:** Project lead/user; depends on whether public/real-data use is actually in scope and requires backend/hosting decisions. Not assigned to Member 3 and not assumed to fit six hours.
- **Acceptance:** For this hackathon, the demo contains only approved synthetic/sample data and is described as local/demo-only. This does **not** close the production blocker.

### LOW-01 — Sample timestamps are future-dated

- **Severity/status:** **Low / OPEN pending confirmation.**
- **Description/evidence:** [data/messages.json](../data/messages.json) uses January 12, 2027 timestamps; current project date is December 11, 2026. Intent is **UNKNOWN**.
- **Reproduction:** Sign in and inspect displayed sample received dates.
- **Expected:** Sample timestamps match the intended scenario/date or are clearly understood as fixture data.
- **Proposed fix:** Ask the project owner whether the date is intentional before editing fixtures.
- **Owner/dependencies:** Member 3 records the discrepancy; project lead confirms. No data edit without confirmation.
- **Acceptance:** Date intent is recorded; if changed, verify sample chronology and app rendering. Do not mark fixed until confirmed.

## 4. Confirmed triage and category regressions

These are high-priority regression cases from [triage.md](triage.md) and [data/messages.json](../data/messages.json):

| Case | Current result | Required check |
| --- | --- | --- |
| M04 “not urgent” | **Reproduced:** Network / High / Network team. | Negation must not produce a false High priority. |
| M17 multiple people vomiting after mess water | **Reproduced:** Hostel & Mess / Low / Facilities & Hostel. | Surface as a potential urgent safety/health report under the agreed policy. |
| M05 fire alarm and burnt smell; M27 sparking/smoking socket; M36 person trapped in lift | **Code-derived:** Current priority falls to Low because none of the rules match. | Test policy-based safety escalation; do not treat code-derived results as already reproduced. |
| M07 “urgent care form” missing for next week | **Code-derived:** High from the substring `urgent`. | Mention of “urgent” alone must not establish urgency. |
| M06 capitalized “Fees”; M08 leading spaces/mixed-case “wIfI” | **Code-derived:** Other/no mapped team. | Normalize case/whitespace and test category matching. |

The repo does not define a full campus priority/SLA rubric. Staff/project lead must decide non-safety thresholds before Member 1 changes those outcomes.

## 5. Six-hour schedule (conservative, adjustable)

The clock is a planning cap, not a guarantee. A novice team should stop or defer work rather than skip regression checks. Full real-AI integration is **not assumed to fit**: provider, server-side secret handling, and report-data approval are currently not configured.

| Time | Phase | Member 1 | Member 2 | Member 3 (lighter workload) |
| --- | --- | --- | --- | --- |
| 0:00–0:45 | Initial audit and decisions | Reproduce priority/category cases and record baseline. | Trace handoff and assignment-validation fields; agree a draft shape with M1. | Spend about 15 min preparing the checklist and capturing baseline screenshots; label reproduced vs code-derived cases. |
| 0:45–2:45 | Parallel fixes | Fix only agreed local category/priority rules; add focused checks if possible without new tooling. | Fix actionable handoff/output and required assignment validation, coordinating every field change with M1. | Spend about 15 min checking a small sample of cases and reporting failures; no code or integration ownership. |
| 2:45–3:15 | Integration checkpoint | Review rule outputs in the shared app. | Integrate the output/form path with M1's rule behavior. | Spend about 10 min on the shortest smoke checklist and record results. |
| 3:15–4:45 | Regression testing | Verify M04/M17 and safety/category fixtures. | Verify correction, assignment save/reload, and student view. | Spend about 35 min on the assigned manual end-to-end cases; log bugs/screenshots. |
| 4:45–5:15 | Fix verified regressions | Address a small rule regression if found. | Address a small UI/validation regression if found. | Confirm fixes against the failed case; keep remaining defects OPEN. |
| 5:15–6:00 | Demo preparation and freeze | Confirm priority behavior and caveats. | Ensure demo sequence and handoff are visible. | Spend about 15 min preparing screenshots/demo notes and rehearsing the student → staff → saved assignment flow. |

**Member 3 workload target:** About 90 minutes total (15 + 15 + 10 + 35 + 15 minutes), not the full duration of each phase. Member 3 must not be assigned complex coding, provider integration, or merge ownership.

## 6. Work ownership and coordination

- **Member 1 — triage rules and priority logic:** Own `rules.js` changes and regression expectations. Do not invent urgency policy; obtain the decision first.
- **Member 2 — triage output and interface fixes:** Own `ai.js` output shape and relevant `view.js`/`desk.js` validation changes; coordinate the field contract with Member 1 before editing.
- **Member 3 — manual testing, bug reports, screenshots, demo preparation:** Execute checklists, report exact steps/results, and verify fixes. Keep this workload lighter; no complex coding or integration.
- **Coordination:** Assign one owner per file at a time. If Antigravity is used, delegate bounded tasks to those owners and review every patch before integration; do not have concurrent agents edit the same file.

## 7. Git checkpoints and manual tasks

**Current state:** The workspace is not identified as a Git repository, so no branch, remote, history, or checkpoints were verified. Do not claim checkpoints exist or initialize/change Git state without the project owner's approval.

**Recommended checkpoints, only if the team confirms a Git repository is available:**

1. **C0 — baseline:** Confirm clean working tree/branch and record the starting commit before code changes.
2. **C1 — rule checkpoint:** Commit Member 1's rule changes only after M04/M17 and category acceptance checks pass.
3. **C2 — output/UI checkpoint:** Commit Member 2's output/validation changes after manual correction and assignment tests pass.
4. **C3 — integrated demo candidate:** Commit only after end-to-end regression and demo checklist pass; leave unresolved items documented.

**Manual tasks before or during the six hours:**

- Project lead/staff: approve a clear priority policy, especially for health/safety and negation.
- Project lead: decide whether the rubric requires a real AI provider for the judging demo. If yes, select provider and arrange approved account, protected server-side credentials, and data policy; these are **NOT CONFIGURED**.
- Project lead: confirm sample data provenance and whether January 2027 timestamps are intentional.
- Project lead: decide how staff-entered names outside the two demo accounts should behave.
- Project lead: confirm whether use is strictly local/sample-only; public deployment is out of this six-hour plan.
- Team: confirm Git repository/remote access manually before using the proposed checkpoints.

## 8. Definition of done

- No issue is marked **FIXED** until its stated acceptance test passes and the test result is recorded. Source edits alone do not close an issue.
- M04, M17, and the agreed safety/category regressions have passed; remaining heuristic limitations are disclosed.
- Staff can review/correct a draft or use manual triage; a complete assignment cannot be saved without required fields; the approved team and actionable handoff remain visible after reload in the same browser.
- A student can submit a synthetic request and, where linked to a supported demo account, see its saved status/team/update through the demo flow.
- Manual regression results, screenshots, unresolved defects, and demo limitations are recorded.
- Real AI integration is marked complete only if the provider is actually configured and the protected integration acceptance criteria for BLK-01 pass. Otherwise it remains OPEN; do not relabel rules as AI.
- No production-readiness claim is made for this browser-local demo.

## 9. Scope freeze rules

1. Work on existing challenge flows and verified defects only.
2. Do not add repeat-report detection, new screens, redesign, framework, dependency, backend, or authentication unless the project lead explicitly changes scope.
3. Do not introduce a model provider or send reports externally without an explicit decision and data approval.
4. Freeze code changes by the start of the final 45-minute demo-preparation window, except for a reproducible blocker with an owner and retest time.
5. If a fix risks breaking manual triage or overruns its estimate, revert only that team's own unaccepted change or defer it transparently; never remove another member's work.

## 10. Blockers, decisions, and remaining defects

| Item | Status at roadmap creation | Required next action |
| --- | --- | --- |
| BLK-01 real AI provider/configuration | **OPEN / NOT CONFIGURED** | Project lead decides provider, protected server-side boundary, and data policy; otherwise defer and disclose. |
| BLOCK-02 public/real-data readiness | **OPEN / NOT CONFIGURED** | Keep demo local and sample-only; a production project needs separate backend/auth/hosting decisions. |
| Priority/SLA policy | **UNKNOWN** | Staff/project lead defines urgent safety and non-safety thresholds before rules are changed. |
| Sample identity provenance | **UNKNOWN** | Project lead confirms data is synthetic or approved before public sharing. |
| Staff reporter mapping | **Decision required** | Decide behavior for names outside the two demo accounts. |
| January 2027 fixture dates | **UNKNOWN** | Confirm intent; do not silently rewrite the fixture. |
| Manual submission/save/reload/cross-tab tests | **NOT VERIFIED end to end** | Member 3 records pass/fail results using synthetic data. |
| Remaining bugs after the six-hour window | **OPEN until tested** | List issue ID, owner, reproduction, and next step here; never silently mark complete. |
