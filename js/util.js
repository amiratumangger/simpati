/* Util: format, escape, CSV/XLSX (baca & tulis tanpa pustaka), cetak PDF. */
(function () {
  var U = window.U = {};

  U.esc = function (v) {
    return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  U.debounce = function (fn, ms) { var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); }; };
  U.num = function (n) { return new Intl.NumberFormat('id-ID').format(Number(n) || 0); };

  var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  U.BULAN = BULAN;
  U.tgl = function (iso, panjang) {
    var d = iso ? new Date(iso) : null;
    if (!d || isNaN(d)) return '—';
    var s = ('0' + d.getDate()).slice(-2) + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear();
    return panjang ? s + ', ' + ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2) : s;
  };
  U.tglIn = function (iso) { var d = new Date(iso); return isNaN(d) ? '' : d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  U.rel = function (iso) {
    var d = iso ? new Date(iso) : null; if (!d || isNaN(d)) return '';
    var s = Math.round((Date.now() - d.getTime()) / 1000);
    if (s < 45) return 'baru saja'; if (s < 3600) return Math.round(s / 60) + ' menit lalu';
    if (s < 86400) return Math.round(s / 3600) + ' jam lalu'; if (s < 86400 * 7) return Math.round(s / 86400) + ' hari lalu';
    return U.tgl(iso);
  };
  U.sapa = function () { var h = new Date().getHours(); return h < 11 ? 'Pagi' : h < 15 ? 'Siang' : h < 18 ? 'Sore' : 'Malam'; };
  U.ukuran = function (kb) { kb = Number(kb) || 0; return !kb ? '—' : kb >= 1024 ? (kb / 1024).toFixed(1).replace('.', ',') + ' MB' : kb + ' KB'; };
  U.init = function (nama) {
    var p = String(nama || '?').replace(/\b(dr|drs|dra|h|hj|ir|prof)\.?\s/gi, '').trim().split(/\s+/);
    return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
  };
  var WARNA = ['#10B981', '#0EA5E9', '#8B5CF6', '#F97316', '#EC4899', '#14B8A6', '#6366F1', '#EAB308'];
  U.warna = function (s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return WARNA[h % WARNA.length]; };
  U.av = function (nama, cls) { return '<span class="av ' + (cls || '') + '" style="background:' + U.warna(nama) + '">' + U.esc(U.init(nama)) + '</span>'; };
  U.unpack = function (p) {
    if (!p || !p.c) return [];
    var c = p.c, out = new Array(p.r.length);
    for (var i = 0; i < p.r.length; i++) { var o = {}, r = p.r[i]; for (var j = 0; j < c.length; j++) o[c[j]] = r[j]; out[i] = o; }
    return out;
  };
  U.stat = function (s) {
    return s === 'Terverifikasi' ? ['b-ok', 'Terverifikasi'] : s === 'Perlu Revisi' ? ['b-rev', 'Perlu Revisi'] : ['b-wait', 'Menunggu Verifikasi'];
  };
  U.badge = function (s) { var x = U.stat(s); return '<span class="badge ' + x[0] + '">' + x[1] + '</span>'; };
  U.unduh = function (blob, nama) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  };
  U.b64Blob = function (b64, mime) {
    var bin = atob(b64), n = bin.length, a = new Uint8Array(n);
    for (var i = 0; i < n; i++) a[i] = bin.charCodeAt(i);
    return new Blob([a], { type: mime || 'application/octet-stream' });
  };
  U.fileB64 = function (blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { var s = String(r.result); res(s.slice(s.indexOf(',') + 1)); };
      r.onerror = function () { rej(new Error('Gagal membaca berkas.')); };
      r.readAsDataURL(blob);
    });
  };

  // ---------- CSV ----------
  U.parseCSV = function (txt) {
    txt = String(txt).replace(/^﻿/, '');
    var first = txt.split(/\r?\n/)[0] || '', delim = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < txt.length; i++) {
      var ch = txt[i];
      if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === delim) { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  };

  // ---------- ZIP (store) & XLSX tulis ----------
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  var enc = new TextEncoder();
  U.zip = function (files) { // [{name, data(Uint8Array|string)}]
    var parts = [], central = [], off = 0, n = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true);
      h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true);
      c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length; n++;
    });
    var csz = central.reduce(function (a, b) { return a + b.length; }, 0);
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, csz, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: 'application/zip' });
  };
  function kolHuruf(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function xmlEsc(s) { return String(s).replace(/[&<>"\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, function (c) { return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : ''; }); }
  /** Tulis .xlsx sungguhan. Semua sel disimpan sebagai teks (NIP tidak berubah, tidak ada rumus). */
  U.xlsx = function (judul, header, rows, lebar) {
    var all = [header].concat(rows), sd = '';
    all.forEach(function (r, i) {
      sd += '<row r="' + (i + 1) + '">' + r.map(function (v, j) {
        if (v === '' || v === null || v === undefined) return '';
        return '<c r="' + kolHuruf(j) + (i + 1) + '" t="inlineStr"' + (i === 0 ? ' s="1"' : '') + '><is><t xml:space="preserve">' + xmlEsc(v) + '</t></is></c>';
      }).join('') + '</row>';
    });
    var cols = header.map(function (h, j) { return '<col min="' + (j + 1) + '" max="' + (j + 1) + '" width="' + ((lebar && lebar[j]) || Math.max(12, Math.min(40, String(h).length + 6))) + '" customWidth="1"/>'; }).join('');
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    var nm = xmlEsc(String(judul).replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31) || 'Data');
    return U.zip([
      { name: '[Content_Types].xml', data: X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { name: '_rels/.rels', data: X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', data: X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + nm + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', data: X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: 'xl/styles.xml', data: X + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF059669"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="49" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' },
      { name: 'xl/worksheets/sheet1.xml', data: X + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + cols + '</cols><sheetData>' + sd + '</sheetData></worksheet>' }
    ]).slice(0, undefined, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  };

  // ---------- XLSX baca (regex, DecompressionStream untuk deflate) ----------
  function inflate(u8) {
    if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('Browser ini belum mendukung baca .xlsx. Simpan sebagai CSV lalu impor.'));
    var ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter();
    w.write(u8); w.close();
    return new Response(ds.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function unxml(s) { return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (m, d) { return String.fromCharCode(+d); }).replace(/&amp;/g, '&'); }
  U.bacaXlsx = function (buf) {
    var u8 = new Uint8Array(buf), dv = new DataView(buf), dec = new TextDecoder();
    var eocd = -1; for (var i = u8.length - 22; i >= Math.max(0, u8.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return Promise.reject(new Error('Berkas bukan .xlsx yang valid.'));
    var n = dv.getUint16(eocd + 10, true), p = dv.getUint32(eocd + 16, true), ent = {};
    for (var k = 0; k < n; k++) {
      var nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
      ent[dec.decode(u8.subarray(p + 46, p + 46 + nl))] = { m: dv.getUint16(p + 10, true), cs: dv.getUint32(p + 20, true), off: dv.getUint32(p + 42, true) };
      p += 46 + nl + el + cl;
    }
    function ambil(nama) {
      var e = ent[nama]; if (!e) return Promise.resolve(null);
      var nl = dv.getUint16(e.off + 26, true), el = dv.getUint16(e.off + 28, true), s = e.off + 30 + nl + el, data = u8.subarray(s, s + e.cs);
      return (e.m === 0 ? Promise.resolve(data) : inflate(data)).then(function (d) { return dec.decode(d); });
    }
    return Promise.all([ambil('xl/sharedStrings.xml'), ambil('xl/workbook.xml'), ambil('xl/_rels/workbook.xml.rels')]).then(function (r) {
      var ss = [];
      if (r[0]) (r[0].match(/<si>[\s\S]*?<\/si>|<si\/>/g) || []).forEach(function (si) { ss.push(unxml((si.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || []).map(function (t) { return t.replace(/<[^>]+>/g, ''); }).join(''))); });
      var target = 'worksheets/sheet1.xml';
      try {
        var rid = (r[1].match(/<sheet [^>]*r:id="([^"]+)"/) || [])[1];
        var rel = r[2].match(new RegExp('<Relationship [^>]*Id="' + rid + '"[^>]*>'));
        var tg = rel && rel[0].match(/Target="([^"]+)"/); if (tg) target = tg[1].replace(/^\/?(xl\/)?/, '');
      } catch (e) { /* pakai sheet1 */ }
      return ambil('xl/' + target).then(function (x) {
        if (!x) throw new Error('Lembar kerja tidak ditemukan.');
        var rows = [];
        (x.match(/<row[ >][\s\S]*?<\/row>/g) || []).forEach(function (rw) {
          var arr = [];
          (rw.match(/<c [^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []).forEach(function (c) {
            var ref = (c.match(/ r="([A-Z]+)\d+"/) || [])[1]; if (!ref) return;
            var col = 0; for (var q = 0; q < ref.length; q++) col = col * 26 + ref.charCodeAt(q) - 64; col--;
            var t = (c.match(/ t="([^"]+)"/) || [])[1], v = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1], val = '';
            if (t === 's') val = ss[+v] || ''; else if (t === 'inlineStr') val = unxml((c.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || []).map(function (z) { return z.replace(/<[^>]+>/g, ''); }).join(''));
            else if (v !== undefined) val = unxml(v);
            arr[col] = val;
          });
          for (var z = 0; z < arr.length; z++) if (arr[z] === undefined) arr[z] = '';
          if (arr.some(function (c) { return String(c).trim() !== ''; })) rows.push(arr);
        });
        return rows;
      });
    });
  };

  // ---------- Cetak / simpan PDF lewat dialog cetak browser ----------
  U.cetak = function (judul, subjudul, header, rows, ringkas) {
    var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f);
    var d = f.contentWindow.document;
    d.open();
    d.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>' + U.esc(judul) + '</title><style>' +
      '@page{size:A4 landscape;margin:14mm}body{font-family:Arial,Helvetica,sans-serif;color:#1e293b;font-size:11px}' +
      'h1{font-size:18px;margin:0 0 2px;color:#047857}.m{color:#64748b;margin-bottom:12px}' +
      '.k{display:flex;gap:10px;margin:10px 0 14px}.k div{border:1px solid #e2e8f0;border-radius:8px;padding:8px 14px}.k b{display:block;font-size:16px}' +
      'table{border-collapse:collapse;width:100%}th{background:#059669;color:#fff;text-align:left;padding:6px 8px;font-size:10px}' +
      'td{border-bottom:1px solid #e2e8f0;padding:6px 8px;vertical-align:top}tr:nth-child(even) td{background:#f8fafc}' +
      '.f{margin-top:14px;color:#94a3b8;font-size:9px}</style></head><body><h1>' + U.esc(judul) + '</h1><div class="m">' + U.esc(subjudul) + '</div>' +
      (ringkas && ringkas.length ? '<div class="k">' + ringkas.map(function (k) { return '<div><b>' + U.esc(k[1]) + '</b>' + U.esc(k[0]) + '</div>'; }).join('') + '</div>' : '') +
      (header ? '<table><thead><tr>' + header.map(function (h) { return '<th>' + U.esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + U.esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' : '') +
      '<div class="f">Dicetak dari SIMPATI pada ' + U.tgl(new Date().toISOString(), true) + '</div></body></html>');
    d.close();
    var go = function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {} setTimeout(function () { f.remove(); }, 60000); };
    if (d.readyState === 'complete') setTimeout(go, 50); else f.onload = go;
  };
})();
