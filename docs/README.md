# Campus Helpdesk Documentation Index

This index links to documentation files present in the repository. Source code is the authority for current behavior; challenge briefs and backlog notes describe goals, not proof that those goals are implemented.

## Documentation in `docs/`

| Relative path | Purpose | Intended reader | When to consult | Describes |
| --- | --- | --- | --- | --- |
| [`docs/README.md`](README.md) | Index of the project documentation and suggested reading order. | Everyone joining or reviewing the project. | Start here when you need to find the right reference. | Current document inventory. |
| [`docs/architecture.md`](architecture.md) | Explains the current architecture, module boundaries, data flow, startup, storage, and architectural limitations; separates proposed completion work. | Developers and reviewers. | Before changing modules or tracing how requests move through the app. | Both: current implementation and planned minimal changes. |
| [`docs/design.md`](design.md) | Inventories existing screens, roles, controls, visual behavior, accessibility considerations, and verified UI issues. | Developers, testers, and demo presenters. | Before adjusting or testing an existing interface. | Both: current UI and recommended minimal fixes. |
| [`docs/security.md`](security.md) | Records the current local-demo security posture, data exposure risks, threat model, and production-readiness gaps. | Developers, project leads, and anyone handling sample or real reports. | Before using non-synthetic data, sharing the app, or considering public hosting. | Both: current controls/limitations and recommended safeguards. |
| [`docs/triage.md`](triage.md) | Documents the actual rule-based triage flow, supported categories, priority behavior, reproduced issues, and target acceptance criteria. | Developers implementing triage and staff reviewing its outputs. | Before changing or evaluating category, priority, explanation, or handoff behavior. | Both: current rules and planned target behavior. |
| [`docs/workflows.md`](workflows.md) | Traces current startup, sign-in, student/staff views, submission, review, assignment, replies, status, and persistence paths. | Developers and manual testers. | Before testing an end-to-end workflow or changing its event handlers. | Current implementation, with gaps identified. |
| [`docs/deployment.md`](deployment.md) | Gives verified local setup instructions and distinguishes them from future hosting recommendations. | Developers preparing a local run or demo. | When opening the project in VS Code, troubleshooting startup, or assessing deployment prerequisites. | Both: current local setup and planned/not-configured deployment guidance. |
| [`docs/bug-fix-roadmap.md`](bug-fix-roadmap.md) | Prioritizes verified defects and open decisions, with owners, acceptance checks, a six-hour schedule, and scope boundaries. | The three-person hackathon team and project lead. | Before assigning fixes or planning the demo; update issue status only after acceptance checks pass. | Both: current findings and planned fixes. |

## Requested documents not present

These paths were requested as index targets but do not currently exist, so they are intentionally not linked as if they were available:

- `docs/data-model.md` — for existing data-source and storage details, consult [architecture.md](architecture.md) and [security.md](security.md).
- `docs/testing.md` — for current manual workflows and known verification gaps, consult [workflows.md](workflows.md), [triage.md](triage.md), and [bug-fix-roadmap.md](bug-fix-roadmap.md).

## Existing root documentation

| Relative path | Purpose | Intended reader | When to consult | Describes |
| --- | --- | --- | --- | --- |
| [`README.md`](../README.md) | Project introduction, documented local server command, demo roles, and basic walkthrough. | Anyone opening or running the starter. | For a quick orientation and first local run. | Current demo and its documented workflow. |
| [`START-HERE.md`](../START-HERE.md) | Onboarding instructions and links to the challenge materials and starter run command. | New team members. | At the beginning of project work. | Both: current starter setup and challenge context. |
| [`PS.md`](../PS.md) | Challenge brief and expected triage/review/assignment demonstration. | The implementation team and evaluators. | When deciding what the challenge requires. | Planned/required behavior; not evidence of implementation. |
| [`DEVLOG.md`](../DEVLOG.md) | Staff notes about current use and observed triage/handoff problems. | Developers and testers. | When reviewing reported defects and reproducing known cases. | Current observations and limitations. |
| [`IDEAS.md`](../IDEAS.md) | Backlog of possible future directions. | Project lead and team after existing requirements are addressed. | During later scope planning, not as a description of shipped behavior. | Planned ideas only. |

## Recommended reading order for a new team member

1. Read [START-HERE.md](../START-HERE.md), then [PS.md](../PS.md), to understand the starter and the challenge target.
2. Read [README.md](../README.md) and [deployment.md](deployment.md) to run the existing local demo. The Python static server is for local development/demo use, not production hosting.
3. Read [architecture.md](architecture.md) for the module map, then [workflows.md](workflows.md) to follow the current user paths.
4. Read [design.md](design.md) and [triage.md](triage.md) before working on the interface or suggestion logic.
5. Read [security.md](security.md) before entering or sharing any report data; the current sign-in and browser storage are demo-only.
6. Use [DEVLOG.md](../DEVLOG.md) and [bug-fix-roadmap.md](bug-fix-roadmap.md) to understand reported issues and planned work. Check [IDEAS.md](../IDEAS.md) only after existing requirements and defects are addressed.

**Status reminder:** The current triage implementation is local keyword rules, not a verified external AI integration. Roadmap items are planned work and remain open until their acceptance checks pass.
