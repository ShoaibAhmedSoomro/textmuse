// Run: node tests/engine.test.js
const assert = require("assert");
require("../docs/engine.js");
const { rewrite, countWords } = globalThis.TextMuse;

const sample = `In today's digital age, it is important to note that researchers utilize a wide range of methods. Furthermore, the results demonstrate a significant improvement (Smith, 2020) of 42.5% [3].
"This quote must stay exactly as written," she said. See https://example.com/delve or email a.b@uni.edu. The value $x = 2$ and \\cite{smith2020} stay too.
Moreover, this plays a crucial role in the realm of science — and it delves into numerous concepts.`;

// Changes something, keeps word count, deterministic
const a = rewrite(sample, { strength: "strong" });
assert.ok(a.changes > 5, "should change several things, got " + a.changes);
assert.strictEqual(a.wordsAfter, a.wordsBefore, "keepWordCount must hold the word count");
assert.strictEqual(rewrite(sample, { strength: "strong" }).text, a.text, "same input must give same output");
assert.notStrictEqual(rewrite(sample, { strength: "strong", seed: 7 }).text, a.text, "a new seed should give a different version");

// Protected spans survive untouched
for (const keep of ['"This quote must stay exactly as written,"', "(Smith, 2020)", "42.5%", "[3]",
  "https://example.com/delve", "a.b@uni.edu", "$x = 2$", "\\cite{smith2020}"]) {
  assert.ok(a.text.includes(keep), "protected text lost: " + keep);
}

// User-protected terms
const p = rewrite("We utilize the Robust Method to utilize data.", { strength: "strong", protect: ["Robust Method"] });
assert.ok(p.text.includes("Robust Method"), "user term must be kept");
assert.ok(!/utilize/i.test(p.text), "unprotected words still change at strong");

// Case, sentence starters, dashes, hidden characters
const c = rewrite("Furthermore, we UTILIZE it.​ Moreover, ok — fine.", { strength: "strong" });
assert.ok(/^[A-Z]/.test(c.text), "sentence start stays capitalised: " + c.text);
assert.ok(!/furthermore|moreover/i.test(c.text), "starters replaced: " + c.text);
assert.ok(!c.text.includes("—") && !c.text.includes("​"), "dash and hidden char removed: " + c.text);
assert.strictEqual(c.hidden, 1);
assert.ok(/\b(USE|EMPLOY)\b/.test(c.text), "all-caps kept: " + c.text);

// Starters only at sentence start
const m = rewrite("This is, however, fine.", { strength: "strong" });
assert.ok(m.text.includes("however,"), "mid-sentence 'however,' must stay: " + m.text);

// Without keepWordCount, longer phrases may shrink
const free = rewrite("We did this in order to win, due to the fact that it mattered.", { strength: "strong", keepWordCount: false, seed: 1 });
assert.ok(free.wordsAfter <= free.wordsBefore, "free mode shortens or keeps length");

// Article agreement ("a" vs "an")
for (let s = 0; s < 30; s++) {
  const r = rewrite("It was a significant step and an innovative idea.", { strength: "strong", seed: s }).text;
  assert.ok(!/\ba [aeiou]/i.test(r) && !/\ban [^aeiou\s]/i.test(r), "article mismatch: " + r);
}

// Highlighted HTML is escaped
const h = rewrite("<b>utilize</b>", { strength: "strong" }).html;
assert.ok(h.startsWith("&lt;b&gt;") && h.includes("<mark"), "html escaped and marked: " + h);

// No replacement repeated while others are free
const rep = rewrite("Furthermore, a. Moreover, b. Additionally, c.", { strength: "strong" }).text.match(/^\w+|(?<=\. )\w+/g);
assert.strictEqual(new Set(rep).size, 3, "starters should all differ: " + rep);

// LaTeX environments and comments are untouched; mid-run context stops starter swaps
const tex = "\\begin{equation}\nutilize = 1\n\\end{equation}\n% utilize this\nWe utilize it.";
const t = rewrite(tex, { strength: "strong" }).text;
assert.ok(t.includes("utilize = 1") && t.includes("% utilize this"), t);
assert.ok(rewrite("however, fine.", { strength: "strong", before: "This is " }).text.startsWith("however,"), "context respected");

// Word count holds with dashes of every kind; dashes never join lines
for (const d of ["It works—and it lasts.", "It works — and it lasts.", "It works— and it lasts."]) {
  const r = rewrite(d, { strength: "strong" });
  assert.strictEqual(r.wordsAfter, r.wordsBefore, "dash changed the word count: " + r.text);
}
assert.ok(rewrite("The end.\n— Author", { keepWordCount: false }).text.includes("\n— Author"), "line-start dash kept");

// a/an stays right; words with two jobs and names are left alone
for (let s = 0; s < 40; s++) {
  const o = { strength: "strong", seed: s };
  assert.ok(!/an useful/i.test(rewrite("It is an effective method.", o).text), "an useful");
  for (const keep of ["prior to", "is therefore clear", "The analyses show", "This challenges", "ensure that",
                      "statistically significant", "Foster (2019)", "primary school", "foster care"]) {
    const r = rewrite("We saw it " + keep + " here.", o).text;
    assert.ok(r.includes(keep), keep + " -> " + r);
  }
}

// Zero-width joiners are real text (emoji, Persian, Indic); zero-width spaces are not
const zw = rewrite("a‍b‌c​d", {});
assert.ok(zw.text === "a‍b‌cd" && zw.hidden === 1, JSON.stringify(zw.text));

// Protected spans for callers that work in pieces
assert.deepStrictEqual(TextMuse.protectedRanges('Say "hi" now', []), [[4, 8]]);

// Long pastes stay fast (about 100,000 words)
const para = "Furthermore, it is important to note that researchers utilize a wide range of robust methods (Smith, 2020). Moreover, this plays a crucial role in the realm of science. ";
const big = para.repeat(3500);
const t0 = Date.now(); const br = rewrite(big, { strength: "strong" }); const ms = Date.now() - t0;
assert.strictEqual(br.wordsAfter, br.wordsBefore);
assert.ok(ms < 4000, "100k words took " + ms + " ms");
console.log("  100k words: " + ms + " ms");

assert.strictEqual(countWords("Hello, world — 42 !"), 3);
assert.strictEqual(rewrite("").text, "");

// Strong changes at least as much as Medium on typical AI-style text, word count held.
const aiStyle = "In today's rapidly evolving digital landscape, artificial intelligence plays a crucial role in transforming how organizations operate. Furthermore, it is important to note that these technologies facilitate significant improvements in efficiency and productivity. Moreover, businesses that leverage AI tools can gain a substantial competitive advantage.";
for (let seed = 0; seed < 20; seed++) {
  const m = rewrite(aiStyle, { strength: "medium", seed }), s = rewrite(aiStyle, { strength: "strong", seed });
  assert.ok(s.changes >= m.changes - 1, "strong " + s.changes + " < medium " + m.changes);
  assert.strictEqual(s.wordsAfter, s.wordsBefore);
  assert.ok(!/(help|ease) (real|major|clear)/.test(s.text + m.text), s.text);
}
// New phrases must fit every position they can appear in.
for (const [src, bad] of [["This will ensure that the data is safe.", /will (secure|support) that/],
                          ["They used that leverage to negotiate.", /that (use|harness)/],
                          ["Firms achieve competitive advantage through scale.", /achieve (head start|edge over)/]]) {
  for (let seed = 0; seed < 40; seed++) assert.ok(!bad.test(rewrite(src, { strength: "strong", seed, keepWordCount: false }).text), src);
}
console.log("engine.test.js: ok");
