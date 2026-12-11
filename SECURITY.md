# Campus Helpdesk Security

This document describes security behavior that is supported by the current repository implementation. It does not claim that the project is production-ready or that live Supabase security has been tested.

Status meanings:

- **Implemented**: code or configuration exists in the repository.
- **Locally verified**: inspected or tested in the local workspace.
- **Live verified**: tested against a configured Supabase project or production host. None of the live Supabase/authentication claims in this document have live verification evidence.
- **Pending**: setup or validation still required outside the repository.

## 1. Security Overview

Campus Helpdesk has two storage/authentication paths:

- A legacy browser-only demo using `localStorage` and `sessionStorage`.
- An optional Supabase integration activated only when `CAMPUS_HELPDESK_CONFIG` contains a Supabase URL and publishable key.

The Supabase path is intended to provide:

- Supabase email/password authentication.
- Server-side identity from the authenticated Supabase user.
- PostgreSQL Row Level Security (RLS) for complaint and profile access.
- Database validation, triggers, and audit records.
- Separate frontend and database authorization rules.

The frontend does not enforce the real authorization boundary. RLS and database policies are the intended server-side protections. The browser application must not be treated as a security boundary.

## 2. Authentication

### Implemented code

- `auth.js` imports Supabase's browser client from jsDelivr only after a Supabase URL and publishable key are configured.
- `signInWithPassword()` is used for password authentication.
- Students may enter an enrollment number or a college email. Enrollment numbers are resolved through the `resolve_student_login_email` database function before password login.
- Staff and administrators enter a college email and password directly.
- `signUpStudent()` registers a name, enrollment number, and college email. It requires a password of at least 12 characters in the registration function.
- `getProfile()` reads the authenticated user's profile and rejects a session when `email_confirmed_at` is absent.
- `requestPasswordReset()` sends a Supabase recovery request to the supplied email and returns a generic UI message.
- `updatePassword()` exists in `auth.js` and rejects passwords shorter than 12 characters, updates the Supabase user, records an audit event, and signs out globally.
- `signOut()` attempts to log the logout event and calls Supabase global sign-out.
- The browser session is persisted and refreshed by the Supabase client configuration.
- Session restoration calls `getProfile()` and reopens the workspace only if an authenticated profile exists.

### Account verification and recovery

- Supabase email confirmation is required by `getProfile()`.
- The SQL trigger creates a student profile after Supabase Auth creates an auth user.
- `handle_new_user()` stores display name, enrollment number, and normalized college email from registration metadata.
- Optional active entries in `allowed_email_domains` restrict registration email domains.
- A password-reset UI is present and calls `resetPasswordForEmail()` using the current origin plus `?reset_password=1` as the redirect URL.
- The current UI does not include an explicit password-change form or process recovery-link state, even though `updatePassword()` exists in `auth.js`.
- Password-reset expiry, single-use behavior, email delivery, SMTP, and provider rate limits are provided or configured by Supabase and remain unverified without a live project.

### Pending authentication setup

- Create and configure a Supabase project.
- Configure Site URL and redirect URLs.
- Enable/verify email confirmation and password recovery templates.
- Configure approved SMTP settings.
- Configure any desired college email domains.
- Provision or promote staff/admin profiles.
- Complete and test the password-change UI after recovery redirect.

## 3. Role-Based Access Control

### Student

- The profile trigger creates users with the `student` role.
- Students may create complaints only when they match their authenticated identity and `auth_email_verified()` confirms the auth account email is verified.
- Students may read their own complaints and own complaint-update records.
- Student profiles are not authorized to change their role or department through the profile trigger.

### Staff

- Staff may read complaints assigned to their department or direct staff assignment.
- Staff may update matching authorized complaints and add complaint updates.
- The frontend additionally checks for `staff` or `admin` before triage/update operations.
- The staff-facing complaint-creation path is not fully implemented; `submitComplaint()` currently rejects any profile whose role is not `student`.

