# Varonika

A personal life manager: notes, tasks, calendar, journal, habits, goals, timetable and library, all linked together, with universal capture and search. Static site (no build step) with optional Firebase login and sync.

## Files
- `index.html` The whole app (vanilla JS, no build step).
- `sync.js` Firebase Google sign-in and Firestore sync with offline cache.
- `firebase-config.js` Your Firebase web config (fill this in).
- `firestore.rules` Security rules: users can only access their own data.
- `vercel.json` Vercel config and security headers.

## 1. Run locally
    npm start        # or: npx serve .
Open the printed URL. Without Firebase config the app works fully on this device only.

## 2. Set up Firebase
1. console.firebase.google.com > Add project.
2. Build > Authentication > Get started > enable **Google**.
3. Build > Firestore Database > Create database (production mode).
4. Firestore > Rules tab > paste `firestore.rules` > Publish.
5. Project settings > Your apps > Web (</>) > copy the config into `firebase-config.js`.
6. Authentication > Settings > Authorized domains > add `localhost` and your Vercel domain (for example `your-app.vercel.app`, plus any custom domain).

## 3. Deploy to Vercel
1. Push this folder to a GitHub repository.
2. vercel.com > Add New > Project > import the repo.
3. Framework Preset: **Other**. Leave build command and output directory empty. Deploy.
4. Add the resulting domain to Firebase authorized domains (step 2.6), then sign in from Settings & data.
Or from a terminal: `npx vercel --prod`.

## How sync works
- Each item is one Firestore document at `users/{uid}/items/{id}`; habit logs, widget layout and theme are at `users/{uid}/meta/state`.
- Edits save locally first, then sync about a second later. Firestore caches data offline and uploads when you reconnect.
- On first sign-in, items on the cloud win for matching ids, and items that exist only on this device are uploaded.
- Conflicts: last write wins per item (and for habit-log days the merged result is kept).
- Attachments stay on the device only, because Firestore documents are limited to 1 MB. Cloud file storage needs Firebase Storage (Blaze plan) and is not built yet.

## Status
Working: all modules, capture with date parsing, linking, search, rich-text notes with history, attachments (local), year agenda, JSON export/import, .ics export, in-page reminders, Google sign-in and sync (once configured).
Not built: Google/Outlook/device calendar sync, push reminders when the app is closed (needs Cloud Functions on the Blaze plan), AI assistant, location reminders.

## Privacy and deletion
Your data is yours alone under the rules above. To delete cloud data, remove your user in Firebase Authentication and delete `users/{uid}` in Firestore. The app has no AI calls, so nothing is sent to AI services.

## AI assistant
Open **Assistant** in the sidebar (or More on mobile).

**Private mode (default, free):** answers are computed on your device with no AI service. It handles: what is planned today/tomorrow, 7-day summary, unfinished and overdue tasks, neglected goals, schedule clashes, finding notes by keywords, and turning checklist or bullet lines in recent notes into tasks (you confirm first).

**Smart mode (optional, paid usage):** open-ended questions go through `api/ai.js` to the Anthropic API. This costs money per request and is off until you set it up:
1. Get an API key at console.anthropic.com.
2. In Vercel > Project > Settings > Environment Variables add `ANTHROPIC_API_KEY` and `FIREBASE_API_KEY` (the `apiKey` value from `firebase-config.js`). Optionally `AI_MODEL`. Redeploy.
3. In the app, sign in, then Settings & data > AI assistant > Enable Smart mode (a confirmation explains what is sent).

Privacy: the key never reaches the browser; only signed-in users can call the function (30 requests per hour per user, best effort); journal entries are never sent unless you tick the separate journal option; note text is cut to 300 characters; the 200 most recent items are sent per question.
Smart mode does not change your data. Creating tasks always goes through the on-device confirm step.

## Google integration (Calendar, Tasks, Drive)
What it does, once connected, while the app is open:
- **Calendar (two-way):** events from -7 to +90 days come in as events. Events and dated items you create in Varonika are created in Google Calendar, and edits and deletes are sent back.
- **Tasks (two-way):** your default Google Tasks list syncs both ways, including done status and due dates (Google keeps the date only, not the time).
- **Drive (import only):** your 25 most recently changed files appear in the Library as links.
- It syncs when you tap **Sync now**, when the app opens, and every 5 minutes while it is open and authorized. It cannot sync while the app is closed (that needs a server and Google refresh tokens).
- If an item changed on both sides, the Google version wins.

