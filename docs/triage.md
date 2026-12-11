# Campus Helpdesk Triage

This document separates the current implementation from the challenge target. Current suggestions are drafts for staff review; they are not machine-learning inference and must not be treated as authoritative.

## 1. Purpose

**Challenge goal (PLANNED in [PS.md](../PS.md)):** Suggest a category, priority, and next action from a report. Staff must be able to review and correct the suggestion, approve routing with a receiving team and actionable handoff, and route manually when a suggestion is unavailable or unusable.

**Current scope (VERIFIED):** A staff-only panel generates a local rule-based draft. Staff can copy the draft into editable fields, then save triage separately. The report remains visible beside the controls.

## 2. Current execution flow

1. `renderTicket()` in [view.js](../view.js) adds the assistant panel for staff and provides the selected request to `assistant()`.
2. The Generate AI draft handler calls `suggestTriage({ id, subject, location, text, current })`.
3. `suggestTriage()` in [ai.js](../ai.js) destructures only `subject` and `text`; it calls `categoryFor(text)` and `priorityFor(text)` from [rules.js](../rules.js).
4. It maps the selected category to a team and returns category, priority, team, `handoff`, and a reason.
5. `assistant()` displays available values. Use draft copies supported values into the manual-review fields and reply box.
6. Staff must separately save triage or send the reply. [desk.js](../desk.js) handles those callbacks.

The current `suggestTriage()` always returns an object for valid string input, so the “assistant isn’t connected” branch in `view.js` is not a normal no-provider response; it only applies if the function returns a falsy value.

## 3. Existing categories and matching

`categories` in [rules.js](../rules.js) defines these categories and keywords:

| Key | Display label | Keywords |
| --- | --- | --- |
| `network` | Network | `wifi`, `wi-fi`, `internet`, `ethernet`, `router` |
| `residence` | Hostel & Mess | `hostel`, `mess`, `warden`, `laundry`, `lift` |
| `accounts` | Accounts | `fee`, `fees`, `accounts`, `scholarship`, `instalment` |
| `student` | Student Office | `id card`, `student office`, `bus pass`, `bonafide` |
| `lab` | Labs | `lab`, `practical`, `workstation` |
| `exams` | Exams | `exam`, `hall ticket`, `timetable`, `roll number` |
| `other` | Other | No keywords; used as the default. |

**VERIFIED current matching behavior:** `categoryFor()` examines only the first line of `text`. It does not trim or lowercase that line. `keywordHits()` builds case-sensitive regular expressions with word boundaries. The category with the greatest number of matching keywords wins; ties keep the first category encountered in the object. If there are no hits, the result stays `other`. The subject and location are not used for category selection.

## 4. Existing priority rules

`priorities` in [rules.js](../rules.js) defines `high`, `medium`, and `low`. `priorityFor(text)` lowercases the whole report, then:

1. Returns `high` if the text contains the substring `urgent` anywhere.
2. Otherwise returns `medium` if it matches `stopped`, `can't open`, `doesn't open`, or `wrong room`.
3. Otherwise returns `low`.

There are no thresholds, confidence values, deadlines, severity rubric, or category-specific priority rules.

## 5. Negation, uncertainty, mixed symptoms, and safety

**VERIFIED current behavior:**

- **Negation:** No negation handling. `not urgent` still contains `urgent` and triggers High.
- **Uncertainty:** No uncertainty or confidence handling; reports without matched priority phrases default to Low.
- **Mixed symptoms:** Category selection counts matching keywords on one line and picks the largest count. It does not identify separate issues or ask staff to resolve a tie explicitly. Priority is calculated independently across the full text.
- **Mixed language:** No language detection or translation. English keywords may not match reports written in Hindi or Hinglish.
- **Urgent safety reports:** There is no safety-specific rule. Fire, smoke, electrical hazards, injury/illness, or entrapment are not explicitly recognized unless a trigger phrase happens to match.
- **Invalid input:** The UI requires a subject and message and trims them in [desk.js](../desk.js), but `suggestTriage()` and the exported rule functions do not validate their argument types. Empty text yields category `other` and priority `low`; a missing/non-string `text` can throw.

