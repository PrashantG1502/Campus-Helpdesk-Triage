# Campus Helpdesk Local Setup and Deployment

This guide describes the setup present in the repository. Recommendations for future hosting are explicitly marked; this project is not configured for production deployment.

## 1. Current prerequisites

- **VERIFIED:** Python 3 available as the `python` command, as documented in [START-HERE.md](../START-HERE.md).
- **VERIFIED:** A modern browser with JavaScript enabled, ES modules, `fetch`, `crypto.randomUUID()`, `<dialog>`, and browser storage support. The app uses these browser features in [index.html](../index.html), [desk.js](../desk.js), and [store.js](../store.js).
- **VERIFIED:** No JavaScript package installation is required; there is no package manifest or lockfile in the project.
- **NOT CONFIGURED:** No backend, database, external AI service, environment variables, or production hosting service is required or set up by this local demo.

## 2. Open and run locally in VS Code

1. In VS Code, choose **File → Open Folder…** and open the project folder containing `README.md` and `index.html`:

   ```text
   D:\Projects\PS2\Synapse_Kit2
   ```

2. Open **Terminal → New Terminal**. In PowerShell, move to that project folder and check Python:

   ```powershell
   Set-Location 'D:\Projects\PS2\Synapse_Kit2'
   python --version
   ```

3. Start the documented static server from that directory:

   ```powershell
   python -m http.server 8000 --bind 127.0.0.1
   ```

4. Leave the terminal running. Open the documented local URL in a browser:

   ```text
   http://127.0.0.1:8000/
   ```

5. To stop the server, focus its terminal and press **Ctrl+C**.

**VERIFIED:** The same command and URL appear in [README.md](../README.md) and [START-HERE.md](../START-HERE.md). The app should be served over HTTP rather than opened directly as a `file://` page because it loads JavaScript modules and fetches the JSON fixture.

## 3. Project directory and static server

The current working directory for the command must be the project root, `D:\Projects\PS2\Synapse_Kit2`, where [index.html](../index.html), [desk.js](../desk.js), [desk.css](../desk.css), and the `data` folder are located. The server serves files relative to the directory from which the command is run.

The documented server is Python's standard-library `http.server`, bound to loopback (`127.0.0.1`). **It is a local development/demo server, not a production hosting solution.**

## 4. Port and reachability

- **VERIFIED:** The documented command uses TCP port `8000`. The app itself has no hard-coded port; the port is selected by the server command.
- **VERIFIED:** The `127.0.0.1` bind limits the documented server to the local machine. No public inbound port is configured by the project.
- To check reachability in PowerShell while the server is running:

  ```powershell
  Test-NetConnection 127.0.0.1 -Port 8000
  ```

  A successful check reports `TcpTestSucceeded : True`. Also open `http://127.0.0.1:8000/` and confirm the Campus Helpdesk page appears. The server terminal should log the browser's HTTP requests.
- If port 8000 is occupied, stop the other local server from its terminal with Ctrl+C, or select an available port in the command and use that same port in the browser URL. No alternate port is preconfigured.

## 5. Configuration and environment

- **VERIFIED:** No `.env` file, runtime configuration file, package manifest, lockfile, or deployment manifest was found in the project listing.
- **VERIFIED:** [`.gitignore`](../.gitignore) ignores only `__pycache__/`.
- **NOT CONFIGURED:** There are no application-specific environment variables, API keys, hostnames, or server settings in the repository.
- **UNKNOWN:** Any machine-level Python configuration or external hosting configuration not stored in this project.

## 6. External services and dependencies

- **VERIFIED:** The app uses browser APIs and Python's standard-library static server. No third-party JavaScript dependency is declared.
- **VERIFIED:** `readSeed()` in [store.js](../store.js) fetches the relative local fixture `./data/messages.json`. `suggestTriage()` in [ai.js](../ai.js) calls local rules from [rules.js](../rules.js); it does not call an external AI service.
- **NOT CONFIGURED:** No hosted database, authentication provider, AI model provider, or other application service.

## 7. Offline behavior

- **VERIFIED:** The source references local HTML, CSS, JavaScript modules, and `data/messages.json`; no external API endpoint is used by the current app. Internet access is not required for normal local demo use once Python and a browser are available.
- **VERIFIED limitation:** The local static server must remain running for fresh page loads and asset/data requests. There is no service worker or offline asset cache in the project.
- **INFERRED:** If the server stops after the page is loaded, the already-rendered page may remain visible, but reloads and new sample-data fetches will fail until the server is restarted.

## 8. Sample data and user changes

