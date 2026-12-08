# Varonika: Complete Guide

Varonika is a personal life manager that runs in the browser and installs like an app. This guide covers what it does, how to install it, how to connect each service, where your data lives, and what is not finished. Nothing in this project has been tested end to end yet, so follow the testing checklist in section 8 before relying on it.

## 1. What it does

**Daily core**
- Home dashboard: greeting, daily progress, task/habit/goal stats, priorities, upcoming items, quick notes, spoken daily briefing. Widgets can be hidden and reordered.
- Tasks: priority, due dates, subtasks, repeating tasks, reminders, place reminders, today/upcoming/done views.
- Calendar: month view, day agenda, year agenda, repeating events.
- Notes: rich text, folders, tags, pin, archive, autosave, version history, attachments, convert a note to a task.
- Journal: daily entries, mood, highlight, gratitude, streak, plus encrypted private entries.
- Habits: preset or custom trackers, daily targets, streaks, 14-day strip.
- Goals: milestones as linked tasks, progress from completed tasks.
- Timetable: repeating time blocks with planned vs actual minutes.
- Library: links, references, saved items, contacts.
- Birthdays: name, birth date (year optional), relationship, gift ideas, countdown and the age they turn, reminders 0, 1, 3 or 7 days before (while the app is open), a Home card for the next 14 days, shown on the calendar day, and voice commands ("whose birthday is coming", "when is Ravi's birthday", "add birthday for Ravi on 12 March 1995").
- Connected data: any item can link to any other; universal search across everything; universal capture (+ button) with date and time recognition and a confirm step.

**Body and money**
- Workout: templates, sets (reps and kg), heaviest weight per exercise, weekly plan, volume and streak.
- Diet: food log by meal with calories and macros, quick-add favourites, optional food database lookup, 7-day chart, targets you set yourself.
- Weight: log and trend line.
- Money: expenses by category against a monthly budget.
- Weekly review: tasks, workouts, average calories, spending, weight change, suggestions.

**Learning and travel**
- Study: flashcards with spaced repetition, exam countdown.
- Travel: trips, packing checklist, itinerary notes, add to calendar.

**Assistant**
- Private mode (default): runs on your device. Answers about today and tomorrow, 7-day summary, unfinished tasks, neglected goals, schedule clashes, finding notes, turning note bullet points into tasks.
- Voice: talk button, optional wake word (default "varonika"), spoken replies, confirm-before-saving for every change, timers, "plan my day", event alerts 10 minutes before.
- Memory: "remember that ...", "what do you remember", "forget everything".
- Smart mode (optional, paid usage): open-ended questions, receipt scanning, note scanning.

**Phone and laptop**
- Installable app (works offline for the app itself), share-to-Varonika, home-screen shortcuts, system notifications, icon badge, .ics import and export, contact picker (Android Chrome), clipboard capture, backup folder on laptops, screen lock with PIN.

**Integrations**
- Google Calendar (two-way), Google Tasks (two-way), Google Drive (recent files as links).
- Outlook calendar (import, optional export of new events).
- Firebase login and cloud sync across devices.
- Push reminders when the app is closed (needs paid Firebase plan).

## 2. What is in the folder

| File | Purpose |
|---|---|
| index.html | The app and its design |
| sync.js | Google login and Firestore sync |
| assistant.js, jarvis.js | Assistant, voice, actions |
| google.js, outlook.js | Calendar, Tasks, Drive, Outlook |
| device.js | Install, sharing, badge, ICS, contacts, backup folder |
| health.js | Workout, diet, weight, money, weekly review |
| extras.js | Lock, private journal, memory, study, travel, scanning |
| birthdays.js | Birthdays section |
| push.js, functions/ | Closed-app reminders |
| api/ai.js | Server function for Smart mode |
| sw.js, manifest.webmanifest, icons | Installable app and offline files |
| firebase-config.js, integrations-config.js, .env.example | Your settings |
| firestore.rules, firebase.json | Database security rules |
| vercel.json, package.json, capacitor.config.json | Hosting and optional native wrapper |

(`life-os-schema.sql`, if you have it from earlier, was a Supabase draft and is not used.)

## 3. Install, in this order

