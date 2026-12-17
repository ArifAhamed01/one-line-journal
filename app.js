const STORAGE_KEY = "one-line-journal";

const dateEl = document.getElementById("date");
const form = document.getElementById("entry-form");
const input = document.getElementById("entry");
const saveButton = document.getElementById("save-button");
const statusEl = document.getElementById("status");
const entriesEl = document.getElementById("entries");
const emptyEl = document.getElementById("empty");

let entries = loadEntries();

function todayKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function dateFromKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function loadEntries() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch (error) {
    // Storage can be blocked or hold bad data. Start fresh.
  }
  return {};
}

function storeEntries() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch (error) {
    return false;
  }
}

function formatDate(date, options) {
  return date.toLocaleDateString("bn-BD", options);
}

function render() {
  const key = todayKey();

  dateEl.textContent = formatDate(new Date(), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  entriesEl.replaceChildren();

  const keys = Object.keys(entries).sort().reverse();
  for (const entryKey of keys) {
    const text = entries[entryKey];
    if (!text) continue;

    const isToday = entryKey === key;
    const item = document.createElement("li");
    if (isToday) item.className = "is-today";

    const dateLine = document.createElement("p");
    dateLine.className = "entry-date";
    dateLine.textContent = isToday
      ? "আজ"
      : formatDate(dateFromKey(entryKey), {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        });

    const line = document.createElement("p");
    line.className = "entry-text";
    line.textContent = text;

    item.append(dateLine, line);
    entriesEl.append(item);
  }

  const hasEntries = entriesEl.children.length > 0;
  entriesEl.hidden = !hasEntries;
  emptyEl.hidden = hasEntries;
}

function syncForm() {
  const text = entries[todayKey()];
  if (text) {
    input.value = text;
    saveButton.textContent = "আজকের লাইন হালনাগাদ করুন";
  } else {
    saveButton.textContent = "আজকের লাইন সংরক্ষণ করুন";
  }
}

input.addEventListener("input", () => {
  statusEl.textContent = "";
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) {
    statusEl.textContent = "আগে কয়েকটি শব্দ লিখুন।";
    input.focus();
    return;
  }

  input.value = text;
  entries[todayKey()] = text;
  const saved = storeEntries();

  render();
  saveButton.textContent = "আজকের লাইন হালনাগাদ করুন";
  statusEl.textContent = saved ? "সংরক্ষণ হয়েছে।" : "শুধু এই বারের জন্য সংরক্ষণ হয়েছে।";
});

syncForm();
render();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // The journal still works without offline loading.
    });
  });
}
