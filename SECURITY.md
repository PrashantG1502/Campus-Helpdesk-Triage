# Campus Helpdesk Security

This document separates implemented repository controls from manual Supabase/deployment setup.

## Architecture

- The browser application uses Supabase Auth and Postgres only when `supabase-config.js` contains a Supabase URL and publishable key.
- Supabase publishes a public project URL and publishable/anon key. The service-role key and database credentials must never enter browser source or this repository.
- Postgres Row Level Security (RLS) is defined in `supabase/migrations/202612110001_security.sql`. The frontend is a convenience layer, not an authorization boundary.
- Browser-local storage remains legacy demo persistence. It is not used as the production request store when Supabase is configured.

## Authentication and accounts

Implemented in the repository:

- Supabase-managed email/password authentication and secure password hashing.
- Student registration metadata for name and enrollment number.
- Student sign-in by enrollment number or college email.
- Staff/admin sign-in by college email.
- Email confirmation flow and reset-password email workflow.
- Password length minimum of 12 characters in the registration/update UI.
- Global sign-out and session invalidation after password changes.
- Generic reset-response text to reduce account enumeration.
- Supabase-native login throttling and rate limiting.
- Optional college-email-domain allowlist, inactive until domains are inserted by an authorized admin.

Manual setup required:

- Create the Supabase project and configure Site URL/Redirect URLs.
- Enable email confirmation and recovery templates.
- Set at least one real college email domain in `allowed_email_domains` if domain restrictions are required.
- Create staff/admin profiles and assign roles only through the admin-guarded database function/UI.
- Configure SMTP or use the approved provider settings.
- Decide password recovery expiry and email-template copy in Supabase Auth.

## Role authorization

- Student: own complaints, own updates, create complaints. The role cannot change its own role or department.
- Staff: authorized department or direct assignment, complaint triage, and authorized replies.
- Admin: user/profile and department management plus audit-log access.

RLS policies enforce these boundaries. Profile update triggers reject role/department changes by non-admin users.

## Database protection

Implemented:

- RLS on profiles, departments, complaints, updates, and audit logs.
- Student complaint ownership checks.
- Staff department/assignment checks.
- Admin-only profile, department, and audit policies.
- Input lengths and enum constraints on complaint data.
- Parameterized Supabase/Postgres queries through the Supabase client.
- No SQL string interpolation in application code.
- Legacy local demo data is separated from backend operations.

## Secret management

- Copy `supabase-config.example.js` to `supabase-config.js` and insert only the public Supabase URL and publishable/anon key.
- `.env`, `.env.*`, `.pem`, `.key`, `.p12`, `.supabase/`, and `supabase-config.js` are ignored.
- Use the deployment platform secret manager for build/runtime configuration; never expose or commit the service-role key.
- A publishable key is not a substitute for RLS.

## Transport and headers

`_headers` provides CSP, `X-Content-Type-Options`, HSTS, Referrer-Policy, Permissions-Policy, and origin isolation headers for static hosts that support Netlify-style headers.

Manual setup required:

- Serve production with HTTPS and redirect HTTP to HTTPS.
- Verify headers on the actual host/CDN; local `python -m http.server` does not add them.
- Tighten CSP to the exact Supabase hostname if CSP wildcarding is unacceptable.

## AI and privacy

- The current AI module is local keyword triage, not an external model.
- Suggestion output is validated against fixed categories and priorities.
- Suggestions are copied into editable fields and require staff review/save.
- The app has no automatic close or urgent-decision action.
- Future provider calls must run server-side; report text and identifiers must be minimized and provider retention reviewed before integration.
- API keys must remain in server-side secret management.

## Audit logging

Implemented database events include complaint changes, updates, profile changes, login success/failure, logout, reset requests, and password changes through guarded RPC/triggers.

Audit metadata is sanitized to remove password, token, API key, and secret fields. Audit logs are admin-read-only.

Manual setup required:

- Review provider-auth logs and Supabase logs separately.
- Add retention, alerting, and incident-review procedures in the deployment platform.
- Export or forward logs if required by campus policy.

## Vulnerability reporting

Report suspected vulnerabilities privately to the project maintainers and avoid including live credentials or personal complaint data. Include affected URL/module, reproduction steps, impact, and suggested remediation. Do not publish details until a fix is available.

## Testing procedures

Minimum checks before use:

1. Verify signup confirmation email and enrollment/profile creation.
2. Verify recovery email, expiry, single-use behavior, password change, and global sign-out.
3. Test login from each role and confirm unknown enrollment/email returns a generic failure.
4. Test student complaint isolation with two accounts.
5. Test staff access only for department/direct assignments.
6. Test direct database/API attempts as a student and staff; RLS must reject unauthorized operations.
7. Test role-change, department-change, and admin-only attempts.
8. Submit invalid categories/priorities/statuses and oversized text.
9. Test AI draft validation and confirm staff approval is required.
10. Inspect network requests and repository history for secrets, stack traces, and privileged credentials.
11. Verify HTTPS and response headers in a production environment.

## Known limits and remaining risks

- Supabase project values, SMTP, redirect URLs, role provisioning, department assignments, and college domains must be configured manually.
- The migration must be reviewed and deployed by an authorized database administrator.
- The static host must apply `_headers` or equivalent host configuration.
- Supabase Auth's provider defaults and email templates require project-specific review.
- Legacy localStorage demo behavior remains available in source; production deployment must not enable demo mode or use synthetic identities as real accounts.
- Sample data provenance and real-data approval remain a policy decision outside the repository.