- **VERIFIED:** On startup, `desk.js` calls `readSeed()` in [store.js](../store.js), which fetches `data/messages.json`. The fixture contains 40 sample records.
- **VERIFIED:** New requests, reviews, and staff updates are stored in browser `localStorage` under `campus-helpdesk-workspace-v2`. The sample JSON remains static and is not modified.
- **VERIFIED:** The selected demo account ID is stored separately in `sessionStorage` under `campus-helpdesk-demo-account`.
- **INFERRED limitation:** Browser-local changes are tied to the same browser profile and origin. They do not automatically synchronize between devices, browsers, or different browser profiles. The current app has no server persistence or application reset control.

## 9. Multi-user and multi-device limitations

**VERIFIED:** Different people using the same browser profile and origin will share that profile's `localStorage`; a staff demo account can see all locally available requests, while student filtering is client-side. Different profiles/devices have separate storage and do not share updates.

This is suitable only for a local walkthrough with sample/demo data. It is not a shared multi-user helpdesk. The demo account picker is not production authentication, and client-side filtering is not a privacy boundary.

## 10. Before public deployment

The following are **NOT CONFIGURED** and must be addressed before public use with real reports:

- Real user authentication and server-side authorization for staff and student request ownership.
- A backend and persistence model for shared requests, triage, and updates.
- HTTPS/TLS, appropriate security headers, and hosting access controls.
- Server-side validation and safe handling of report content.
- A data-retention, privacy, and incident-handling policy; verify sample data is synthetic or approved before publishing.
- Backups/recovery and operational monitoring appropriate to the chosen host.
- Automated checks and a documented release/deployment procedure.

No hosting platform, production URL, server, or deployment pipeline is configured in this repository.

## 11. API keys and future AI integration

**Current state (VERIFIED):** There is no external AI integration and no API key configuration.

**Future requirement (NOT CONFIGURED):** If a real AI provider is added, do not place a private key in browser JavaScript, HTML, or `localStorage`. Keep credentials in server-side environment configuration or a host's secret manager, exclude local secret files from version control, and avoid sending student report content until data handling and provider policy are approved. This repository currently has no backend/service component to hold such credentials; no provider or implementation is selected.

## 12. Pre-demo checklist

- [ ] Open the correct project root: `D:\Projects\PS2\Synapse_Kit2`.
- [ ] Confirm `python --version` reports Python 3.
- [ ] Confirm `index.html` and `data\messages.json` exist in the project root.
- [ ] Start the documented server and leave its terminal running.
- [ ] Confirm port 8000 is reachable and the browser opens the documented URL.
- [ ] Confirm JavaScript is enabled and sample requests load.
- [ ] Use only synthetic/demo information; remember that local changes persist in this browser profile.
- [ ] Sign out when finished. Sign-out removes the demo session key but does not clear locally saved requests/reviews.

## 13. Common startup recovery

- **`python` command not found:** Python 3 is not available on the terminal's PATH. Verify the local Python setup; no project package installation is required.
- **Port 8000 is already in use:** Stop the other server from its terminal with Ctrl+C, or run this server on an available port and open the matching URL. Ensure the terminal corresponds to this project's root directory.
- **Page shows a directory listing or missing files:** In PowerShell, check `Get-Location`, then `Test-Path .\index.html` and `Test-Path .\data\messages.json`. Change to the project root and restart the server.
- **Sample requests fail to load:** Ensure the server is running from the project root and use the HTTP URL, not `file://`. The app fetches the relative `data/messages.json`; a failed or invalid response is reported in the workspace after sign-in.
- **JavaScript does not start:** Confirm JavaScript is enabled and use a modern browser. The page's `<noscript>` message indicates when JavaScript is disabled.
- **Sign-in or saves fail:** Browser storage may be unavailable or restricted. Use a normal browser profile with storage enabled. `localStorage` failures may appear as empty data or a generic save error.
- **Unexpected old demo requests appear:** Local requests/reviews remain in this browser profile. There is no app reset button. Do not clear browser storage unless the saved demo data can safely be discarded.

## 14. Deployment options — recommendations only

- **Demo-only recommendation:** A static host could serve the files for a public sample walkthrough, but the sample JSON and client-side demo controls would be accessible to visitors. Do not include real student data.
- **Real service recommendation:** Use a host that can run a backend for authentication, authorization, shared persistence, and any future AI calls; serve the browser app over HTTPS. This would require new infrastructure and code not present here.
- **NOT CONFIGURED:** No hosting provider, public URL, backend, database, or AI provider is selected or configured. The Python `http.server` command above is only for local development/demo use.
