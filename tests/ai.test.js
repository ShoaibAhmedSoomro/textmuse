// node tests/ai.test.js : checks the AI option's masking and replies with a fake provider (no network).
const assert = require("assert");
require("../docs/engine.js");
require("../docs/ai.js");
const { mask, restore, rewrite } = TextMuseAI;

const text = 'Sales rose 12.5% in 2023 (Smith, 2020), as "growth is fragile" [3] shows.';
const m = mask(text, []);
assert.ok(!/12\.5|2023|Smith|fragile|(?<!\[)\[3\](?!\])/.test(m.text), m.text);
assert.strictEqual(restore(m.text, m.kept), text);
assert.throws(() => restore(m.text.replace("[[1]]", ""), m.kept), /must stay the same/);
assert.throws(() => restore(m.text + " [[1]]", m.kept), /must stay the same/);
assert.throws(() => restore(m.text + " [[99]]", m.kept), /didn't expect/);
// Numbers: the whole word is hidden, the punctuation around it is not.
for (const [src, want] of [["It grew in 2023.", "It grew in [[1]]."], ["In 2023, it grew.", "In [[1]], it grew."],
                           ["After COVID-19 ended", "After [[1]] ended"], ["Water is H2O.", "Water is [[1]]."]]) {
  const r = mask(src, []); assert.strictEqual(r.text, want); assert.strictEqual(restore(r.text, r.kept), src);
}

function fake(reply, status = 200) {
  const calls = [];
  const f = (url, init) => { calls.push({ url, init: { ...init, body: JSON.parse(init.body) } });
    return Promise.resolve({ ok: status < 400, status, text: () => Promise.resolve(JSON.stringify(reply(calls.at(-1)))) }); };
  f.calls = calls; return f;
}
const echo = (c) => ({ choices: [{ message: { content: c.init.body.messages[1].content.split("Text:\n")[1].replace("Sales rose", "Sales went up") } }] });

(async () => {
  let f = fake(echo);
  let out = await rewrite(text, { provider: "groq", key: "k", strength: "medium", fetch: f });
  assert.strictEqual(out, text.replace("Sales rose", "Sales went up"));
  assert.strictEqual(f.calls[0].init.headers.Authorization, "Bearer k");
  assert.ok(!/fragile/.test(JSON.stringify(f.calls[0].init.body)), "protected text was sent");

  f = fake((c) => ({ content: [{ type: "text", text: c.init.body.messages[0].content.split("Text:\n")[1] }] }));
  out = await rewrite(text, { provider: "anthropic", key: "k", fetch: f });
  assert.strictEqual(out, text);
  assert.strictEqual(f.calls[0].init.headers["anthropic-dangerous-direct-browser-access"], "true");

  f = fake(echo);
  await rewrite(text, { provider: "custom", url: "http://localhost:11434/v1/", fetch: f });
  assert.strictEqual(f.calls[0].url, "http://localhost:11434/v1/chat/completions");

  await assert.rejects(rewrite(text, { provider: "openai", key: "", fetch: f }), /API key/);
  await assert.rejects(rewrite(text, { provider: "openai", key: "bad", fetch: fake(() => ({ error: { message: "no" } }), 401) }), /didn't accept/);
  await assert.rejects(rewrite(text, { provider: "openai", key: "k", fetch: fake(() => ({ choices: [{ message: { content: "Sales rose." } }] })) }), /must stay the same/);
  await assert.rejects(rewrite(text, { provider: "openai", key: "k", fetch: () => Promise.reject(new TypeError("x")) }), /Couldn't reach/);
  // A reply cut off by the length limit is refused, even if every token survived.
  await assert.rejects(rewrite(text, { provider: "groq", key: "k", fetch: fake((c) => ({ ...echo(c), choices: [{ ...echo(c).choices[0], finish_reason: "length" }] })) }), /stopped before the end/);
  await assert.rejects(rewrite(text, { provider: "anthropic", key: "k", fetch: fake(() => ({ stop_reason: "max_tokens", content: [{ text: "x" }] })) }), /stopped before the end/);
  console.log("ai.test.js: ok");
})().catch((e) => { console.error(e); process.exit(1); });
