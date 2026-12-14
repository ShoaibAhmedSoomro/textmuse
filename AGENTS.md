# TextMuse: notes for developers and agents

TextMuse is a static, offline-first web app in `docs/`. No build step, no server, no dependencies.

- `docs/engine.js`: the rule-based rewriter. Pure JavaScript, also loads in Node. Protected text (quotes, numbers, citations, links, emails, maths/LaTeX, code, user terms) is split out first and never changed.
- `docs/docx.js`: Word files via the browser's `DecompressionStream`/`CompressionStream`; rewrites each `<w:t>` run in place, passing the paragraph text before it as context.
- `docs/index.html`: the tool UI and its script. Settings (never text) go to `localStorage` under `textmuse-settings`.
- `docs/sw.js`: caches the app for offline use. When you change a cached file, bump its `?v=` in the HTML and in `FILES`, and the `CACHE` name.

Rules:
- Nothing may send user text off the device. No analytics, no external requests, no CDN scripts.
- Keep the word-count guarantee: with `keepWordCount` on, only same-length alternatives are allowed.
- Run `node tests/engine.test.js` after any engine change.
- Plain language in the UI; no promotion, author credits or detector-evasion claims.

The earlier Streamlit version and its multi-server setup were removed; that code lived in a separate repository.
