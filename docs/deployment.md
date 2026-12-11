# Campus Helpdesk Local Setup and Deployment

This guide describes the setup present in the repository. Recommendations for future hosting are explicitly marked; this project is not configured for production deployment.

## 1. Current prerequisites

- **VERIFIED:** Node.js and npm are required for Vite. The project was installed and built with Node.js `v24.21.0` and npm `11.19.0`.
- **VERIFIED:** A modern browser with JavaScript enabled, ES modules, `fetch`, `crypto.randomUUID()`, `<dialog>`, and browser storage support. The app uses these browser features in [index.html](../index.html), [desk.js](../desk.js), and [store.js](../store.js).
- **VERIFIED:** `package.json` declares Vite and `@supabase/supabase-js`; `package-lock.json` pins the installed dependency tree.
- **NOT CONFIGURED:** The Supabase client module exists but is not imported by the application. No authentication or database request is currently made, and no credentials are needed to run the existing demo.

## 2. Open and run locally in VS Code

1. In VS Code, open the project folder containing `package.json` and `index.html`:

   ```text
   D:\Projects\PS2\Synapse_Kit2
   ```

2. Open **Terminal → New Terminal**, move to that folder, and install the locked dependencies:

   ```powershell
   Set-Location 'D:\Projects\PS2\Synapse_Kit2'
   npm install
   ```

3. Start Vite:

   ```powershell
   npm run dev
   ```

4. Open the loopback URL printed by Vite (normally `http://127.0.0.1:5173/`).
5. To check a production build, run `npm run build`. To stop the dev server, focus its terminal and press **Ctrl+C**.

The static Python command in [START-HERE.md](../START-HERE.md) may still serve the current unconnected demo, but Vite is the supported command for resolving the installed npm modules when the Supabase client is integrated.

## 3. Project directory and development server

Run npm commands from the project root, `D:\Projects\PS2\Synapse_Kit2`, where [index.html](../index.html), [desk.js](../desk.js), [desk.css](../desk.css), `package.json`, and the `data` folder are located. The `dev` and `preview` scripts bind Vite to loopback (`127.0.0.1`). They are local development/demo servers, not production hosting solutions.

## 4. Port and reachability

- **VERIFIED:** Vite uses port `5173` by default. If that port is occupied, Vite may select another available port and prints the URL to use.
- **VERIFIED:** The scripts bind to `127.0.0.1`, limiting the documented dev server to the local machine. No public inbound port is configured by the project.
- To check reachability in PowerShell while the server is running:

  ```powershell
  Test-NetConnection 127.0.0.1 -Port 5173
  ```

  A successful check reports `TcpTestSucceeded : True`. Also open the URL printed by Vite and confirm the Campus Helpdesk page appears. The server terminal should log the browser's HTTP requests.

## 5. Configuration and environment

- **VERIFIED:** `.env.example` contains placeholder values for `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. No actual project URL or key is committed.
- **VERIFIED:** [`.gitignore`](../.gitignore) excludes `.env`, `.env.*` except `.env.example`, `node_modules/`, and Vite's `dist/` output, as well as `__pycache__/`.
- **NOT CONFIGURED in this repository:** No `.env.local` or production environment values are present. The client needs the Supabase project URL and publishable/anon key only when application code imports `supabase-client.js`.
- **UNKNOWN:** Dashboard email-auth settings and machine-level configuration not stored in this project.

## 6. External services and dependencies

- **VERIFIED:** Vite and `@supabase/supabase-js` are declared dependencies. The app currently has no Supabase Auth or database calls; its existing request data still comes from local files and browser storage.
- **VERIFIED:** `readSeed()` in [store.js](../store.js) fetches the relative local fixture `./data/messages.json`. `suggestTriage()` in [ai.js](../ai.js) calls local rules from [rules.js](../rules.js); it does not call an external AI service.
- **NOT CONFIGURED in the app:** No Supabase connection, authentication flow, AI provider, or other remote service is wired into the frontend. A Supabase project is reported by the project owner but was not independently inspected.

## 7. Offline behavior

- **VERIFIED:** The current app references local HTML, CSS, JavaScript modules, and `data/messages.json`; it makes no external API request. Vite serves the existing app locally. npm registry access is needed to install dependencies on a fresh machine.
- **VERIFIED limitation:** The local dev server must remain running for fresh page loads and asset/data requests. There is no service worker or offline asset cache in the project.
- **NOT YET TESTED:** The future Supabase client will require network access when imported and used.
- **INFERRED:** If the server stops after the page is loaded, the already-rendered page may remain visible, but reloads and new sample-data fetches will fail until the server is restarted.

## 8. Sample data and user changes

- **VERIFIED:** On startup, `desk.js` calls `readSeed()` in [store.js](../store.js), which fetches `data/messages.json`. The fixture contains 40 sample records.
- **VERIFIED:** New requests, reviews, and staff updates are stored in browser `localStorage` under `campus-helpdesk-workspace-v2`. The sample JSON remains static and is not modified.
- **VERIFIED:** The selected demo account ID is stored separately in `sessionStorage` under `campus-helpdesk-demo-account`.
- **VERIFIED:** A Supabase client module and project dependency are present, but no current application code imports the module or reads/writes Supabase data.
- **INFERRED limitation:** Browser-local changes are tied to the same browser profile and origin. They do not automatically synchronize between devices, browsers, or different browser profiles. The current app has no server persistence or application reset control.

## 9. Multi-user and multi-device limitations

**VERIFIED:** Different people using the same browser profile and origin will share that profile's `localStorage`; a staff demo account can see all locally available requests, while student filtering is client-side. Different profiles/devices have separate storage and do not share updates.

This is suitable only for a local walkthrough with sample/demo data. It is not a shared multi-user helpdesk. The demo account picker is not production authentication, and client-side filtering is not a privacy boundary.

## 10. Before public deployment

The following are **NOT CONFIGURED in the application** and must be addressed before public use with real reports:

- Frontend Supabase Auth integration and trusted server-side authorization for staff access.
- Integration of the reported Supabase tickets table with the app; the current request model also needs agreed storage for location, priority, team handoff, and reply history.
- HTTPS/TLS, appropriate security headers, and hosting access controls.
- Server-side validation and safe handling of report content.
- A data-retention, privacy, and incident-handling policy; verify sample data is synthetic or approved before publishing.
- Backups/recovery and operational monitoring appropriate to the chosen host.
- Automated checks and a documented release/deployment procedure.

No hosting platform, production URL, or deployment pipeline is configured in this repository. A Supabase project and `public.tickets` table are reported by the project owner; their actual settings have not been independently inspected.

## 11. Supabase configuration and future AI integration

**Current state (VERIFIED):** `supabase-client.js` expects `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. `.env.example` contains placeholders only, and the client module is not yet imported by the application. No Supabase connection or authentication has been tested.