### Administrator

- Administrators receive `is_admin()` privileges.
- The migration provides admin access to profile and department management, admin complaint access, and admin audit-log reads.
- Profile role and department changes by non-admin users are rejected by `prevent_profile_escalation()`.

### Authorization enforcement

- Roles come from `public.profiles.role`, protected by RLS and database triggers.
- Frontend checks in `desk.js` and `backend.js` improve behavior but are not authorization controls.
- RLS policies in the migration enforce complaint ownership and staff department/direct-assignment access.
- Direct role changes are not considered student-controlled: profile RLS and trigger checks require admin status for role or department changes.
- RLS behavior has been reviewed statically; it has not been live-tested.

## 4. Database Security

### Tables

The migration defines:

- `departments`: campus departments and active status.
- `profiles`: auth identity, role, enrollment number, display name, college email, and department.
- `complaints`: report identity, ownership, text, category, priority, status, department, assignment, handoff, AI fields, and timestamps.
- `complaint_updates`: staff updates and their author.
- `audit_logs`: security and application events.
- `allowed_email_domains`: optional college-domain allowlist.

### RLS and policies

RLS is enabled on profiles, departments, complaints, complaint updates, audit logs, and allowed email domains.

- Students read complaints owned by their authenticated user ID.
- Staff read complaints in their department or assigned directly to them.
- Administrators receive broader complaint and administrative access.
- Students may insert a complaint only for themselves and only after email verification.
- Staff/admin triage updates require authorization for the complaint's department or direct assignment.
- Complaint updates are readable according to complaint ownership/department rules.
- Staff/admin update insertion requires an authorized complaint relationship.
- Audit logs are selectable only by administrators.

### Database functions and triggers

- `current_role()`, `is_admin()`, and `is_staff()` resolve authorization roles.
- `auth_email_verified()` checks confirmed auth email/phone state.
- `handle_new_user()` creates a default student profile after auth signup and optionally checks domain allowlisting.
- `prevent_profile_escalation()` blocks non-admin role and department changes.
- `touch_updated_at()` updates complaint timestamps.
- `audit_changes()` records complaint, update, and profile changes.
- `resolve_student_login_email()` performs server-side enrollment lookup for student login.
- `log_auth_event()` records approved login, logout, reset, and password-change event types while removing password/token/API-key/secret metadata fields.

The SQL migration has been inspected and has not been linted or executed against a live Supabase database in the reviewed environment.

## 5. Application Security

### Input validation

- Authentication registration validates display name, enrollment number, email, and minimum password length.
- Complaint subject/location/description values are length-limited in `backend.js`.
- The SQL schema validates subject, location, description, category, priority, status, handoff, and update lengths.
- Triage category, priority, status, and department lookups are checked before database updates.
- HTML fields provide required and length attributes, and JavaScript trims text before local or Supabase submissions.
- Frontend HTML/text uses `textContent` or form `.value` paths in the existing rendering code; no unsafe HTML sink is used in the inspected files.

### Error handling

- Supabase auth and database errors are surfaced as generic or explicit UI messages through `desk.js`.
- Password-reset UI responses are intentionally generic: the UI says a message was sent if an eligible account exists.
- Login failures return a generic “Invalid login details” message.
- The local demo catches browser storage failures and JSON loading failures with generic UI notices.
- Repository evidence does not include centralized stack-trace rendering or live production error monitoring.

### Frontend/backend separation

- Supabase operations are placed outside the DOM modules in `auth.js` and `backend.js`.
- `desk.js` remains responsible for UI state and events.
- The public Supabase publishable key is expected to be browser-visible.
- No service-role key, database password, private token, or private provider credential belongs in frontend source.

### Secret management