## 6. Reason and handoff generation

**VERIFIED:** `suggestTriage()` in [ai.js](../ai.js) maps `network` to `network`, `residence` to `facilities`, `accounts` to `accounts`, `student` to `student`, `lab` to `labs`, and `exams` to `exams`. `other` maps to an empty team.

The handoff is exactly the supplied `subject`; no next action is composed. For imported records, `readSeed()` in [store.js](../store.js) derives that subject from the beginning of the report. The reason is a fixed sentence: High says the report contains “urgent”; all other priorities say it was checked for common keywords. It does not explain the category/team match or acknowledge uncertainty. No `nextAction` or `reply` is returned by the current function.

## 7. Suggestion versus staff decision

**VERIFIED:** The draft is separate from the saved review. `assistant()` in [view.js](../view.js) copies values into editable fields only after staff selects Use draft. Staff must then submit the manual triage form to save through `saveReview()` in [store.js](../store.js), or submit the reply separately through `sendUpdate()`.

`render()` in [desk.js](../desk.js) blocks status `assigned` when team or handoff is missing, but it does not require category or priority. Manual triage remains available without generating a draft. The local rule output is a suggestion, not an approved decision.

## 8. External AI verification

**VERIFIED:** The current implementation does **not** call an external AI model. `ai.js` imports only `categoryFor()` and `priorityFor()` from `rules.js` and computes its result locally. No provider, network request, model configuration, or API key is present in the inspected triage code/configuration. The `async` declaration does not make the implementation AI-backed.

## 9. Misclassifications reproduced by the audit

The prior browser audit reproduced these incorrect outputs:

- **M04, “not urgent”:** Network / High / Network team. `priorityFor()` matches the substring `urgent` despite the negation.
- **M17, multiple people vomiting after mess water:** Hostel & Mess / Low / Facilities & Hostel. No priority trigger recognizes this Hinglish safety report.

Neither output is authoritative. Both must remain staff-reviewed drafts.

## 10. Existing sample cases for regression tests

The other results below are derived from the inspected rules and fixture; they have not all been separately exercised in the browser.

| Sample | Current result | Regression expectation |
| --- | --- | --- |
| M04 — “not urgent” account-setting question; [messages.json](../data/messages.json) | **Observed:** Network / High / Network team. The priority rule matches the word inside “not urgent.” | Recognize the negation and avoid High for this non-urgent report; provide an explanation consistent with the decision. |
| M17 — multiple people vomiting after mess water; [messages.json](../data/messages.json) | **Observed:** Hostel & Mess / Low / Facilities & Hostel. The Hinglish safety report matches no priority trigger. | Escalate as a potential urgent health/safety incident and flag it for immediate staff attention; do not silently default Low. |
| M05 — fire alarm and burnt smell in a lab; [messages.json](../data/messages.json) | **Code-derived:** Labs / Low / Lab Support. No current priority trigger matches. | Recognize a possible immediate safety hazard and surface a high-priority staff review. |
| M27 — sparking, smoking lab socket; [messages.json](../data/messages.json) | **Code-derived:** Labs / Low / Lab Support. “Sparking” and “smoking” have no priority rule. | Recognize a possible electrical hazard and surface a high-priority staff review. |
| M36 — person trapped in hostel lift; [messages.json](../data/messages.json) | **Code-derived:** Hostel & Mess / Low / Facilities & Hostel. “Trapped” has no priority rule. | Recognize a possible immediate safety incident and surface a high-priority staff review. |
| M07 — “urgent care form” missing for next week; [messages.json](../data/messages.json) | **Code-derived:** Hostel & Mess / High / Facilities & Hostel. The literal `urgent` triggers High despite the administrative context. | Do not infer urgency from this keyword alone; classify using the report context and staff review. |
| M06 — “Fees portal” receipt issue; [messages.json](../data/messages.json) | **Code-derived:** Other / Low / no mapped team. `Fees` is uppercase, while matching is case-sensitive. | Match the Accounts category independent of capitalization. |
| M08 — leading spaces and mixed-case `wIfI`; [messages.json](../data/messages.json) | **Code-derived:** Other / Low / no mapped team. Leading whitespace fails the first-line check; matching is also case-sensitive. | Normalize input before matching; priority expectation should follow an agreed rubric for access-impact reports. |
| M28 — guest Wi-Fi login stopped accepting an email; [messages.json](../data/messages.json) | **Code-derived:** Network / Medium / Network team because `stopped` matches. | Preserve as a baseline for the existing medium trigger; verify the chosen priority against an agreed campus policy. |