Copy `.env.example` to `.env.local` only when connecting the client, then fill the project URL and publishable/anon key. These Vite variables are exposed to browser code; they must never contain a service-role or secret key. `.env.local` is ignored by Git.

**Future AI requirement (NOT CONFIGURED):** If a real AI provider is added, keep its private key in a trusted server-side environment or secret manager, not browser code or `localStorage`. Approve report-data handling before sending student content to a provider.

## 12. Pre-demo checklist

- [ ] Open the correct project root: `D:\Projects\PS2\Synapse_Kit2`.
- [ ] Confirm `node --version` and `npm --version` work.
- [ ] Confirm `index.html` and `data\messages.json` exist in the project root.
- [ ] Run `npm install`, then start `npm run dev` and leave the terminal running.
- [ ] Open the loopback URL printed by Vite (normally port 5173).
- [ ] Confirm JavaScript is enabled and sample requests load.
- [ ] Use only synthetic/demo information; remember that local changes persist in this browser profile.
- [ ] Sign out when finished. Sign-out removes the demo session key but does not clear locally saved requests/reviews.

## 13. Common startup recovery

- **`npm` command not found:** Node.js/npm is unavailable on the terminal's PATH. Verify the local Node.js setup.
- **Dependency install fails:** Run `npm install` from the project root and review the reported registry/network error. Do not copy secrets into the manifest.
- **Vite port is unavailable:** Use the URL Vite prints if it selects another port; ensure the terminal corresponds to this project's root directory.
- **Page shows a directory listing or missing files:** In PowerShell, check `Get-Location`, then `Test-Path .\index.html` and `Test-Path .\data\messages.json`. Change to the project root and restart the server.
- **Sample requests fail to load:** Ensure the server is running from the project root and use the HTTP URL, not `file://`. The app fetches the relative `data/messages.json`; a failed or invalid response is reported in the workspace after sign-in.
- **JavaScript does not start:** Confirm JavaScript is enabled and use a modern browser. The page's `<noscript>` message indicates when JavaScript is disabled.
- **Supabase client reports missing configuration:** The current demo does not use this module. If integrating it, create `.env.local` from `.env.example` with the project URL and publishable/anon key; never use a service-role key.
- **Sign-in or saves fail:** Browser storage may be unavailable or restricted. Use a normal browser profile with storage enabled. `localStorage` failures may appear as empty data or a generic save error.
- **Unexpected old demo requests appear:** Local requests/reviews remain in this browser profile. There is no app reset button. Do not clear browser storage unless the saved demo data can safely be discarded.

## 14. Deployment options — recommendations only

- **Demo-only recommendation:** A static host could serve the sample walkthrough, but the sample JSON and client-side demo controls would be accessible to visitors. Do not include real student data.
- **Real service recommendation:** Use a host that can run a backend for authentication, authorization, shared persistence, and any future AI calls; serve the browser app over HTTPS. This would require new infrastructure and code not present here.
- **NOT CONFIGURED:** No hosting provider, public URL, production backend integration, or AI provider is selected or configured in the app. Vite's dev server is for local development/demo use, not production hosting.