- `supabase-config.example.js` contains only empty configuration placeholders.
- Copy it to `supabase-config.js` locally and place only the public Supabase URL and publishable/anon key there.
- `.gitignore` excludes `.env`, `.env.*`, `*.pem`, `*.key`, `*.p12`, `.supabase/`, and `supabase-config.js`.
- `.env.example` is intentionally preserved and contains no real secret value.
- The `_headers` file is a static-host configuration artifact, not an active server header guarantee by itself.

### Security headers

`_headers` defines, for hosts that support this format:

- CSP for scripts, styles, images, connections, fonts, and Supabase endpoints.
- `X-Content-Type-Options: nosniff`.
- HSTS.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- Permissions Policy.
- Cross-origin isolation headers.
- `frame-ancestors 'none'` inside CSP.

These headers must be applied and verified by the production host. The local Python static server does not add them.

## 6. AI Security

- The current AI implementation is local keyword triage. It does not call an external model or AI API.
- `suggestTriage()` accepts only string subject/text inputs.
- `validateTriageSuggestion()` rejects unsupported categories/priorities and limits handoff/reply/reason text lengths.
- Team mapping is checked against the category-specific mapping.
- AI output is displayed as an editable draft and requires staff to save it manually.
- The app does not automatically close a complaint or independently classify an urgent complaint as a final decision.
- Complaint text is not sent to a third-party provider by the current code.
- There is no external AI provider API key to protect in the current implementation.

Limitations:

- Current rules are simple substring/regex logic and can misclassify text.
- Complaint input has not been protected with prompt-injection controls because no external prompt is present.
- If an external AI provider is added, it must run behind a trusted backend, minimize personal data, use server-side secret storage, and continue to require staff approval.
- AI output must remain untrusted until it is validated against server-side enums and staff approval.

## 7. Environment Setup

### Configure Supabase locally

1. Create a Supabase project through Supabase's approved project setup.
2. Copy `supabase-config.example.js` to `supabase-config.js`.
3. Set `supabaseUrl` and `supabasePublishableKey` to the project's public values only.
4. Do not place a service-role key in this file or any browser-loaded JavaScript.
5. Keep `supabase-config.js` ignored by Git.

The local file must follow this shape, with project-provided placeholder values:

```javascript
window.CAMPUS_HELPDESK_CONFIG = {
  supabaseUrl: "",
  supabasePublishableKey: "",
  demoMode: false,
};
```

### Deploy the SQL migration

1. Review `supabase/migrations/202612110001_security.sql` with a database administrator.
2. Apply the migration to the intended Supabase database using an approved migration workflow.
3. Verify all tables, enum values, functions, triggers, and RLS policies after deployment.
4. Confirm that no migration or deployment output contains service-role credentials in Git or application files.

### Configure Supabase Auth

1. Set the approved Site URL and redirect URLs, including the password-reset callback origin.
2. Enable the intended email-confirmation policy.
3. Configure password recovery templates and approved SMTP/provider settings.
4. Decide and document password recovery expiry and rate-limit settings.
5. Insert real allowed college domains into `allowed_email_domains` only if domain restrictions are required.
6. Create staff/admin profiles and assign roles through an authorized database/admin workflow.

No real credentials or keys should be added to this repository or documentation.

## 8. Security Testing

### Checks already executed

- Static inspection of auth, backend, UI, migration, ignore rules, headers, and AI code.
- JavaScript editor diagnostics for `desk.js`, `backend.js`, `auth.js`, and `ai.js`.
- HTML diagnostics for `index.html`.
- Local HTTP smoke test for the main page and JavaScript modules.
- Browser rendering check of the sign-in shell.
- Repository secret-pattern scan and staged credential checks.
- Git ignore check for environment/key/config patterns.
- Pure triage browser check for mixed-case and urgency behavior.

### Checks that passed

- JavaScript, backend, auth, AI, and HTML files had no reported editor syntax/diagnostic errors at inspection time.
- The main page and core modules returned HTTP `200` from the local static server.
- The browser loaded the updated sign-in interface.
- No real credential value was found in repository files.
- `.env`, key, and `supabase-config.js` patterns are ignored by Git.

