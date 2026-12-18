// Run: node search.test.js
const assert = require("assert");
const search = require("./search.js");
const entries = {
  "2026-01-02": "আজ বৃষ্টিতে ভিজে বাড়ি ফিরলাম",
  "2026-02-10": "মায়ের সাথে রান্না করলাম",
  "2026-03-05": "Finished my exam today",
};
assert.strictEqual(search(entries, "বৃষ্টি")[0].key, "2026-01-02");
assert.strictEqual(search(entries, "রান্না")[0].key, "2026-02-10");
assert.strictEqual(search(entries, "exams")[0].key, "2026-03-05");
assert.deepStrictEqual(search(entries, ""), []);
console.log("ok");
