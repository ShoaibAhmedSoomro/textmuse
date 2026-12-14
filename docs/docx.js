/**
 * Open and save Word (.docx) files in the browser, offline, keeping their formatting.
 * A .docx is a zip of XML files; the text sits in <w:t> elements inside paragraphs (<w:p>).
 * Uses the browser's own DecompressionStream / CompressionStream, so no library is needed.
 * shortcut: no Zip64, so files over 4 GB are refused; fine for documents.
 */
(function (root) {
  "use strict";

  var W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  var TEXT_PARTS = /^word\/(document|footnotes|endnotes|header\d*|footer\d*)\.xml$/;

  // ---------------------------------------------------------------- zip
  function streamBytes(bytes, transform) {
    return new Response(new Blob([bytes]).stream().pipeThrough(transform)).arrayBuffer()
      .then(function (b) { return new Uint8Array(b); });
  }

  function readZip(buffer) {
    var bytes = new Uint8Array(buffer), view = new DataView(buffer);
    var end = -1;
    for (var i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
    }
    if (end < 0) return Promise.reject(new Error("This file isn't a Word document (.docx)."));
    var count = view.getUint16(end + 10, true), pos = view.getUint32(end + 16, true), jobs = [];
    var decoder = new TextDecoder();
    for (var n = 0; n < count; n++) {
      if (view.getUint32(pos, true) !== 0x02014b50) return Promise.reject(new Error("This Word file looks damaged."));
      var method = view.getUint16(pos + 10, true);
      var size = view.getUint32(pos + 20, true);
      var nameLen = view.getUint16(pos + 28, true), extraLen = view.getUint16(pos + 30, true), commentLen = view.getUint16(pos + 32, true);
      var local = view.getUint32(pos + 42, true);
      var name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      var start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      var raw = bytes.subarray(start, start + size);
      jobs.push((function (name, method, raw) {
        if (method === 0) return Promise.resolve({ name: name, data: raw });
        if (method === 8) return streamBytes(raw, new DecompressionStream("deflate-raw")).then(function (d) { return { name: name, data: d }; });
        return Promise.reject(new Error("This Word file uses a format TextMuse can't open."));
      })(name, method, raw));
      pos += 46 + nameLen + extraLen + commentLen;
    }
    return Promise.all(jobs);
  }

  var CRC = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(d) { var c = 0xFFFFFFFF; for (var i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

  function writeZip(entries) {
    var enc = new TextEncoder();
    return Promise.all(entries.map(function (e) {
      return streamBytes(e.data, new CompressionStream("deflate-raw")).then(function (z) { return { name: enc.encode(e.name), data: e.data, zip: z }; });
    })).then(function (files) {
      var chunks = [], central = [], offset = 0;
      files.forEach(function (f) {
        var crc = crc32(f.data);
        var head = new DataView(new ArrayBuffer(30));
        head.setUint32(0, 0x04034b50, true); head.setUint16(4, 20, true); head.setUint16(8, 8, true);
        head.setUint32(14, crc, true); head.setUint32(18, f.zip.length, true); head.setUint32(22, f.data.length, true);
        head.setUint16(26, f.name.length, true);
        var dir = new DataView(new ArrayBuffer(46));
        dir.setUint32(0, 0x02014b50, true); dir.setUint16(4, 20, true); dir.setUint16(6, 20, true); dir.setUint16(10, 8, true);
        dir.setUint32(16, crc, true); dir.setUint32(20, f.zip.length, true); dir.setUint32(24, f.data.length, true);
        dir.setUint16(28, f.name.length, true); dir.setUint32(42, offset, true);
        chunks.push(head, f.name, f.zip);
        central.push(dir, f.name);
        offset += 30 + f.name.length + f.zip.length;
      });
      var size = central.reduce(function (s, c) { return s + c.byteLength; }, 0);
      var end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
      end.setUint32(12, size, true); end.setUint32(16, offset, true);
      return new Blob(chunks.concat(central, [end]), { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    });
  }

  // ---------------------------------------------------------------- Word text
  // Each paragraph's own <w:t> elements (not those of a paragraph nested in a text box).
  function paragraphs(xml) {
    return Array.prototype.map.call(xml.getElementsByTagNameNS(W, "p"), function (p) {
      return Array.prototype.filter.call(p.getElementsByTagNameNS(W, "t"), function (t) {
        var up = t.parentNode;
        while (up && !(up.namespaceURI === W && up.localName === "p")) up = up.parentNode;
        return up === p;
      });
    });
  }

  function textOf(xml) {
    return paragraphs(xml).map(function (ts) { return ts.map(function (t) { return t.textContent; }).join(""); }).join("\n");
  }

  function open(buffer) {
    return readZip(buffer).then(function (entries) {
      var doc = entries.filter(function (e) { return e.name === "word/document.xml"; })[0];
      if (!doc) throw new Error("This file isn't a Word document (.docx).");
      var xml = new DOMParser().parseFromString(new TextDecoder().decode(doc.data), "application/xml");
      return { entries: entries, text: textOf(xml) };
    });
  }

  // Rewrites every text run with rewriteRun(text, textBeforeInParagraph) and returns the new file and its text.
  // A run that holds part of a protected span (e.g. a quote with one italic word) is left as it is.
  function save(file, rewriteRun, protect) {
    var dec = new TextDecoder(), enc = new TextEncoder(), text = "";
    var entries = file.entries.map(function (e) {
      if (!TEXT_PARTS.test(e.name)) return e;
      var src = dec.decode(e.data), decl = (src.match(/^<\?xml[^>]*\?>\s*/) || [""])[0];
      var xml = new DOMParser().parseFromString(src, "application/xml");
      paragraphs(xml).forEach(function (ts) {
        var full = ts.map(function (t) { return t.textContent; }).join("");
        var spans = root.TextMuse.protectedRanges(full, protect);
        var before = "";
        ts.forEach(function (t) {
          var old = t.textContent, start = before.length, end = start + old.length;
          var split = spans.some(function (r) { return r[0] < end && r[1] > start && (r[0] < start || r[1] > end); });
          var now = split ? old : rewriteRun(old, before);
          before += old;
          if (now === old) return;
          t.textContent = now;
          if (/^\s|\s$/.test(now)) t.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:space", "preserve");
        });
      });
      if (e.name === "word/document.xml") text = textOf(xml);
      var out = new XMLSerializer().serializeToString(xml);
      return { name: e.name, data: enc.encode(/^<\?xml/.test(out) ? out : decl + out) };
    });
    return writeZip(entries).then(function (blob) { return { blob: blob, text: text }; });
  }

  root.TextMuseDocx = { open: open, save: save };
})(window);