### Checks that failed or were not available

- Supabase CLI was unavailable, so migration lint/deployment could not be performed.
- The repository did not contain live Supabase credentials or project configuration.
- Live database migration, RLS, authentication, and password-recovery behavior could not be tested.
- The local static server intentionally cannot verify production HSTS or CDN header application.

### Checks that remain untested

Manual live testing must cover:

1. Student registration, email confirmation, enrollment metadata, and profile creation.
2. Enrollment-number login and college-email login.
3. Staff/admin login and role assignment.
4. Failed login and login-rate-limit behavior.
5. Password reset email delivery, expiry, single-use behavior, password update, and global session invalidation.
6. Student complaint isolation across two accounts.
7. Staff access for department and direct-assignment cases.
8. Admin-only role, department, and audit-log operations.
9. Direct unauthorized database/API calls for student, staff, and unauthenticated roles.
10. Invalid category, priority, status, department, and oversized input values.
11. AI draft validation and staff-only approval/save behavior.
12. HTTPS redirect and actual response-header output on the production host.
13. Browser security against XSS sinks, although the inspected current rendering code uses text/value assignment.

## 9. Known Limitations

- Supabase project URL/key configuration is pending.
- The SQL migration is unexecuted and unlinted in this environment.
- Live RLS, account ownership, and staff department access are unverified.
- Live email confirmation, SMTP, reset expiry, single-use reset links, and rate limiting are unverified.
- The password-change UI is not connected to `updatePassword()` in the current page flow.
- Staff can log triage in the UI, but Supabase complaint creation currently rejects staff roles.
- Department/team key mappings may require alignment between frontend keys and database department names.
- Browser-local `localStorage` and `sessionStorage` demo data remain in source and must not be presented as real authentication or persistence.
- The `_headers` file is host-format-specific and will not automatically apply to every server.
- The current AI implementation is local keyword-based triage, not external AI, and does not provide prompt-injection defenses for a model API.
- Sample-data provenance and real student-data approval remain outside the repository implementation.
- No live audit retention, monitoring, or incident-alert integration is configured.

## 10. Security Maintenance

### Protect secrets

- Never add the Supabase service-role key, database password, private API key, reset token, or private access token to frontend files or Git.
- Keep `supabase-config.js` ignored and store non-public secrets in approved deployment platform secret management.
- Review staged changes and repository history before sharing or publishing changes.

### Review authorization changes

- Re-review RLS policies, profile triggers, profile role checks, and staff department/assignment logic whenever schema or role behavior changes.
- Treat frontend role checks as usability safeguards only.
- Test positive authorization and negative access cases for every role.
- Test privilege escalation attempts whenever roles or profile policies change.

### Review authentication changes

- Re-test signup, email confirmation, login, logout, session restoration, and password recovery.
- Preserve generic recovery/login responses where account enumeration is a concern.
- Review recovery redirect URLs and password/session invalidation behavior.
- Review Supabase Auth provider settings and SMTP configuration after infrastructure changes.

### Dependency and documentation maintenance

- Update the Supabase browser client only after reviewing compatibility and security advisories.
- Use pinned or reviewed CDN/package versions and avoid unnecessary frontend dependencies.
- Review CSP and security-header behavior whenever scripts, fonts, or service domains change.
- Update this document whenever authentication, RLS, audit, AI, or deployment behavior changes.
- Record locally verified and live verified testing separately; remove pending labels only after direct evidence exists.

## Vulnerability Reporting

Report suspected vulnerabilities privately to the project maintainers. Include affected file or endpoint, reproduction steps, impact, and remediation suggestions. Do not include real credentials, personal complaint data, reset tokens, or API keys. Do not publish a vulnerability until the issue has been reviewed and mitigated.
