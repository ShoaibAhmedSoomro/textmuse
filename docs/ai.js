/**
 * Optional AI rewrite with the user's own API key ("bring your own key").
 * Off by default. When on, the text (with protected parts swapped for tokens) goes straight from
 * this browser to the provider the user picked: no TextMuse server is involved. The key is never stored.
 */
(function (root) {
  "use strict";

  // shortcut: default model names go stale; the user can type any model their provider offers.
  var PROVIDERS = {
    gemini: { name: "Google Gemini", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", model: "gemini-2.5-flash" },
    openai: { name: "OpenAI (ChatGPT)", url: "https://api.openai.com/v1/chat/completions", model: "gpt-4o-mini" },
    anthropic: { name: "Anthropic (Claude)", url: "https://api.anthropic.com/v1/messages", model: "claude-haiku-5-5", anthropic: true },
    deepseek: { name: "DeepSeek", url: "https://api.deepseek.com/chat/completions", model: "deepseek-chat" },
    openrouter: { name: "OpenRouter (many models)", url: "https://openrouter.ai/api/v1/chat/completions", model: "openai/gpt-4o-mini" },
    groq: { name: "Groq", url: "https://api.groq.com/openai/v1/chat/completions", model: "llama-3.3-70b-versatile" },
    mistral: { name: "Mistral AI", url: "https://api.mistral.ai/v1/chat/completions", model: "mistral-small-latest" },
    xai: { name: "xAI (Grok)", url: "https://api.x.ai/v1/chat/completions", model: "grok-3-mini" },
    together: { name: "Together AI", url: "https://api.together.xyz/v1/chat/completions", model: "meta-llama/Llama-3.3-70B-Instruct-Turbo" },
    qwen: { name: "Alibaba Qwen", url: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions", model: "qwen-plus" },
    custom: { name: "Other / on this computer (Ollama, LM Studio)", url: "", model: "llama3.1", custom: true }
  };

  var HOW = {
    light: "Make light edits only: keep most of the wording and fix what sounds stiff or robotic.",
    medium: "Rewrite sentences where it helps, so the text reads naturally.",
    strong: "Rewrite freely: vary sentence length and structure, while keeping every point."
  };

  var SYSTEM = "You rewrite text so it reads naturally, the way a careful human writer would write it. " +
    "Keep the meaning, facts, tone, person and language of the original. Do not add new information, opinions, headings, lists or comments. " +
    "Keep the paragraph breaks. Tokens such as [[1]] stand for text that must not change: copy each token exactly once, unchanged, where it belongs. " +
    "Reply with the rewritten text only.";

  // Swaps protected spans (quotes, citations, maths, code, links, the user's terms) and numbers for [[n]] tokens.
  function mask(text, protect) {
    var ranges = root.TextMuse.protectedRanges(text, protect), re = /\S*\d\S*/g, m;
    while ((m = re.exec(text))) { // the whole word holding a digit (COVID-19, H2O, 12.5%), without the punctuation around it
      var w = m[0], lead = w.match(/^["'“‘(\[]*/)[0].length, tail = w.match(/[.,;:!?"'”’)\]]*$/)[0].length;
      ranges.push([m.index + lead, m.index + w.length - tail]);
    }
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var out = "", kept = [], at = 0;
    ranges.forEach(function (r) {
      if (r[0] < at) return; // inside a span already taken
      out += text.slice(at, r[0]) + "[[" + (kept.length + 1) + "]]";
      kept.push(text.slice(r[0], r[1]));
      at = r[1];
    });
    return { text: out + text.slice(at), kept: kept };
  }

  // Puts the kept text back. Throws if the AI dropped, repeated or invented a token.
  function restore(text, kept) {
    var seen = {};
    var out = text.replace(/\[\[(\d+)\]\]/g, function (t, n) {
      if (!kept[n - 1] && kept[n - 1] !== "") throw new Error("The AI added text TextMuse didn't expect. Try again.");
      seen[n] = (seen[n] || 0) + 1;
      return kept[n - 1];
    });
    for (var i = 1; i <= kept.length; i++) {
      if (seen[i] !== 1) throw new Error("The AI changed a part that must stay the same (" + kept[i - 1] + "). Nothing was changed. Try again.");
    }
    return out;
  }

  function endpoint(p, url) {
    if (!p.custom) return p.url;
    url = (url || "").trim().replace(/\/+$/, "");
    if (!/^https?:\/\//i.test(url)) throw new Error("Enter the address of your AI server, for example http://localhost:11434/v1");
    return /\/chat\/completions$/.test(url) ? url : url + "/chat/completions";
  }

  // o: { provider, key, model, url, strength, keepWordCount, protect, fetch }
  function rewrite(text, o) {
    var p = PROVIDERS[o.provider];
    if (!p) return Promise.reject(new Error("Pick an AI provider."));
    if (!p.custom && !(o.key || "").trim()) return Promise.reject(new Error("Enter your API key for " + p.name + "."));
    var url;
    try { url = endpoint(p, o.url); } catch (e) { return Promise.reject(e); }
    var masked = mask(text, o.protect);
    var words = root.TextMuse.countWords(text);
    var ask = (HOW[o.strength] || HOW.medium) +
      (o.keepWordCount !== false ? " Keep the length very close to the original (" + words + " words)." : "") +
      "\n\nText:\n" + masked.text;
    var model = (o.model || "").trim() || p.model;
    var key = (o.key || "").trim();
    var headers = { "Content-Type": "application/json" }, body;
    if (p.anthropic) {
      headers["x-api-key"] = key;
      headers["anthropic-version"] = "2023-06-01";
      headers["anthropic-dangerous-direct-browser-access"] = "true"; // allows a call from a web page
      body = { model: model, max_tokens: Math.min(16000, words * 4 + 1024), system: SYSTEM, messages: [{ role: "user", content: ask }] };
    } else {
      if (key) headers.Authorization = "Bearer " + key;
      body = { model: model, messages: [{ role: "system", content: SYSTEM }, { role: "user", content: ask }] };
    }
    var doFetch = o.fetch || root.fetch.bind(root);
    return doFetch(url, { method: "POST", headers: headers, body: JSON.stringify(body) }).then(function (res) {
      return res.text().then(function (raw) {
        var data = null;
        try { data = JSON.parse(raw); } catch (e) {}
        if (!res.ok) {
          var msg = data && (data.error && (data.error.message || data.error) || data.message || data.detail);
          if (Array.isArray(data) && data[0] && data[0].error) msg = data[0].error.message;
          if (res.status === 401 || res.status === 403) throw new Error(p.name + " didn't accept the API key.");
          throw new Error(p.name + " said: " + String(msg || "error " + res.status).slice(0, 200));
        }
        var choice = !p.anthropic && data && data.choices && data.choices[0];
        if ((p.anthropic ? data && data.stop_reason === "max_tokens" : choice && choice.finish_reason === "length"))
          throw new Error(p.name + " stopped before the end, so part of your text would be lost. Try a shorter text.");
        var out = p.anthropic
          ? (data && data.content || []).map(function (c) { return c.text || ""; }).join("")
          : choice && choice.message && choice.message.content;
        if (!out || !out.trim()) throw new Error(p.name + " sent back an empty answer. Try again or pick another model.");
        return restore(out.trim(), masked.kept);
      });
    }, function () {
      // Some providers (OpenAI) send a wrong-key error in a form the browser hides, so it lands here too.
      throw new Error("Couldn't reach " + p.name + (p.custom
        ? ". Check that your AI server is running and allows this page (for Ollama, set OLLAMA_ORIGINS)."
        : ", or it refused the key. Check the key and your connection."));
    });
  }

  root.TextMuseAI = { PROVIDERS: PROVIDERS, mask: mask, restore: restore, rewrite: rewrite };
})(typeof window !== "undefined" ? window : globalThis);
