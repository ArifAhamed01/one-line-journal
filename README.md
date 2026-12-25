# দিনে এক লাইন

A small Bangla daily journal. It asks one question each day: "আজ কী হয়েছে?" You write one line. The app keeps each line by date and shows your lines, newest first. To write a line for an earlier day, pick that date above the text box. To remove a line, tap "মুছুন" and confirm. After a delete, tap "ফিরিয়ে আনুন" within 10 seconds to bring the line back.

Lines stay in your browser. Optionally, sign in with Google to sync them across devices.

**Search:** type a topic or event (e.g. "বৃষ্টি", "exam") in the search box to find the day you wrote about it. A small built-in engine (character n-gram TF-IDF, `search.js`) ranks lines by similarity; it runs offline and tolerates word endings and typos. Test: `node search.test.js`.

## Turn on Google sign-in and sync (one-time setup)

1. In the Firebase project `one-line-journal-51219`, add a **Web app**.
2. **Authentication → Sign-in method:** enable **Email/Password** and **Google**. Under **Settings → Authorized domains**, add `arifahamed01.github.io`.
3. **Firestore Database:** create it, then paste `firestore.rules` into the **Rules** tab and publish.
4. Copy the web app config into `firebase-config.js` and push.

Until `firebase-config.js` has an `apiKey`, the sign-in button stays hidden and the app works as before. On first sign-in on a device, its lines are merged with the cloud copy (this device wins if both have the same date).

**Live app:** https://arifahamed01.github.io/one-line-journal/

## Run locally

You need Python 3.

1. Open this folder in a terminal.
2. Start a small local server:

   ```sh
   python3 -m http.server 5173 --bind 127.0.0.1
   ```

3. Open http://127.0.0.1:5173/ in your browser.

Use this local server instead of opening `index.html` as a file. The service worker needs a server to run. Press Ctrl+C to stop the server.

## Install on a phone

- **Android (Chrome):** open the live link, then use "Add to Home screen" or "Install app".
- **iPhone (Safari):** open the live link, tap Share, then "Add to Home Screen".

After the first visit, the app loads offline. Offline, the page uses the phone's built-in Bangla font.

## Files

- `index.html`: the page
- `style.css`: styles
- `app.js`: saves lines in browser storage
- `ribbon.js`: the moving ribbon at the top
- `search.js`: topic/event search engine
- `sync.js`, `firebase-config.js`, `firestore.rules`: Google sign-in and sync
- `manifest.webmanifest`: app name and icons for the home screen
- `sw.js`: saves the app files for offline loading
- `icons/`: app icons
