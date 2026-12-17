const STORAGE_KEY = "one-line-journal";

const dateEl = document.getElementById("date");
const form = document.getElementById("entry-form");
const input = document.getElementById("entry");
const saveButton = document.getElementById("save-button");
const statusEl = document.getElementById("status");
const entriesEl = document.getElementById("entries");
const emptyEl = document.getElementById("empty");
const undoBar = document.getElementById("undo-bar");
const undoButton = document.getElementById("undo-button");

const UNDO_DELAY_MS = 10000;

let entries = loadEntries();
let pendingDelete = null;
let lastDeleted = null;
let undoTimer = null;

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
  const text = entries[todayKey()];
  if (text) {
    input.value = text;
    saveButton.textContent = "আজকের লাইন হালনাগাদ করুন";
  } else {
    input.value = "";
    saveButton.textContent = "আজকের লাইন সংরক্ষণ করুন";
  }
}

input.addEventListener("input", () => {
  statusEl.textContent = "";
});

undoButton.addEventListener("click", undoDelete);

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
