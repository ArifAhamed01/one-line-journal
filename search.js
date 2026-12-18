// Small offline search engine: character n-gram TF-IDF + cosine similarity.
// n-grams let "বৃষ্টিতে" match "বৃষ্টি" and tolerate typos, in Bangla and English, with no model download.
// shortcut: no real semantics (e.g. "rain" won't find "বৃষ্টি"); upgrade to an embedding model if needed.
(function (root) {
  function grams(text) {
    const out = new Map();
    for (const word of text.toLowerCase().normalize("NFC").split(/[^\p{L}\p{M}\p{N}]+/u)) {
      if (!word) continue;
      const w = ` ${word} `;
      const n = Math.min(3, w.length);
      for (let i = 0; i + n <= w.length; i++) {
        const g = w.slice(i, i + n);
        out.set(g, (out.get(g) || 0) + 1);
      }
    }
    return out;
  }

  function search(entries, query, limit = 20) {
    const q = grams(query);
    if (!q.size) return [];
    const docs = Object.entries(entries)
      .filter(([, t]) => t)
      .map(([key, text]) => ({ key, text, g: grams(text) }));
    const df = new Map();
    for (const d of docs) for (const g of d.g.keys()) df.set(g, (df.get(g) || 0) + 1);
    const idf = (g) => Math.log((docs.length + 1) / ((df.get(g) || 0) + 1)) + 1;
    const vec = (m) => {
      const v = new Map();
      let norm = 0;
      for (const [g, c] of m) {
        const w = (1 + Math.log(c)) * idf(g);
        v.set(g, w);
        norm += w * w;
      }
      return { v, norm: Math.sqrt(norm) || 1 };
    };
    const qv = vec(q);
    return docs
      .map((d) => {
        const dv = vec(d.g);
        let dot = 0;
        for (const [g, w] of qv.v) dot += w * (dv.v.get(g) || 0);
        return { key: d.key, text: d.text, score: dot / (qv.norm * dv.norm) };
      })
      .filter((r) => r.score > 0.12)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  root.journalSearch = search;
  if (typeof module !== "undefined") module.exports = search;
})(typeof window !== "undefined" ? window : globalThis);