**Google Photos is not possible:** since March 2025 Google no longer lets apps read your photo library. Only a "pick photos" flow exists, which is not built.

### Setup (about 10 minutes, free)
1. console.cloud.google.com > create or reuse a project (the Firebase project works).
2. APIs & Services > Library > enable **Google Calendar API**, **Google Tasks API**, **Google Drive API**.
3. OAuth consent screen > External > fill in the app name and your email. Leave it in **Testing** and add your own Google account under Test users. (Google shows an "unverified app" warning for you; that is expected for a personal app.)
4. Credentials > Create credentials > OAuth client ID > Web application. Under Authorized JavaScript origins add `http://localhost:3000` and your Vercel URL (for example `https://your-app.vercel.app`).
5. Copy the client ID into `integrations-config.js`, redeploy, open Settings & data > Google > Connect Google.

Notes: access tokens last about an hour and are kept in memory only, so after a while you may see a quick Google popup when syncing. Recurring events arrive as separate events for each date. In Testing mode Google may ask you to re-consent every 7 days. On a phone, open your Vercel URL and use "Add to Home Screen".

## Voice assistant (JARVIS-style)
Open **Assistant**, tap **Talk** (or the 🎙 button on any screen), or turn on **Wake word** and say the wake word (default "varonika"; change it in Settings & data > Voice, for example to "jarvis").
- **Ask:** "brief me", "what's next", "what do I have tomorrow", "which goals have I neglected", "any schedule conflicts".
- **Act (always asks you to confirm first):** "add task finish assignment Friday 6 PM", "add event team meeting tomorrow 3 pm", "note: project idea ...", "mark report as done", "log 2 water", "plan my day".
- **Instant:** "open tasks", "what time is it", "set a 25 minute focus timer".
- Say "confirm" or "cancel" (in wake-word mode), or tap the buttons.
- The Home screen has a spoken **Daily briefing**, and you get a spoken and on-screen alert 10 minutes before an event while the app is open.

Notes: voice input uses your browser's speech recognition (Chrome, Edge, Safari; not Firefox). Chrome sends audio to Google's speech service for transcription. Wake-word listening only works while the page is open and the browser shows the mic indicator. Spoken replies work after you have interacted with the page once.

## Phone and laptop features
Open Settings & data > **Phone & laptop**.
- **Install:** Chrome/Edge show an Install button; on iPhone use Share > Add to Home Screen. Installed, Varonika opens like an app and works offline (the app files are cached; Google and AI features need internet).
- **Share to Varonika (Android and desktop Chrome, installed app):** from any app choose Share > Varonika. Links go to the Library, text becomes a note, after you confirm.
- **Home-screen shortcuts:** long-press the icon for Quick capture and Talk to Varonika.
- **Notifications:** allow them once; reminders and event alerts show as system notifications while the app is open or running in the background. iPhone needs the installed app and iOS 16.4+.
- **App icon badge:** shows the number of tasks due or overdue (Chrome/Edge installed app, some phones).
- **Import calendar file (.ics):** export from Apple, Outlook or any calendar, then import. Events are added once even if you import again.
- **Pick contacts** (Chrome on Android) saves chosen contacts to the Library. **Capture clipboard** turns copied text or a link into a note or Library item.
- **Place reminders:** open a task > "Remind me at this place". You get an alert within 250 m while the app is open.
- **Backup folder (Chrome/Edge on a laptop):** pick a folder and Varonika writes a dated backup file there every 30 minutes while open. After a restart, tap Back up now once to re-allow access.

Not possible from a website: reading your phone's built-in calendar, reminders, photos or contacts directly, background sync when the app is closed, or controlling other apps. Closed-app push reminders need Firebase Cloud Messaging plus a Cloud Function (Blaze plan), which is not built.

### Native app option (Capacitor)
`capacitor.config.json` is included for wrapping this site as real Android/iOS apps, which could later use native calendar, contacts and local-notification plugins:
    npm i @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
    npm run build:www && npx cap add android && npx cap sync
Building needs Android Studio (or Xcode on a Mac). This is scaffolding only; I haven't built or tested it.

