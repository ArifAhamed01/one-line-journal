// Google sign-in + cross-device sync via Firebase. Loaded lazily so the app works offline without it.
import { firebaseConfig } from "./firebase-config.js";

const V = "13.5.1";
const RECAPTCHA_SITE_KEY = "6LcS2EouAAAAAGR0gNuJPcgkQkWQ01Lwc_WTJzC3";
const authBox = document.getElementById("auth");
const signInBtn = document.getElementById("sign-in");
const signOutBtn = document.getElementById("sign-out");
const userEl = document.getElementById("user");
const emailForm = document.getElementById("email-form");
const signUpBtn = document.getElementById("sign-up");

async function start() {
  if (!firebaseConfig.apiKey) return; // sync not configured
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`),
  ]);
  const app = initializeApp(firebaseConfig);
  setupAI(app).catch((e) => console.warn("AI search unavailable", e)); // independent of sign-in
  const a = auth.getAuth(app);
  const db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache() });
  let unsub = null;

  authBox.hidden = false;
  signInBtn.onclick = () =>
    auth.signInWithPopup(a, new auth.GoogleAuthProvider()).catch((e) => {
      userEl.textContent = "সাইন ইন হয়নি। আবার চেষ্টা করুন।";
      console.warn(e);
    });
  signOutBtn.onclick = () => auth.signOut(a);
  const emailAuth = (fn) => {
    if (!emailForm.reportValidity()) return;
    fn(a, emailForm.email.value.trim(), emailForm.password.value).catch((e) => {
      userEl.textContent = e.code === "auth/email-already-in-use"
        ? "এই ইমেইলে অ্যাকাউন্ট আছে, সাইন ইন করুন।"
        : "ইমেইল বা পাসওয়ার্ড ঠিক নেই।";
    });
  };
  emailForm.onsubmit = (e) => { e.preventDefault(); emailAuth(auth.signInWithEmailAndPassword); };
  signUpBtn.onclick = () => emailAuth(auth.createUserWithEmailAndPassword);

  auth.onAuthStateChanged(a, async (user) => {
    if (unsub) { unsub(); unsub = null; }
    window.journal.onChange = null;
    signInBtn.hidden = !!user;
    emailForm.hidden = !!user;
    signOutBtn.hidden = !user;
    userEl.textContent = user ? `☁︎ ${user.displayName || user.email} — সিঙ্ক চালু` : "";
    if (!user) return;

    const ref = fs.doc(db, "journals", user.uid);
    // Runs on every page load: union of cloud and local lines, cloud wins on the same date because
    // local storage may be stale (edits made while signed in already reach the cloud via Firestore's offline queue).
    // shortcut: no per-line timestamps, so a line deleted elsewhere while this device was offline can come back,
    // and a line edited while signed out loses to the cloud copy of that date.
    const snap = await fs.getDoc(ref);
    const cloud = snap.data()?.entries || {};
    const merged = { ...window.journal.get(), ...cloud };
    window.journal.set(merged);
    if (Object.keys(merged).length !== Object.keys(cloud).length) await fs.setDoc(ref, { entries: merged });

    window.journal.onChange = (entries) => fs.setDoc(ref, { entries }).catch(console.warn);
    unsub = fs.onSnapshot(ref, (s) => {
      if (!s.metadata.hasPendingWrites && s.exists()) window.journal.set(s.data().entries || {});
    });
  });
}

start().catch((e) => console.warn("sync unavailable", e));

// AI search: Gemini (via Firebase AI Logic) reads the journal and returns dates matching a topic or event,
// including by meaning ("rain" finds "বৃষ্টি"). Runs only when the user presses the AI button.
async function setupAI(app) {
  const [appCheck, ai] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app-check.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-ai.js`),
  ]);
  appCheck.initializeAppCheck(app, {
    provider: new appCheck.ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  });
  const model = ai.getGenerativeModel(ai.getAI(app, { backend: new ai.GoogleAIBackend() }), {
    model: "gemini-3.5-flash-lite",
    systemInstruction:
      "You search a personal one-line journal. Given the entries (date: text) and a query about a topic, " +
      "event, person, place or feeling in any language, return the dates of entries that match by meaning, best first. " +
      "Return an empty list if nothing matches.",
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: ai.Schema.object({ properties: { dates: ai.Schema.array({ items: ai.Schema.string() }) } }),
    },
  });

  window.journal.aiSearch = async (query) => {
    const entries = window.journal.get();
    // shortcut: sends the newest 1000 lines only to bound request size; page through if journals grow past that.
    const keys = Object.keys(entries).filter((k) => entries[k]).sort().reverse().slice(0, 1000);
    const lines = keys.map((k) => `${k}: ${entries[k]}`).join("\n");
    const result = await model.generateContent(`Entries:\n${lines}\n\nQuery: ${query}`);
    const dates = JSON.parse(result.response.text()).dates || [];
    return dates.filter((d) => entries[d]); // drop anything the model invented
  };
  document.getElementById("ai-search").hidden = false;
}
