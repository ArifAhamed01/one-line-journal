# দিনে এক লাইন

A small Bangla daily journal. It asks one question each day: "আজ কী ভালো হয়েছে?" You write one line. The app keeps each line by date and shows your lines, newest first. To write a line for an earlier day, pick that date above the text box. To remove a line, tap "মুছুন" and confirm. After a delete, tap "ফিরিয়ে আনুন" within 10 seconds to bring the line back.

All lines stay in your own browser. There is no account and no server.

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
- `manifest.webmanifest`: app name and icons for the home screen
- `sw.js`: saves the app files for offline loading
- `icons/`: app icons
