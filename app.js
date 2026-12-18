const STORAGE_KEY = "one-line-journal";

const dateEl = document.getElementById("date");
const headingEl = document.getElementById("heading");
const form = document.getElementById("entry-form");
const input = document.getElementById("entry");
const dateInput = document.getElementById("entry-date");
const saveButton = document.getElementById("save-button");
const statusEl = document.getElementById("status");
const entriesEl = document.getElementById("entries");
const emptyEl = document.getElementById("empty");
const undoBar = document.getElementById("undo-bar");
const undoButton = document.getElementById("undo-button");
const searchInput = document.getElementById("search");
const aiButton = document.getElementById("ai-search");
const searchNote = document.getElementById("search-note");

const UNDO_DELAY_MS = 10000;

let entries = loadEntries();
let selectedDate = todayKey();
let pendingDelete = null;
let lastDeleted = null;
let undoTimer = null;
let aiResult = null; // { query, keys } from the last AI search

function keyFromDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function todayKey() {
  return keyFromDate(new Date());
}

function dateFromKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function clampDate(key) {
  const today = todayKey();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return today;
  const date = dateFromKey(key);
  if (Number.isNaN(date.getTime()) || keyFromDate(date) !== key) return today;
  return key > today ? today : key;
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
    if (window.journal.onChange) window.journal.onChange(entries);
    return true;
  } catch (error) {
    return false;
  }
}

function formatDate(date, options) {
  return date.toLocaleDateString("bn-BD", options);
}

