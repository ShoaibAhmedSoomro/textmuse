/**
 * TextMuse rewriting engine. Runs entirely in the browser (or Node): no network, no AI model.
 *
 * Three passes over the parts of the text that are safe to change:
 *   1. PHRASES   stiff or overused phrases  -> plainer wording
 *   2. STARTERS  repetitive sentence openers -> varied ones (only at the start of a sentence)
 *   3. WORDS     single words               -> single-word alternatives
 * Never changed: quotations, numbers, citations ([1], (Smith, 2020)), links, emails,
 * LaTeX maths and commands, `code`, and any words the user protects.
 * With keepWordCount on (the default), only alternatives with the same number of words are used,
 * so the word count cannot change.
 */
(function (root) {
  "use strict";

  // ---------------------------------------------------------------- rules
  // Keys are lower case. Alternatives must fit the same place in the sentence.
  var PHRASES = {
    "delve into": ["explore", "examine", "look into", "dig into"],
    "delves into": ["explores", "examines", "looks into", "digs into"],
    "delving into": ["exploring", "examining", "looking into", "digging into"],
    "delved into": ["explored", "examined", "looked into", "dug into"],
    "delve deeper into": ["look more closely at", "explore further", "dig further into"],
    "stands as a testament to": ["shows", "reflects", "proves"],
    "serves as a testament to": ["shows", "reflects", "proves"],
    "is a testament to": ["shows", "reflects", "proves"],
    "a testament to": ["proof of", "a sign of", "evidence of"],
    "plays a pivotal role in": ["is central to", "is key to", "drives", "plays a central part in", "is a key factor in"],
    "play a pivotal role in": ["are central to", "are key to", "drive", "play a central part in", "play a big part in"],
    "plays a crucial role in": ["is key to", "is central to", "is vital to", "plays a key part in", "is a key factor in"],
    "play a crucial role in": ["are key to", "are central to", "are vital to", "play a key part in", "play a big part in"],
    "plays a vital role in": ["is key to", "is central to", "matters in", "plays a big part in", "is a key factor in"],
    "plays a significant role in": ["shapes", "drives", "matters in", "plays a big part in", "is a major factor in"],
    "plays a key role in": ["is central to", "drives", "shapes", "plays a big part in", "is a key factor in"],
    "in today's fast-paced world": ["today", "these days", "nowadays"],
    "in today's fast-paced digital era": ["today", "these days", "nowadays"],
    "in today's digital age": ["today", "in the digital era", "these days"],
    "in today's digital era": ["today", "these days", "nowadays"],
    "rapidly evolving": ["fast-changing", "quickly changing", "constantly shifting"],
    "rapidly changing": ["fast-changing", "quickly shifting", "constantly changing"],
    "digital landscape": ["digital world", "digital space", "online world"],
    "competitive advantage": ["competitive edge"],
    "ethical implications": ["ethical consequences", "ethical effects", "moral implications"],
    "in the years to come": ["in the years ahead", "in the coming years", "in the years that follow", "for many years to come"],
    "can leverage": ["can use", "can harness", "can draw on"],
    "will ensure": ["will guarantee"],
    "significant improvements": ["real gains", "major gains", "clear improvements"],
    "in today's world": ["today", "these days", "nowadays", "in modern times", "in our time"],
    "in this day and age": ["today", "these days", "nowadays", "in the world of today"],
    "it is important to note that": ["note that", "notably,", "importantly,", "it is worth pointing out that"],
    "it is worth noting that": ["notably,", "note that", "interestingly,", "it is worth stressing that", "one should also note that"],
    "it should be noted that": ["note that", "notably,", "importantly,", "it is worth stressing that", "one should also note that"],
    "it is crucial to": ["we must", "it is vital to", "one must"],
    "it is essential to": ["we need to", "it is vital to", "one must"],
    "in order to": ["to", "so as to"],
    "due to the fact that": ["because", "since", "as", "for the simple reason that"],
    "owing to the fact that": ["because", "since", "as"],
    "despite the fact that": ["although", "though", "even though"],
    "a wide range of": ["many", "various", "a broad set of"],
    "a wide variety of": ["many", "various", "all kinds of"],
    "a plethora of": ["many", "plenty of", "lots of", "a wealth of", "a host of"],
    "a myriad of": ["many", "countless", "numerous", "a host of", "a wealth of"],
    "a multitude of": ["many", "numerous", "lots of", "a host of", "a great many"],
    "a significant number of": ["many", "a lot of", "plenty of"],
    "the vast majority of": ["most", "nearly all", "almost all", "the great majority of"],
    "a rich tapestry of": ["a rich mix of", "a wide blend of", "a broad range of"],
    "the rich tapestry of": ["the rich mix of", "the wide blend of", "the broad range of"],
    "in the realm of": ["in", "within", "in the field of"],
    "the realm of": ["the field of", "the world of", "the area of"],
    "navigate the complexities of": ["handle", "deal with", "work through"],
    "navigating the complexities of": ["handling", "dealing with", "working through"],
    "the ever-evolving landscape of": ["the changing world of", "the shifting field of"],
    "the landscape of": ["the field of", "the state of", "the world of"],
    "has the potential to": ["could", "can", "may", "has the capacity to"],
    "have the potential to": ["could", "can", "may", "have the capacity to"],
    "is able to": ["can"],
    "are able to": ["can"],
    "at the end of the day": ["in the end", "ultimately", "finally"],
    "in light of": ["given", "considering", "because of", "in view of"],
    "with regard to": ["about", "regarding", "on", "in relation to"],
    "with respect to": ["about", "regarding", "for", "in relation to"],
    "in terms of": ["regarding", "as for"],
    "in the context of": ["in", "within", "for", "within the scope of"],
    "a paradigm shift": ["a major change", "a big shift", "a turning point"],
    "paradigm shift": ["major change", "big shift", "turning point"],
    "embark on": ["start", "begin", "set out on"],
    "embarked on": ["started", "began", "set out on"],
    "shed light on": ["explain", "clarify", "reveal", "throw light on", "cast light on"],
    "sheds light on": ["explains", "clarifies", "reveals", "throws light on", "casts light on"],
    "pave the way for": ["open the door to", "lead to", "enable"],
    "paves the way for": ["opens the door to", "leads to", "enables"],
    "a crucial aspect of": ["a key part of", "a vital part of"],
    "an integral part of": ["a key part of", "a core part of", "central to"],
    "on the other hand,": ["by contrast,", "then again,", "conversely,", "on the flip side,"],
    "as a matter of fact,": ["in fact,", "actually,", "indeed,"],
    "each and every": ["every", "each", "all"],
    "first and foremost,": ["first,", "above all,", "to begin,", "first of all,"],
    "last but not least,": ["finally,", "lastly,", "and finally,", "and last of all,"],
    "cannot be overstated": ["is huge", "is hard to exaggerate", "is clear"],
    "cannot be overlooked": ["matters", "deserves attention", "is important"],
    "serves as": ["acts as", "works as", "is"],
    "serve as": ["act as", "work as", "are"],
    "served as": ["acted as", "worked as", "was"]
  };

  // Only replaced at the start of a sentence.
  var STARTERS = {
    "furthermore,": ["also,", "besides,", "further,", "plus,", "what is more,", "in addition,"],
    "moreover,": ["also,", "besides,", "further,", "plus,", "on top of that,", "in addition,"],
    "additionally,": ["also,", "besides,", "further,", "plus,", "in addition,", "on top of this,"],
    "in addition,": ["also,", "besides,", "on top of that,", "what's more,", "beyond this,"],
    "in conclusion,": ["overall,", "finally,", "to wrap up,", "in short,"],
    "in summary,": ["overall,", "briefly,", "in short,", "to sum up,"],
    "to summarize,": ["overall,", "briefly,", "in short,"],
    "ultimately,": ["finally,", "overall,", "in the end,"],
    "consequently,": ["so,", "therefore,", "as a result,"],
    "therefore,": ["so,", "thus,", "for this reason,"],
    "thus,": ["so,", "therefore,", "hence,"],
    "hence,": ["so,", "therefore,", "thus,"],
    "nevertheless,": ["still,", "yet,", "even so,"],
    "nonetheless,": ["still,", "yet,", "even so,"],
    "however,": ["still,", "yet,", "even so,"],
    "importantly,": ["crucially,", "notably,", "above all,"],
    "notably,": ["in particular,", "especially,", "importantly,"],
    "overall,": ["in general,", "all in all,", "broadly,"],
    "indeed,": ["in fact,", "truly,", "really,"],
    "specifically,": ["in particular,", "namely,", "precisely,"],
    "similarly,": ["likewise,", "in the same way,", "equally,"],
    "conversely,": ["by contrast,", "on the flip side,", "instead,"],
    "initially,": ["at first,", "first,", "to begin,"],
    "subsequently,": ["later,", "then,", "afterwards,"]
  };

  // Single word -> single-word alternatives (so these never change the word count).
  var WORDS = {
    "utilize": ["use", "employ"], "utilizes": ["uses", "employs"], "utilized": ["used", "employed"], "utilizing": ["using", "employing"],
    "utilise": ["use", "employ"], "utilises": ["uses", "employs"], "utilised": ["used", "employed"], "utilising": ["using", "employing"],
    "demonstrate": ["show", "prove", "reveal"], "demonstrates": ["shows", "proves", "reveals"], "demonstrated": ["showed", "proved", "revealed"], "demonstrating": ["showing", "proving", "revealing"],
    "facilitate": ["enable", "support", "drive"], "facilitates": ["enables", "supports", "drives"], "facilitated": ["enabled", "supported"],
    "enhance": ["improve", "boost", "strengthen"], "enhances": ["improves", "boosts", "strengthens"], "enhanced": ["improved", "boosted", "strengthened"], "enhancing": ["improving", "boosting", "strengthening"],
    "leverages": ["uses", "harnesses"], "leveraged": ["used", "harnessed"], "leveraging": ["using", "harnessing"],
    "fosters": ["builds", "encourages", "supports"], "fostered": ["built", "encouraged", "supported"], "fostering": ["building", "encouraging", "supporting"],
    "underscore": ["stress", "highlight"], "underscores": ["stresses", "highlights"], "underscored": ["stressed", "highlighted"],
    "showcase": ["show", "display"], "showcases": ["shows", "displays"], "showcased": ["showed", "displayed"], "showcasing": ["showing", "displaying"],
    "commence": ["begin", "start"], "commences": ["begins", "starts"], "commenced": ["began", "started"],
    "obtain": ["get", "gain", "acquire"], "obtains": ["gets", "gains", "acquires"], "obtained": ["got", "gained", "acquired"],
    "acquire": ["gain", "get"], "acquired": ["gained", "got"],
    "possess": ["have", "hold"], "possesses": ["has", "holds"],
    "require": ["need"], "requires": ["needs"], "required": ["needed"],
    "assist": ["help", "support"], "assists": ["helps", "supports"], "assisted": ["helped", "supported"],
    "indicate": ["show", "suggest", "signal"], "indicates": ["shows", "suggests", "signals"], "indicated": ["showed", "suggested", "signalled"],
    "illustrate": ["show", "depict"], "illustrates": ["shows", "depicts"], "illustrated": ["showed", "depicted"],
    "examine": ["study", "inspect", "explore"], "examines": ["studies", "inspects", "explores"], "examined": ["studied", "inspected", "explored"],
    "analyze": ["study", "examine", "assess"], "analyzes": ["studies", "examines", "assesses"], "analyzed": ["studied", "examined", "assessed"],
    "analyse": ["study", "examine", "assess"], "analysed": ["studied", "examined", "assessed"],
    "evaluate": ["assess", "judge", "review"], "evaluates": ["assesses", "judges", "reviews"], "evaluated": ["assessed", "judged", "reviewed"],
    "identify": ["find", "spot", "pinpoint"], "identifies": ["finds", "spots", "pinpoints"], "identified": ["found", "spotted", "pinpointed"],
    "emphasize": ["stress", "highlight"], "emphasizes": ["stresses", "highlights"], "emphasized": ["stressed", "highlighted"],
    "emphasise": ["stress", "highlight"], "emphasises": ["stresses", "highlights"], "emphasised": ["stressed", "highlighted"],
    "provide": ["give", "offer", "supply"], "provides": ["gives", "offers", "supplies"],
    
    
    "implement": ["apply", "adopt"], "implements": ["applies", "adopts"], "implemented": ["applied", "adopted"],
    "constructed": ["built", "created"],
    "attempted": ["tried"],
    "purchased": ["bought"],
    "significant": ["notable", "major", "marked"], "significantly": ["notably", "markedly", "greatly"],
    "substantial": ["large", "major", "considerable"], "substantially": ["greatly", "considerably", "largely"],
    "numerous": ["many", "countless"],
    "various": ["several", "different", "diverse"],
    "approximately": ["about", "roughly", "around"],
    "additional": ["extra", "further", "more"],
    "sufficient": ["enough", "adequate"],
    "optimal": ["best", "ideal"],
    "primarily": ["mainly", "chiefly", "largely"],
    "crucial": ["key", "vital", "critical"],
    "pivotal": ["key", "central", "decisive"],
    "essential": ["vital", "key", "necessary"],
    "robust": ["strong", "solid", "sturdy"],
    "comprehensive": ["thorough", "complete", "full"],
    "multifaceted": ["complex", "varied"],
    "intricate": ["complex", "detailed"],
    "meticulous": ["careful", "thorough"], "meticulously": ["carefully", "thoroughly"],
    "seamless": ["smooth", "easy"], "seamlessly": ["smoothly", "easily"],
    "innovative": ["new", "original", "inventive"],
    "cutting-edge": ["advanced", "modern", "leading"],
    "ever-evolving": ["changing", "shifting", "evolving"],
    "ever-changing": ["shifting", "changing"],
    "paramount": ["vital", "supreme", "central"],
    "commendable": ["admirable", "impressive"],
    "evident": ["clear", "plain", "obvious"],
    "apparent": ["clear", "obvious"],
    "effective": ["useful", "successful"],
    
    "frequently": ["often", "regularly"],
    "rapidly": ["quickly", "swiftly"],
    "subsequently": ["later", "afterwards", "then"],
    
    
    "individuals": ["people"],
    "methodology": ["method", "approach"], "methodologies": ["methods", "approaches"],
    "concept": ["idea", "notion"], "concepts": ["ideas", "notions"],
    "aspect": ["part", "side", "facet"], "aspects": ["parts", "sides", "facets"],
    
    "realm": ["field", "area", "world"],
    "tapestry": ["mix", "blend", "web"],
    
    "myriad": ["countless", "many"],
    "plethora": ["wealth", "host", "range"],
    "endeavor": ["effort", "attempt"], "endeavors": ["efforts", "attempts"],
    "endeavour": ["effort", "attempt"], "endeavours": ["efforts", "attempts"],
    "nuanced": ["subtle", "detailed"],
    "holistic": ["complete", "whole", "overall"],
    "synergy": ["teamwork", "cooperation"],
    "elucidate": ["explain", "clarify"], "elucidates": ["explains", "clarifies"],
    "ameliorate": ["improve", "ease"],
    "commonly": ["often", "usually", "widely"],
    "particularly": ["especially", "notably"],
    "increasingly": ["more", "progressively"],
    "fundamental": ["basic", "core", "central"], "fundamentally": ["basically", "deeply", "essentially"]
  };

  var STRENGTH = {
    light: { phrase: 0.8, starter: 0.5, word: 0.2 },
    medium: { phrase: 1, starter: 0.85, word: 0.6 },
    strong: { phrase: 1, starter: 1, word: 1 }
  };

  // ---------------------------------------------------------------- helpers
  function hash(str) { // FNV-1a
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function rng(seed) { // mulberry32: same text + same seed = same result
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Whitespace-separated pieces that contain a letter or digit (a lone dash or symbol is not a word).
  function countWords(s) {
    var n = 0, parts = s.split(/\s+/);
    for (var i = 0; i < parts.length; i++) if (/[\p{L}\p{N}]/u.test(parts[i])) n++;
    return n;
  }

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  function norm(s) { return s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " "); }

  function matchCase(orig, rep) {
    var letters = orig.replace(/[^\p{L}]/gu, "");
    if (letters.length > 1 && letters === letters.toUpperCase()) return rep.toUpperCase();
    if (/^\p{Lu}/u.test(orig)) return rep.charAt(0).toUpperCase() + rep.slice(1);
    return rep;
  }

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // Phrase keys -> one regex, longest first so "delve deeper into" wins over "delve into".
  function buildRegex(keys, startOnly, atPartStart) {
    var body = keys.slice().sort(function (a, b) { return b.length - a.length; }).map(function (k) {
      return escapeRe(k).replace(/'/g, "['’]").replace(/ /g, "\\s+") + (/[,]$/.test(k) ? "" : "(?![\\p{L}\\p{N}'’-])");
    }).join("|");
    var before = startOnly
      ? "(?<=" + (atPartStart ? "^|" : "") + "[.!?][\"”’')\\]]?\\s+|\\n\\s*)"
      : "(?<![\\p{L}\\p{N}'’-])";
    return new RegExp(before + "(?:" + body + ")", "giu");
  }

  var RE_PHRASES = buildRegex(Object.keys(PHRASES), false);
  var RE_WORDS = buildRegex(Object.keys(WORDS), false);
  var RE_STARTERS_ANY = buildRegex(Object.keys(STARTERS), true, true);
  var RE_STARTERS_MID = buildRegex(Object.keys(STARTERS), true, false);

  // Text that is never changed. Order matters: longer constructs first.
  var PROTECTED = [
    /```[\s\S]*?```/.source,                         // fenced code
    /`[^`\n]*`/.source,                              // inline code
    /\$\$[\s\S]*?\$\$/.source,                       // display maths
    /\$[^$\n]+\$/.source,                            // inline maths
    /\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/.source,      // \( \) and \[ \]
    /\\begin\{(?:equation|align|gather|multline|eqnarray|math|displaymath|verbatim|lstlisting|minted|tabular)\*?\}[\s\S]*?\\end\{(?:equation|align|gather|multline|eqnarray|math|displaymath|verbatim|lstlisting|minted|tabular)\*?\}/.source, // maths, code and table environments
    /^%.*$/.source,                                   // LaTeX comments
    /\\[a-zA-Z]+\*?(?:\[[^\]\n]*\])?(?:\{[^{}\n]*\})*/.source, // LaTeX commands with arguments
    /https?:\/\/\S+|www\.\S+/.source,                // links
    /[\w.+-]+@[\w-]+\.[\w.-]+/.source,               // emails
    /statistically (?:in)?significant(?:ly)?/.source,   // a technical term, not a style choice
    /\[\d+(?:\s*[,–-]\s*\d+)*\]/.source,             // [1], [2-4]
    /\([A-Z][\p{L}'’-]+(?: et al\.)?(?: (?:and|&) [A-Z][\p{L}'’-]+)?,? \d{4}[a-z]?(?:[,;] [^)]{1,40})?\)/.source, // (Smith, 2020)
    /“[^”]*”/.source,                                // quotations
    /"[^"\n]*"/.source
  ];

  function splitProtected(text, terms) {
    var src = PROTECTED.slice();
    var extra = (terms || []).map(function (t) { return t.trim(); }).filter(Boolean)
      .sort(function (a, b) { return b.length - a.length; })
      .map(function (t) { return "(?<![\\p{L}\\p{N}])" + escapeRe(t) + "(?![\\p{L}\\p{N}])"; });
    if (extra.length) src.unshift(extra.join("|"));
    var re = new RegExp(src.join("|"), "gimu");
    var parts = [], last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) parts.push({ text: text.slice(last, m.index) });
      parts.push({ text: m[0], locked: true });
      last = re.lastIndex;
      if (m[0] === "") re.lastIndex++;
    }
    if (last < text.length) parts.push({ text: text.slice(last) });
    return parts;
  }

  function isSentenceStart(before) {
    return before === "" || /(?:[.!?]["”’')\]]?\s+|\n\s*)$/.test(before);
  }

  // Runs one pass over every unchanged, unlocked part, splitting it around replacements.
  function pass(parts, pick, regexFor, context) {
    var out = [], before = context || "";
    parts.forEach(function (p) {
      if (p.locked || p.from !== undefined) { out.push(p); before = (before + p.text).slice(-24); return; }
      var re = regexFor(isSentenceStart(before.slice(-24))), last = 0, m, t = p.text;
      re.lastIndex = 0;
      while ((m = re.exec(t))) {
        var rep = pick(m[0], (before + t.slice(0, m.index)).slice(-24));
        if (rep !== null && rep !== m[0]) {
          if (m.index > last) out.push({ text: t.slice(last, m.index) });
          out.push({ text: rep, from: m[0] });
          last = re.lastIndex;
        }
      }
      if (last < t.length) out.push({ text: t.slice(last) });
      before = (before + t).slice(-24); // only the end matters; keeps long texts fast
    });
    return out;
  }

  // ---------------------------------------------------------------- main
  function rewrite(input, options) {
    var o = options || {};
    var keep = o.keepWordCount !== false;
    var level = STRENGTH[o.strength] || STRENGTH.medium;
    var random = rng(o.seed !== undefined ? o.seed : hash(input));
    var used = o.used || {}; // replacement -> times used, so the same word isn't picked again and again
    var context = o.before || ""; // text just before this piece (Word splits paragraphs into runs)

    var hidden = (input.match(/[\u200B\u2060\uFEFF\u00AD]/g) || []).length;
    var text = input.replace(/[\u200B\u2060\uFEFF\u00AD]/g, "");

    function chooser(table, chance) {
      return function (match, before) {
        if (random() >= chance) return null;
        var lower = match.replace(/[^\p{L}]/gu, "");
        if (/^\p{Lu}/u.test(match) && lower !== lower.toUpperCase() && !isSentenceStart(before)) return null; // a name, e.g. "Foster (2019)"
        var alts = table[norm(match).replace(/\s+$/, "")];
        if (!alts) return null;
        var n = countWords(match);
        var article = (before.match(/\b(an?)\s+$/i) || [])[1];
        alts = alts.filter(function (a) {
          if (keep && countWords(a) !== n) return false;
          // shortcut: guesses the sound from the first letter; every "u" alternative here sounds like "you" (a useful)
          if (article) return (article.toLowerCase() === "an") === /^[aeio]/i.test(a);
          return true;
        });
        if (!alts.length) return null;
        var fewest = Math.min.apply(null, alts.map(function (a) { return used[a] || 0; }));
        alts = alts.filter(function (a) { return (used[a] || 0) === fewest; });
        var rep = alts[Math.floor(random() * alts.length)];
        used[rep] = (used[rep] || 0) + 1;
        return matchCase(match, rep);
      };
    }

    var parts = splitProtected(text, o.protect);
    parts = pass(parts, chooser(PHRASES, level.phrase), function () { return RE_PHRASES; }, context);
    parts = pass(parts, chooser(STARTERS, level.starter), function (atStart) { return atStart ? RE_STARTERS_ANY : RE_STARTERS_MID; }, context);
    parts = pass(parts, chooser(WORDS, level.word), function () { return RE_WORDS; }, context);
    if (o.fixDashes !== false) {
      // Same line only. With keepWordCount only spaced dashes: "word—word" -> "word, word" would add a word.
      var dash = keep ? /(?<=\S)[ \t]+—[ \t]+(?=\S)/g : /(?<=\S)[ \t]*—[ \t]*(?=\S)/g;
      parts = pass(parts, function () { return ", "; }, function () { return dash; }, context);
    }

    var out = "", html = "", changes = 0;
    parts.forEach(function (p) {
      out += p.text;
      if (p.from !== undefined) {
        changes++;
        html += '<mark title="was: ' + escapeHtml(p.from) + '">' + escapeHtml(p.text) + "</mark>";
      } else {
        html += escapeHtml(p.text);
      }
    });
    return { text: out, html: html, changes: changes, hidden: hidden, wordsBefore: countWords(input), wordsAfter: countWords(out) };
  }

  // [start, end] of every span that is never changed, for callers that rewrite text in pieces (Word runs).
  function protectedRanges(text, terms) {
    var at = 0, out = [];
    splitProtected(text, terms).forEach(function (p) { if (p.locked) out.push([at, at + p.text.length]); at += p.text.length; });
    return out;
  }

  root.TextMuse = { rewrite: rewrite, countWords: countWords, protectedRanges: protectedRanges, rules: { PHRASES: PHRASES, STARTERS: STARTERS, WORDS: WORDS } };
})(typeof window !== "undefined" ? window : globalThis);