**Step A: try it locally (no accounts needed)**
1. Install Node.js from nodejs.org.
2. Open a terminal in the `varonika` folder and run `npx serve .`
3. Open the address it prints. Everything works on this device only. Do not open index.html by double-clicking.

**Step B: put it online with Vercel (free)**
1. Create a GitHub repository and upload the contents of the folder.
2. On vercel.com choose Add New > Project, import the repository, set Framework Preset to "Other", leave build command and output directory empty, and deploy.
3. Note your address, for example `https://your-app.vercel.app`. You need it in the steps below.

**Step C: login and sync with Firebase (free plan)**
1. console.firebase.google.com > Add project.
2. Authentication > Get started > enable Google.
3. Firestore Database > Create database.
4. Firestore > Rules > paste the contents of `firestore.rules` > Publish.
5. Project settings > Your apps > Web app > copy the config into `firebase-config.js`.
6. Authentication > Settings > Authorized domains > add `localhost` and your Vercel domain.
7. Redeploy. Open Settings & data > Account & sync > Sign in with Google.

**Step D: Google Calendar, Tasks, Drive**
1. console.cloud.google.com > use your Firebase project.
2. Enable Google Calendar API, Google Tasks API, Google Drive API.
3. OAuth consent screen > External > fill in name and email, leave in Testing, add your own Google account under Test users.
4. Credentials > Create OAuth client ID > Web application. Authorized JavaScript origins: `http://localhost:3000` and your Vercel address.
5. Paste the client ID into `GOOGLE_CLIENT_ID` in `integrations-config.js`, redeploy.
6. Settings & data > Google > choose features > Connect Google. Google will warn the app is unverified; that is expected for a personal app.

**Step E: Outlook calendar (optional)**
1. portal.azure.com > Microsoft Entra ID > App registrations > New registration, accounts "any organizational directory and personal Microsoft accounts".
2. Add redirect URI of type Single-page application: your address with a trailing slash, for example `https://your-app.vercel.app/` (plus `http://localhost:3000/`).
3. API permissions > Microsoft Graph > Delegated > Calendars.ReadWrite and User.Read.
4. Paste the Application (client) ID into `MS_CLIENT_ID` in `integrations-config.js`, redeploy, then Settings & data > Outlook > Connect.

**Step F: Smart mode and scanning (optional, costs money per use)**
1. Create an API key at console.anthropic.com and set a spending limit there.
2. In Vercel > Settings > Environment Variables add `ANTHROPIC_API_KEY` and `FIREBASE_API_KEY` (the `apiKey` from `firebase-config.js`). Optional: `AI_MODEL`. Redeploy.
3. In the app: sign in, then Settings & data > AI assistant > Enable Smart mode. Journal entries stay excluded unless you also tick the journal option. Private encrypted entries are never readable by the AI.

**Step G: push reminders when the app is closed (optional, paid Firebase plan)**
1. Upgrade the Firebase project to Blaze (needs a billing card; add a budget alert).
2. Project settings > Cloud Messaging > Web Push certificates > Generate key pair > paste into `vapidKey` in `firebase-config.js`.
3. `npm i -g firebase-tools`, `firebase login`, `firebase use --add`, then `cd functions && npm install && cd ..` and `firebase deploy --only functions,firestore:rules`.
4. Redeploy the site. On each device: Settings & data > Push reminders > Turn on. iPhone needs the installed app and iOS 16.4 or later.

**Step H: install on your phone and laptop**
- Android or desktop Chrome/Edge: open your Vercel address and use Install app (in the browser menu or Settings & data > Phone & laptop).
- iPhone: open in Safari > Share > Add to Home Screen.

## 4. Configuration values

| Where | Value | Needed for |
|---|---|---|
| firebase-config.js | Firebase web config (6 fields) | Login and sync |
| firebase-config.js | vapidKey | Push reminders |
| integrations-config.js | GOOGLE_CLIENT_ID | Google features |
| integrations-config.js | MS_CLIENT_ID | Outlook |
| Vercel environment | ANTHROPIC_API_KEY, FIREBASE_API_KEY, optional AI_MODEL | Smart mode, scanning |

The web config values and client IDs are not secrets. API keys are secrets and belong only in Vercel environment variables, never in the code files.

## 5. Where your data lives