function updateHeading() {
  const isToday = selectedDate === todayKey();
  dateEl.textContent = formatDate(dateFromKey(selectedDate), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  headingEl.textContent = isToday
    ? "আজ কী ভালো হয়েছে?"
    : "সেই দিন কী ভালো হয়েছে?";
}

function render() {
  const key = todayKey();

  updateHeading();

  entriesEl.replaceChildren();

  const query = searchInput.value.trim();
  const keys = query
    ? aiResult && aiResult.query === query
      ? aiResult.keys
      : window.journalSearch(entries, query).map((r) => r.key)
    : Object.keys(entries).sort().reverse();
  for (const entryKey of keys) {
    const text = entries[entryKey];
    if (!text) continue;

    const isToday = entryKey === key;
    const item = document.createElement("li");
    item.dataset.key = entryKey;
    if (isToday) item.className = "is-today";

    const dateLabel = isToday
      ? "আজ"
      : formatDate(dateFromKey(entryKey), {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        });

    const dateLine = document.createElement("p");
    dateLine.className = "entry-date";
    dateLine.textContent = dateLabel;

    const line = document.createElement("p");
    line.className = "entry-text";
    line.textContent = text;

    const actions = document.createElement("div");
    actions.className = "entry-actions";

    if (pendingDelete === entryKey) {
      const confirmText = document.createElement("span");
      confirmText.className = "confirm-text";
      confirmText.textContent = "এই লাইনটি মুছবেন?";

      const confirmButton = document.createElement("button");
      confirmButton.type = "button";
      confirmButton.className = "delete-button confirm-delete";
      confirmButton.textContent = "হ্যাঁ, মুছুন";
      confirmButton.addEventListener("click", () => deleteEntry(entryKey));

      const cancelButton = document.createElement("button");
      cancelButton.type = "button";
      cancelButton.className = "cancel-button";
      cancelButton.textContent = "না";
      cancelButton.addEventListener("click", () => {
        pendingDelete = null;
        render();
        const button = entriesEl.querySelector(
          `li[data-key="${entryKey}"] .delete-button`
        );
        if (button) button.focus();
      });

      actions.append(confirmText, confirmButton, cancelButton);
    } else {
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "delete-button";
      deleteButton.textContent = "মুছুন";
      deleteButton.setAttribute(
        "aria-label",
        `${isToday ? "আজকের" : dateLabel} লাইন মুছুন`
      );
      deleteButton.addEventListener("click", () => {
        pendingDelete = entryKey;
        render();
        const confirmButton = entriesEl.querySelector(".confirm-delete");
        if (confirmButton) confirmButton.focus();
      });
      actions.append(deleteButton);
    }

    item.append(dateLine, line, actions);
    entriesEl.append(item);
  }

  const hasEntries = entriesEl.children.length > 0;
  entriesEl.hidden = !hasEntries;
  emptyEl.hidden = hasEntries;
  emptyEl.textContent = query
    ? "এই বিষয়ে কোনো লাইন পাওয়া যায়নি।"
    : "এখনো কোনো লেখা নেই। আপনার প্রথম লাইন এখানে দেখা যাবে।";
}

function hideUndo() {
  if (undoTimer) {
    clearTimeout(undoTimer);
    undoTimer = null;
  }
  lastDeleted = null;
  undoBar.hidden = true;
}

function showUndo(key, text) {
  if (undoTimer) clearTimeout(undoTimer);
  lastDeleted = { key, text };
  undoBar.hidden = false;
  undoTimer = setTimeout(hideUndo, UNDO_DELAY_MS);
}

function undoDelete() {
  if (!lastDeleted) return;
  const { key, text } = lastDeleted;
  hideUndo();
  if (entries[key]) return;
  entries[key] = text;
  const saved = storeEntries();
  render();
  syncForm();
  statusEl.textContent = saved
    ? "লাইনটি ফিরিয়ে আনা হয়েছে।"
    : "লাইনটি শুধু এই বারের জন্য ফিরিয়ে আনা হয়েছে।";
}

function deleteEntry(key) {
  const text = entries[key];
  delete entries[key];
  pendingDelete = null;
  storeEntries();
  render();
  syncForm();
  statusEl.textContent = "";
  if (text) {
    showUndo(key, text);
  } else {
    hideUndo();
  }
}

function syncForm() {
  const today = todayKey();
  dateInput.max = today;
  if (dateInput.value !== selectedDate) dateInput.value = selectedDate;

  const text = entries[selectedDate];
  const isToday = selectedDate === today;
  if (text) {
    input.value = text;
    saveButton.textContent = isToday
      ? "আজকের লাইন হালনাগাদ করুন"
      : "লাইন হালনাগাদ করুন";
  } else {
    input.value = "";
    saveButton.textContent = isToday
      ? "আজকের লাইন সংরক্ষণ করুন"
      : "লাইন সংরক্ষণ করুন";
  }
}

input.addEventListener("input", () => {
  statusEl.textContent = "";
});

dateInput.addEventListener("change", () => {
  selectedDate = clampDate(dateInput.value);
  statusEl.textContent = "";
  updateHeading();
  syncForm();
});

undoButton.addEventListener("click", undoDelete);
searchInput.addEventListener("input", () => {
  searchNote.textContent = "";
  render();
});

aiButton.addEventListener("click", async () => {
  const query = searchInput.value.trim();
  if (!query) {
    searchNote.textContent = "আগে কী খুঁজবেন লিখুন।";
    searchInput.focus();
    return;
  }
  aiButton.disabled = true;
  searchNote.textContent = "AI খুঁজছে…";
  try {
    aiResult = { query, keys: await window.journal.aiSearch(query) };
    searchNote.textContent = `AI ${aiResult.keys.length.toLocaleString("bn-BD")}টি লাইন পেয়েছে।`;
  } catch (error) {
    console.warn(error);
    searchNote.textContent = "AI এখন খুঁজতে পারছে না। সাধারণ খোঁজের ফল দেখানো হচ্ছে।";
  }
  aiButton.disabled = false;
  render();
});

// Bridge for sync.js: read entries, replace them with synced ones, and get notified on local saves.
window.journal = {
  onChange: null,
  get: () => entries,
  set(next) {
    entries = next && typeof next === "object" ? next : {};
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch (error) {
      // Keep the synced copy in memory only.
    }
    render();
    if (document.activeElement !== input) syncForm(); // don't clobber a line being typed
  },
};

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) {
    statusEl.textContent = "আগে কয়েকটি শব্দ লিখুন।";
    input.focus();
    return;
  }

  input.value = text;
  entries[selectedDate] = text;
  const saved = storeEntries();

  render();
  syncForm();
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
