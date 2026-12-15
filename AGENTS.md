# TextMuse: notes for developers and agents

TextMuse is a static, offline-first web app in `docs/`. No build step, no server, no dependencies.

- `docs/engine.js`: the rule-based rewriter. Pure JavaScript, also loads in Node. Protected text (quotes, numbers, citations, links, emails, maths/LaTeX, code, user terms) is split out first and never changed.
- `docs/docx.js`: Word files via the browser's `DecompressionStream`/`CompressionStream`; rewrites each `<w:t>` run in place, passing the paragraph text before it as context.
- `docs/index.html`: the tool UI and its script. Settings (never text) go to `localStorage` under `textmuse-settings`.
- `docs/ai.js`: optional bring-your-own-key AI rewrite, called straight from the browser. Masks protected spans as [[n]] tokens and rejects a reply that drops or changes one.
- `docs/sw.js`: caches the app for offline use. When you change a cached file, bump its `?v=` in the HTML and in `FILES`, and the `CACHE` name.

Rules:
- Nothing may send user text off the device, except the optional AI in `docs/ai.js`: off by default, only to the provider the user picks, with protected spans masked and the API key never stored. No analytics, no other external requests, no CDN scripts.
- Keep the word-count guarantee in the offline engine: with `keepWordCount` on, only same-length alternatives are allowed. The AI option only asks for a similar length, and the UI says so.
- Run `node tests/engine.test.js` and `node tests/ai.test.js` after any engine or AI change.
- Plain language in the UI; no promotion, author credits or detector-evasion claims.

The earlier Streamlit version and its multi-server setup were removed; that code lived in a separate repository.
