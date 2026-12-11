# Campus Helpdesk Security Notes

This is a repository-based review of the current local demo, not a penetration test or a production security certification. **VERIFIED** means visible in the inspected files; **INFERRED** means a consequence of that implementation; **UNKNOWN** means repository evidence cannot establish the fact. No application code is changed by this document.

## 1. Scope and assets

- **VERIFIED:** The app handles campus helpdesk reports, reporter names, locations, staff triage and staff replies in a browser. These records may contain personal or sensitive incident details.
- **INFERRED:** The primary assets to protect are report text and location, reporter/student association, staff responses, triage status/priority/team/handoff, and any future AI credentials.
- **VERIFIED:** The repository presents itself as a local sample-data demo in [index.html](../index.html) and [README.md](../README.md). It does not show production deployment or real-user controls.
- **UNKNOWN:** Whether the sample identities and narratives in [data/messages.json](../data/messages.json) are synthetic or authorized for publication.

## 2. Data handled

- **VERIFIED:** Sample records include sender, role, received time, and report text in [data/messages.json](../data/messages.json). The app derives a subject and student association in `readSeed()` in [store.js](../store.js).
- **VERIFIED:** Student intake collects subject, optional location, and report text; staff intake additionally collects a reporter name. `submitRequest()` stores sender, student ID, channel, and timestamp in [store.js](../store.js).
- **VERIFIED:** Staff triage stores category, priority, team, status, and handoff through `saveReview()`; `sendUpdate()` stores reply text, staff author, and time in [store.js](../store.js).
- **UNKNOWN:** Whether any real student or staff data has been entered into a developer's browser. The repository alone cannot inspect browser profiles or their stored data.

## 3. Authentication

- **VERIFIED:** `store.js` defines three fixed demo accounts. The account selector is populated in `desk.js`; on submit, the selected ID is written to `sessionStorage` as `campus-helpdesk-demo-account`. On load the same key is read to reopen the demo workspace; sign-out removes it. See [desk.js](../desk.js) and [store.js](../store.js).
- **VERIFIED:** There are no passwords, identity provider, server-issued session, or server authentication endpoint in the inspected app.
- **INFERRED:** Anyone with access to the page can choose a staff demo account; this is a walkthrough role selector, not production authentication.
- **VERIFIED limitation:** `sessionStorage` is client-controlled. A user can inspect or alter the selected account ID or application code. It may survive reload in the same tab, but is scoped to the page origin and tab session; it is not an identity proof.

## 4. Authorization and student request ownership

- **VERIFIED:** `render()` in [desk.js](../desk.js) shows all requests for the staff demo role and filters student requests by `request.studentId === state.actor.id`. Staff-only UI is also selected in the browser.
- **VERIFIED:** `saveReview()` and `sendUpdate()` in [store.js](../store.js) reject actors whose role is not `"Staff"`. These checks are in client-side JavaScript.
- **VERIFIED limitation:** There is no server enforcing role or ownership checks. The seed JSON is fetched as a static file, and local browser state/code can be changed by the user.
- **INFERRED:** The UI filter is a convenience for the demo, not a privacy boundary. Do not use it to protect real students' requests.
- **VERIFIED limitation:** Staff-entered reporters are matched only against the two demo student names in `submitRequest()`; other names are saved with an empty student ID. This is an ownership/data-association limitation, not secure identity verification.

## 5. Browser storage and exposure

- **VERIFIED:** `store.js` uses `localStorage` key `campus-helpdesk-workspace-v2` for locally submitted requests, reviews, and updates. `persist()` serializes the data as JSON; `readLocal()` reads it on each `allRequests()` call.
- **VERIFIED:** The selected demo account ID uses `sessionStorage` key `campus-helpdesk-demo-account` in [desk.js](../desk.js).
- **INFERRED:** Local-storage records persist across reloads and browser restarts for the same browser profile and origin until cleared; they do not automatically synchronize to another browser or device. Session storage is tab-session scoped.
- **VERIFIED security limitation:** Browser storage is not secure storage. Same-origin JavaScript and people with access to the browser profile/devtools can read or alter it. It is not encrypted by this app and has no access-control layer.
- **VERIFIED:** `readLocal()` catches read/parse errors and returns empty arrays/objects. That fallback can make unavailable or malformed local data appear empty. `persist()` can throw; UI handlers show a generic save error.