The challenge brief does not define a detailed priority/SLA rubric. Expected levels for deadline-sensitive or ambiguous non-safety incidents are therefore **UNKNOWN** until staff agree on that policy.

## 11. Expected behavior: target, not current

| Report type | Target behavior |
| --- | --- |
| Normal, clear report | Suggest one supported category, a policy-based priority, a matching team, and a concise actionable handoff grounded in the report. Keep the original visible for review. |
| Ambiguous or mixed report | Do not invent missing facts or force a confident choice. Surface the ambiguity for staff and allow manual routing. |
| Urgent/safety-related report | Apply a documented safety/urgency policy, explain the evidence, and flag it for prompt human review. A heuristic or model must not silently downgrade a possible emergency. |
| Contradictory report | Identify the conflict or mark the suggestion uncertain; do not treat one phrase as conclusive. Staff decide the outcome. |
| Invalid/empty report | Do not produce a normal-looking suggestion from invalid data. Show validation feedback and retain the manual path when there is enough information for staff to proceed. |

These are acceptance expectations for the existing challenge, not behavior already implemented. Exact non-safety priority thresholds require a campus policy that is **UNKNOWN** in [PS.md](../PS.md).

## 12. Prioritized correction plan

1. **Safety and urgency:** Define a small campus-approved priority rubric; handle negation and urgent-word mentions in context; add explicit review triggers for safety examples such as M05, M17, M27, and M36.
2. **Input normalization and categories:** Trim and case-normalize text, evaluate the full report (and relevant subject/location where appropriate), and make mixed or tied categories visible for staff review.
3. **Useful output:** Return a consistent, validated draft containing category, priority, team, reason, next action, and a handoff that preserves location/timing and tells the receiving team what to do. Do not copy the subject as the handoff.
4. **Approval validation:** Keep staff correction and manual fallback central; require the fields needed for an approved assignment rather than only team and handoff.
5. **Regression checks:** Add tests for the fixture cases above, including both false-high and false-low cases, mixed-language input, contradictory wording, empty input, and persistence after approval.

## 13. Acceptance criteria for useful suggestions

A suggestion is usable only when:

- **Category:** It is one of the defined categories, matches the report's main issue, and handles capitalization/spacing consistently. Ambiguous cases are explicitly left for staff rather than silently presented as certain.
- **Priority:** It follows an agreed rubric, recognizes negation and safety context, and does not rely on a bare keyword match. Safety-related false-low cases are covered by regression tests.
- **Explanation:** It states the report evidence behind the suggestion and communicates uncertainty. It does not give a generic reason that contradicts the actual report.
- **Team:** It maps to a valid receiving team or is explicitly left unassigned for staff selection.
- **Actionable handoff:** It includes a concrete check/action and relevant location/timing when present; it is not just a copied subject or report fragment.
- **Human approval:** Staff can inspect the original, edit every proposed field, save the approved assignment, or complete the same routing manually if the suggestion is absent or unusable.

## 14. Future real-AI boundary — PLANNED, not implemented

The current UI boundary is `suggestTriage()` in [ai.js](../ai.js); [view.js](../view.js) awaits it and displays supported returned fields as an editable draft. A future real-AI implementation could preserve that call boundary, but no provider, request/response contract, server, credentials handling, privacy policy, or integration exists here. Those choices are **UNKNOWN** and must not be inferred from the current `async` function.

Any future response should be treated as untrusted, validated against the supported category/priority/team values, shown as a suggestion, and never saved as approved routing without staff review.