- **On the device:** everything is kept in the browser's local storage first, so the app works offline. The backup-folder handle is in IndexedDB. Microsoft sign-in tokens are in local storage. Google access tokens are kept in memory only.
- **In the cloud (after sign-in):** each item is a document under `users/{your id}/items`, with habit logs, widget layout, theme and name under `users/{your id}/meta`. Rules let only you read or write your own documents.
- **Reminder queue:** push reminders are copied to a top-level `reminders` collection (only your own can be created) and deleted after sending.
- **Does NOT sync between devices:** attachments, PIN lock, assistant memories, AI/Google/Outlook/device settings, diet targets, food favourites, workout templates and weekly plan, budget and currency, and the private-journal vault. For the vault: private entries sync as scrambled text, but the unlock details stay on the device that created them. To read them elsewhere, use Settings & data > Export JSON on the first device and Import JSON on the other.
- **Export and backup:** Export JSON (everything), Export calendar .ics, and the laptop backup folder.
- **Delete everything:** Settings & data > Delete all data clears this device. To remove cloud data, delete your user under Firebase Authentication and the `users/{id}` data in Firestore.

## 6. Privacy summary

- Private mode and all tracking stay on your device and your own Firebase project.
- Voice: Chrome and Edge send microphone audio to their speech services to turn it into text. Wake-word mode keeps the microphone on while the page is open.
- Smart mode sends up to 200 recent items (note text cut to 300 characters), your saved memories, and your question to the Anthropic API through your own server function. Scans send the photo. Both ask your permission first. Journal text is excluded unless you opt in.
- The food lookup contacts Open Food Facts when you search.
- The screen lock hides the app but does not encrypt local data. Only private journal entries are encrypted (AES-GCM, key from your passphrase; a forgotten passphrase cannot be recovered).

## 7. Costs

- Vercel hobby plan, Firebase free plan (login, database, hosting of data), Google Calendar/Tasks/Drive and Microsoft Graph for personal use: free.
- Smart mode and scanning: pay-per-use with Anthropic.
- Push reminders: need the Firebase Blaze plan; a personal app normally stays within the free monthly quota, but check Google's current pricing.

## 8. Testing checklist (do this once after deploying)

1. Open the site on your laptop, add a task, a note and an event. Reload; they should remain.
2. Sign in with Google. Open the site on your phone, sign in, and confirm the items appear. Edit on one, check the other.
3. Install the app on both devices. Turn airplane mode on and open it.
4. Connect Google. Add an event in Google Calendar and tap Sync now; add one in Varonika and check Google.
5. Say "add task test voice tomorrow 5 pm" (Chrome), confirm, and check Tasks.
6. Log a meal, a workout, an expense; run the weekly review.
7. Set a PIN, switch tabs for over a minute, and confirm it locks. Write and reopen a private journal entry.
8. If configured: Smart mode question, receipt scan, Outlook sync, push reminder with the app closed.

## 9. Troubleshooting

- Sign-in popup fails with "unauthorized domain": add the domain under Firebase Authentication > Authorized domains.
- "Missing or insufficient permissions": publish `firestore.rules`.
- Google "access blocked": add your account as a test user, and check the origin matches your address exactly.
- Outlook redirect error: the redirect URI must be the exact address with the trailing slash, registered as Single-page application.
- Smart mode says "not configured": add the two environment variables in Vercel and redeploy.
- Microphone does nothing: use Chrome, Edge or Safari and allow microphone access; Firefox is not supported.
- Old version still showing after an update: close all tabs of the app and reload, or clear site data.
- Push does nothing: confirm the Blaze plan, `vapidKey`, deployed function, and that the device shows "On".

## 10. Limits and what is not built

- A website cannot read your phone's built-in calendar, reminders, photos or contacts directly, cannot run when closed (apart from push), and cannot control other apps. A native wrapper (Capacitor config included, untested) is the route for that.
- Google Photos cannot be connected (Google removed library access for apps).
- Google and Outlook sync only while the app is open, and Outlook edits made in Varonika do not go back to existing Outlook events.
- Not built: email-to-task, shared lists with other people, Apple Calendar sync (use .ics import), Notion/Todoist import, finance beyond simple expenses, health-app imports.
- Diet and workout tools are trackers, not medical advice. Targets are numbers you choose; check with a doctor or registered dietitian for personal goals.
- Everything was written without running it against real accounts, so expect to fix small bugs during the first test.