## 6. Input validation and output rendering

- **VERIFIED:** `index.html` sets `required` and `maxlength` on subject/message inputs and length limits on reporter/location. `desk.js` trims submitted text and checks required subject, message, and staff reporter values. These are client-side checks, not server validation.
- **VERIFIED:** `readSeed()` in [store.js](../store.js) checks that the JSON is an array and that each row has string ID/sender/text plus a parseable timestamp. It is a basic fixture check, not comprehensive validation of every stored field.
- **VERIFIED:** `el()` in [view.js](../view.js) uses `document.createElement()` and assigns displayed strings with `textContent`; form values are assigned through control `.value`. A source search found no `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval()`, or `new Function` use in the JavaScript files inspected.
- **INFERRED:** These current text/value rendering paths do not interpret report text as HTML, reducing direct markup/script injection risk through those fields. This does not make the entire app immune to script injection; future rendering changes or third-party scripts could change the risk.
- **VERIFIED limitation:** No server-side validation exists because no application backend is present. Browser-side limits and checks can be bypassed by editing client code or local storage.

## 7. API and secret management

- **VERIFIED:** `suggestTriage()` in [ai.js](../ai.js) uses local functions from [rules.js](../rules.js); it does not call an external AI service. `readSeed()` in [store.js](../store.js) fetches only the relative sample file `./data/messages.json`.
- **VERIFIED:** No API keys, provider configuration, environment files, or external AI integration were found in the inspected app source and configuration-file listing. A credential-pattern scan of the app source/config files found no matches; no secret values are reproduced here.
- **UNKNOWN:** Whether credentials exist outside this project, in a developer's machine, browser, or an external service. That cannot be determined from repository files.
- **INFERRED recommendation:** If an AI provider is added, do not place a private API key in browser JavaScript or browser storage. The current repository contains no server component for protecting such a key.

## 8. Network and transport security

- **VERIFIED:** [README.md](../README.md) and [START-HERE.md](../START-HERE.md) document Python's static server bound to `127.0.0.1`. The app imports local modules and fetches its local JSON fixture; no external endpoint is present in the inspected source.
- **INFERRED:** The documented development server is intended for local access. Its documented URL uses HTTP, not HTTPS; it should not be treated as a secure production hosting setup.
- **UNKNOWN:** Whether the app is hosted elsewhere, and whether such hosting uses TLS, security headers, access controls, or a private network.
- **VERIFIED:** No deployment configuration, server/API configuration, or security-header configuration was found in the inspected project files.

## 9. Personal-data minimization and sample reports

- **VERIFIED:** The sample fixture contains reporter names and incident narratives, but is labelled sample data by the UI. No claim that these identities are synthetic is supported by repository evidence.
- **UNKNOWN:** Whether fixture records are fully fictional, anonymized, or approved for public sharing. Confirm this before publishing or sending the repository outside its intended audience.
- **INFERRED recommendation:** For demos, use synthetic or explicitly approved reports, avoid adding real student identifiers or sensitive details, and clear browser-local demo data before sharing a device.
- **VERIFIED:** The current AI code does not send reports to an external provider. If that changes, report text and location could become data sent to a third party; that behavior and any consent/retention policy are currently **UNKNOWN**.

## 10. Dependency and supply-chain risks

- **VERIFIED:** The project listing contains no JavaScript package manifest or lockfile and no third-party JavaScript dependency declaration. The app uses browser APIs and documents Python's standard-library static server.
- **INFERRED:** Current third-party package supply-chain exposure from project-managed JavaScript dependencies is low because none are declared. This does not assess the workstation, browser, Python installation, or future dependencies.
- **VERIFIED:** No dependency scanning, automated update, or CI workflow configuration was found in the inspected file listing.
- **UNKNOWN:** The provenance and patch status of software installed on developer machines.

## 11. Git and `.gitignore`

