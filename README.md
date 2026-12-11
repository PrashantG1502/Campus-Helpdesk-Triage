# Campus Helpdesk

Run the app from the project folder with Node.js and npm:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://127.0.0.1:5173/).

Run a production-build check with:

```powershell
npm run build
```

`supabase-client.js` provides one Supabase client for future integration. The current demo sign-in and localStorage behavior are unchanged, and the app does not connect to Supabase yet. When the client is first used, copy `.env.example` to `.env.local` and set the project URL and publishable/anon key. Never put a service-role or secret key in frontend code.

- Sign in as Aman or Sara to report a problem and check the desk's response.
- Sign in as Meghna to log a message on someone's behalf or work the requests list. Set the category and priority, pick a team, write a handoff, and set the status to Assigned. Save the triage. Replies are sent separately through the request.
- The demo account picker switches roles for the walkthrough. Sample requests load from `data/messages.json`, and new requests and updates are saved in this browser.

Read [START-HERE.md](START-HERE.md) for the assignment. Meghna keeps her shift notes in [DEVLOG.md](DEVLOG.md).