## Workout, Diet, Weight and Money
Find them in the sidebar (More on mobile).
- **Workout:** start from a template (Push, Pull, Legs, Full body, Cardio, Yoga) or an empty workout; log sets (reps and kg) per exercise; see your heaviest logged weight per exercise; save any workout as a template; set a weekly plan (the Workout page then offers today's session); weekly volume and streak.
- **Diet:** log food by meal with calories, protein, carbs and fat; quick-add your frequent foods; optional lookup in the free Open Food Facts database (values per 100 g, coverage of local foods varies, so you can always type values by hand); daily bars against targets you set yourself; 7-day chart.
- **Weight:** log weight and see the trend. **Money:** log expenses by category against a monthly budget; currency symbol is changeable.
- **Voice and typed commands in Assistant:** "I ate two eggs 140 calories for breakfast", "log paneer wrap 450 calories 20g protein", "spent 250 on groceries", "my weight is 72.5", "start push day workout", "how many calories today", "how much have I spent", "weekly review". Changes are read back for you to confirm.
- **Weekly review:** a button on Home, or ask the Assistant. It covers tasks, workouts, average intake, spending, weight change and suggestions.
Notes: this is a tracker, not medical advice. The food database needs internet. Targets are numbers you choose; ask a doctor or registered dietitian before changing your diet or training for a health condition.

## Lock, private journal, memory, study, travel, scanning
- **Screen lock** (Settings & data): PIN required on open and after a minute away. It hides the screen only; it does not encrypt data stored on the device.
- **Private journal:** Journal > "Private entry". Entries are encrypted with AES-GCM using a passphrase you choose (stretched with PBKDF2). The passphrase is never stored, and a forgotten passphrase cannot be recovered. Only ciphertext is saved and synced, so private entries are never sent to the AI.
- **Assistant memory:** say "remember that I study best in the morning". See or delete memories in Settings & data. Say "what do you remember" or "forget everything". Memories are kept on this device and sent to the AI only in Smart mode.
- **Study:** flashcards with spaced repetition (Again, Hard, Good, Easy) and an exam countdown.
- **Travel:** trips with dates, destination, budget, packing checklist, itinerary notes, and "Add to calendar".
- **Scan receipt / Scan note (Smart mode only, costs money):** Money > Scan receipt, Notes > Scan. The photo is shrunk, sent to your `api/ai.js` function, and read by the AI. You confirm the details before saving.

## Push reminders when the app is closed
Needs the Firebase **Blaze** (pay-as-you-go) plan, which asks for a billing card. For a personal app the free monthly quota normally covers this, but Google decides the pricing, so check it and set a budget alert.
1. Upgrade the project to Blaze (Firebase console > Usage and billing).
2. Project settings > Cloud Messaging > Web Push certificates > Generate key pair. Paste the key into `vapidKey` in `firebase-config.js`.
3. Install the Firebase CLI (`npm i -g firebase-tools`), run `firebase login`, then `firebase use --add` and pick your project.
4. From this folder run `cd functions && npm install && cd ..` then `firebase deploy --only functions,firestore:rules`.
5. Redeploy the site, sign in, then Settings & data > Push reminders > Turn on (on each device). iPhone needs the installed app and iOS 16.4+.
How it works: while the app is open it copies upcoming reminders (tasks with a reminder, and events 10 minutes before) into a `reminders` collection. A function runs every minute, sends due ones to your registered devices, and deletes them. Edits and completions are synced the next time the app is open, so a reminder for something finished on another device can still fire once.

## Outlook / Microsoft 365 calendar
1. portal.azure.com > Microsoft Entra ID > App registrations > New registration. Supported account types: "Accounts in any organizational directory and personal Microsoft accounts".
2. Redirect URI: platform **Single-page application**, value is your site address with a trailing slash (for example `https://your-app.vercel.app/`). Add `http://localhost:3000/` for local testing.
3. API permissions > Add > Microsoft Graph > Delegated > `Calendars.ReadWrite` and `User.Read`.
4. Copy the Application (client) ID into `MS_CLIENT_ID` in `integrations-config.js`, redeploy, then Settings & data > Outlook > Connect.
Events are imported (one way) from the last 7 days to 90 days ahead. The optional export sends only new local events that are not yet linked to Google or Outlook. Use one calendar as the export target to avoid duplicates. Work or school accounts may need an administrator to approve the permissions.

## Not built yet
- **Email to task:** needs an inbound-email service and usually your own domain, and a decision on which one to use.
- **Shared lists with other people:** needs invites and sharing rules designed first.