- **VERIFIED:** [`.gitignore`](../.gitignore) contains only `__pycache__/`; it does not ignore environment files or credential files.
- **VERIFIED:** No `.env` or provider credential file was found in the project listing or credential-pattern scan.
- **INFERRED:** If secrets or local configuration are introduced later, the current ignore rules would not by themselves prevent them from being committed. `.gitignore` is not a substitute for checking staged changes.
- **UNKNOWN:** Remote repository settings, branch protection, commit history, and whether a hosting platform scans commits. The current workspace was not identified as a Git repository, so those controls could not be inspected.

## 12. Threat model

Likelihood is a qualitative assessment for the current local demo, not a measured incident probability.

| Threat | Impact | Likelihood | Current evidence and mitigation |
| --- | --- | --- | --- |
| Someone selects or forges a staff demo role | Can view or alter demo triage/replies; real data would be exposed if used here. | High if the demo is shared; the picker is available to page users. | **VERIFIED:** Role selection and checks are client-side in [desk.js](../desk.js) and [store.js](../store.js). Keep the app demo-only; real use requires trusted server-side identity and authorization. |
| Browser profile/devtools or same-origin script reads local data | Disclosure or modification of reports, locations, replies, and triage. | Medium on a shared/unlocked device; depends on device access or script execution. | **VERIFIED:** Data is in `localStorage` in [store.js](../store.js). Do not treat it as secure storage; avoid real reports and clear test data on shared machines. |
| Sample data is published when it contains real personal information | Public disclosure of reporter identities or incident details. | **UNKNOWN:** Whether the fixture is synthetic is not documented. | Confirm provenance/approval; replace with synthetic or approved data before public release. |
| Malicious report text is rendered as executable markup | Script runs in the app origin and may read browser-local data. | Low for the inspected direct rendering paths; future code can introduce unsafe sinks. | **VERIFIED:** Current UI uses `textContent`/`.value`; no unsafe HTML/eval sinks were found in inspected JS. Preserve text rendering and review future sinks. |
| Plain-HTTP or public hosting exposes the demo | Traffic/data may be observable or the public sample/demo controls may be abused. | Low for the documented loopback setup; **UNKNOWN** for external hosting. | Use the documented loopback-only demo locally. Do not publish real data; production transport and access controls are not configured here. |
| Future AI integration exposes reports or an API key | Student report content could be disclosed; a browser key could be extracted and abused. | Not applicable to current code; **UNKNOWN** for any future provider. | No current AI call or key exists in the repo. Keep provider credentials out of browser code and decide data handling before sending reports externally. |
| Unreviewed dependency introduces malicious or vulnerable code | Could compromise the page and same-origin local data. | Low from declared app dependencies because none are present; future risk remains. | Review and minimize any dependencies added later; no supply-chain scan is configured. |

## 13. Prioritized security checklist for a six-hour hackathon

1. **Before sharing:** Confirm the sample names and narratives are synthetic or approved. Do not enter real student reports into the local demo.
2. **Keep the boundary clear:** Run only as the documented local demo; do not present the account picker or client-side role checks as authentication.
3. **Protect any future credentials:** Do not add a private AI key to browser JavaScript or `localStorage`. Decide whether report content may be sent to a provider before integrating one.
4. **Preserve safe rendering:** Continue using `textContent` and control `.value` for user-provided text; review any future HTML rendering carefully.
5. **Prevent accidental commits:** If local credentials/config are ever added, ignore them and check the staged diff before committing. Do not rely on `.gitignore` alone.
6. **Verify basic behavior:** Manually check student/staff flows and browser-storage failure behavior using synthetic data. This repo has no automated test suite or security test evidence.

## 14. Production-readiness gaps and explicit limitations

- **VERIFIED:** No production authentication, server-side authorization, backend persistence, secure storage, AI provider integration, TLS/deployment configuration, security headers, or automated security testing is present in the inspected repository.
- **INFERRED:** The client-only demo is unsuitable for real student/staff reports or production use without adding trusted server-side controls and an approved data-handling design.
- **UNKNOWN:** Hosting environment, actual user data in browsers, sample-data provenance, and external account/repository protections.
- This document is a source-based posture summary, not a penetration test, privacy/legal review, or certification. No production-readiness conclusion is made.
