# TextMuse

Make your writing sound natural. Paste text or open a file, press **Humanize**, copy the result.

TextMuse runs entirely in your browser. There is no server, and nothing you paste leaves your device. It works offline. An optional AI rewrite (off by default, under More options) sends the text to an AI provider you choose, with your own API key.

## Use it

**Easiest:** open `docs/index.html` in any modern browser (double-click it). Everything works, including Word files.

**With offline install:** serve the folder, then open http://localhost:8000. The browser keeps a copy, so it opens with no internet afterwards and can be installed as an app.

```
python -m http.server 8000 --directory docs
```

## What's here

```
docs/
  index.html      The tool (page + its script)
  engine.js       The rewriting rules and engine (also runs in Node)
  docx.js         Opens and saves Word files in the browser, keeping formatting
  ai.js           Optional AI rewrite with your own API key (off by default)
  sw.js           Offline copy (service worker)
  style.css       The single stylesheet (light/dark follows the system)
  faq.html, how-it-works.html, privacy.html, terms.html
  manifest.json, assets/
tests/engine.test.js   Checks for the engine
tests/ai.test.js       Checks for the AI option (uses a fake provider, no network)
PRODUCT.md, DESIGN.md  Product facts and design tokens
```

## Check it

```
node tests/engine.test.js
node tests/ai.test.js
```

## Change the rules

Edit `PHRASES`, `STARTERS` and `WORDS` at the top of `docs/engine.js`. Each key is lower case; each alternative must fit the same place in a sentence. Alternatives with a different number of words are only used when "Keep the same word count" is off. Run the test, then bump `?v=` on `engine.js` in `index.html` and `sw.js`, and the cache name in `sw.js`.

## Publish it (optional)

Any static host works, for example GitHub Pages serving the `docs/` folder.

See [PRIVACY.md](PRIVACY.md) and [TERMS.md](TERMS.md).
