/* UI: toast, modal, drawer, konfirmasi, grafik SVG, kartu statistik. */
(function () {
  var UI = window.UI = {};
  var esc = U.esc;

  // ---------- Toast ----------
  UI.toast = function (msg, type, ms) {
    var box = document.getElementById('toasts'); if (!box) return;
    var el = document.createElement('div'); el.className = 'toast ' + (type || 'ok');
    el.innerHTML = ic(type === 'err' ? 'alert' : type === 'warn' ? 'info' : 'checkc') + '<span>' + esc(msg) + '</span>';
    box.appendChild(el);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 200); }, ms || (type === 'err' ? 5500 : 3200));
  };

  // ---------- Modal ----------
  var modalCb = null;
  UI.modal = function (o) {
    var m = document.getElementById('modal'), ov = document.getElementById('ov');
    m.style.width = o.width || '';
    m.innerHTML = '<div class="modal-h"><h3>' + esc(o.title) + '</h3><button class="iconbtn" data-act="tutup" aria-label="Tutup">' + ic('x') + '</button></div>' +
      '<div class="modal-b">' + o.body + '</div>' + (o.foot ? '<div class="modal-f">' + o.foot + '</div>' : '');
    m.classList.add('on'); ov.classList.add('on'); modalCb = o.onClose || null;
    var f = m.querySelector('input:not([type=hidden]),select,textarea'); if (f && !o.noFocus) setTimeout(function () { f.focus(); }, 60);
    return m;
  };
  UI.tutupModal = function () {
    var m = document.getElementById('modal'); if (!m.classList.contains('on')) return;
    m.classList.remove('on'); if (!document.getElementById('drawer').classList.contains('on')) document.getElementById('ov').classList.remove('on');
    var cb = modalCb; modalCb = null; if (cb) cb();
  };
  UI.confirm = function (title, msg, label, danger) {
    return new Promise(function (res) {
      var done = false;
      UI.modal({ title: title, width: '440px', body: '<p style="color:var(--muted);line-height:1.6">' + msg + '</p>',
        foot: '<button class="btn line" data-act="tutup">Batal</button><button class="btn ' + (danger ? 'danger' : 'pri') + '" id="cf-ok">' + esc(label || 'Ya, lanjutkan') + '</button>',
        onClose: function () { if (!done) res(false); }, noFocus: true });
      document.getElementById('cf-ok').onclick = function () { done = true; UI.tutupModal(); res(true); };
    });
  };

  // ---------- Drawer ----------
  UI.drawer = function (html) {
    var d = document.getElementById('drawer'); d.innerHTML = html;
    d.classList.add('on'); document.getElementById('ov').classList.add('on');
  };
  UI.drawerIsi = function (html) { document.getElementById('drawer').innerHTML = html; };
  UI.tutupDrawer = function () {
    var d = document.getElementById('drawer'); if (!d.classList.contains('on')) return;
    d.classList.remove('on'); if (!document.getElementById('modal').classList.contains('on')) document.getElementById('ov').classList.remove('on');
    if (UI.onDrawerClose) UI.onDrawerClose();
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { UI.tutupModal(); UI.tutupDrawer(); } });

  // ---------- Komponen ----------
  UI.stat = function (warna, ikon, label, angka, kiri, kanan, extra) {
    return '<div class="stat ' + warna + '"><div class="t"><span>' + esc(label) + '</span><span class="ico">' + ic(ikon, 'sm') + '</span></div>' +
      '<div class="n">' + (typeof angka === 'number' ? U.num(angka) : esc(angka)) + '</div><div class="f">' + (kiri || '') + (kanan || '') + '</div></div>';
  };
  UI.empty = function (ikon, judul, teks, aksi) {
    return '<div class="empty"><div class="ico">' + ic(ikon, 'lg') + '</div><b>' + esc(judul) + '</b><span>' + esc(teks || '') + '</span>' + (aksi || '') + '</div>';
  };
  UI.skel = function (n, h) { var s = ''; for (var i = 0; i < n; i++) s += '<div class="skel" style="height:' + (h || 54) + 'px;margin-bottom:10px"></div>'; return s; };
  UI.pagination = function (page, pages, act) {
    var b = '', from = Math.max(1, page - 2), to = Math.min(pages, from + 4); from = Math.max(1, to - 4);
    b += '<button data-act="' + act + '" data-p="' + (page - 1) + '" ' + (page <= 1 ? 'disabled' : '') + ' aria-label="Sebelumnya">' + ic('chl', 'sm') + '</button>';
    for (var i = from; i <= to; i++) b += '<button data-act="' + act + '" data-p="' + i + '" class="' + (i === page ? 'on' : '') + '">' + i + '</button>';
    b += '<button data-act="' + act + '" data-p="' + (page + 1) + '" ' + (page >= pages ? 'disabled' : '') + ' aria-label="Berikutnya">' + ic('chr', 'sm') + '</button>';
    return '<div class="pages">' + b + '</div>';
  };

  function niceStep(max) {
    var s = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];
    for (var i = 0; i < s.length; i++) if (max / s[i] <= 5) return s[i];
    return 10000;
  }
  // ---------- Grafik area (garis halus + tooltip) ----------
  UI.area = function (pts, id) {
    var W = 520, H = 290, L = 34, R = 10, T = 14, B = 28, n = pts.length;
    var max = Math.max(4, Math.max.apply(null, pts.map(function (p) { return p.v; })));
    var step = niceStep(max);
    max = Math.ceil(max / step) * step;
    var pw = W - L - R, ph = H - T - B;
    var xs = pts.map(function (p, i) { return L + (n > 1 ? i / (n - 1) : 0.5) * pw; });
    var ys = pts.map(function (p) { return T + ph - (p.v / max) * ph; });
    var d = 'M' + xs[0] + ' ' + ys[0];
    for (var i = 0; i < n - 1; i++) { // Catmull-Rom → Bezier
      var p0 = i ? i - 1 : i, p3 = i + 2 < n ? i + 2 : i + 1, t = 0.18;
      var c1x = xs[i] + (xs[i + 1] - xs[p0]) * t, c1y = ys[i] + (ys[i + 1] - ys[p0]) * t;
      var c2x = xs[i + 1] - (xs[p3] - xs[i]) * t, c2y = ys[i + 1] - (ys[p3] - ys[i]) * t;
      c1y = Math.min(Math.max(c1y, T), T + ph); c2y = Math.min(Math.max(c2y, T), T + ph);
      d += ' C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ',' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ',' + xs[i + 1].toFixed(1) + ' ' + ys[i + 1].toFixed(1);
    }
    var g = '', k;
    for (k = 0; k <= max; k += step) { var y = T + ph - (k / max) * ph; g += '<line class="grid-l" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (L - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + k + '</text>'; }
    var lab = pts.map(function (p, i) { return (n <= 7 || i % 2 === 0 || i === n - 1) ? '<text x="' + xs[i] + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(p.label) + '</text>' : ''; }).join('');
    var uid = 'ga' + (id || '1');
    return '<div class="chart-wrap" data-chart="' + uid + '"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Grafik tren laporan masuk">' +
      '<defs><linearGradient id="' + uid + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#10B981" stop-opacity=".32"/><stop offset="1" stop-color="#10B981" stop-opacity="0"/></linearGradient></defs>' +
      g + '<path d="' + d + ' L' + xs[n - 1] + ' ' + (T + ph) + ' L' + xs[0] + ' ' + (T + ph) + ' Z" fill="url(#' + uid + ')"/>' +
      '<path d="' + d + '" fill="none" stroke="#10B981" stroke-width="2.5" stroke-linecap="round"/>' + lab +
      '<line class="hv-l" x1="0" x2="0" y1="' + T + '" y2="' + (T + ph) + '" stroke="#94A3B8" stroke-dasharray="3 4" opacity="0"/>' +
      '<circle class="hv-d" r="5" cx="0" cy="0" fill="#fff" stroke="#10B981" stroke-width="2.5" opacity="0"/></svg><div class="tip"></div></div>' +
      '<script type="application/json" class="chart-data">' + JSON.stringify({ xs: xs, ys: ys, pts: pts, W: W }) + '<\/script>';
  };
  document.addEventListener('mousemove', function (e) { hoverChart(e.target, e.clientX); }, { passive: true });
  document.addEventListener('touchmove', function (e) { if (e.touches[0]) hoverChart(e.target, e.touches[0].clientX); }, { passive: true });
  function hoverChart(el, cx) {
    var w = el.closest && el.closest('.chart-wrap'); if (!w) { U.$$('.chart-wrap .tip.on').forEach(function (t) { t.classList.remove('on'); }); U.$$('.hv-l,.hv-d').forEach(function (x) { x.setAttribute('opacity', 0); }); return; }
    var dataEl = w.nextElementSibling; if (!dataEl || !dataEl.classList.contains('chart-data')) return;
    var D = w._d || (w._d = JSON.parse(dataEl.textContent)), svg = w.querySelector('svg'), r = svg.getBoundingClientRect(), sc = r.width / D.W;
    var x = (cx - r.left) / sc, best = 0, bd = 1e9;
    D.xs.forEach(function (px, i) { var dd = Math.abs(px - x); if (dd < bd) { bd = dd; best = i; } });
    var ln = w.querySelector('.hv-l'), dot = w.querySelector('.hv-d'), tip = w.querySelector('.tip');
    ln.setAttribute('x1', D.xs[best]); ln.setAttribute('x2', D.xs[best]); ln.setAttribute('opacity', 1);
    dot.setAttribute('cx', D.xs[best]); dot.setAttribute('cy', D.ys[best]); dot.setAttribute('opacity', 1);
    tip.textContent = D.pts[best].label + ': ' + D.pts[best].v + ' laporan';
    tip.style.left = (D.xs[best] * sc) + 'px'; tip.style.top = (D.ys[best] * sc) + 'px'; tip.classList.add('on');
  }

  // ---------- Donat ----------
  UI.donut = function (items, pusat) {
    var tot = items.reduce(function (a, i) { return a + i.v; }, 0) || 1, off = 25, seg = '';
    items.forEach(function (it) {
      var p = it.v / tot * 100; if (p <= 0) return;
      seg += '<circle r="15.9155" cx="21" cy="21" fill="none" stroke="' + it.c + '" stroke-width="5.2" stroke-dasharray="' + Math.max(0, p - 0.6).toFixed(2) + ' ' + (100 - p + 0.6).toFixed(2) + '" stroke-dashoffset="' + off.toFixed(2) + '"/>';
      off -= p;
    });
    var svg = '<svg viewBox="0 0 42 42" width="170" height="170" role="img" aria-label="Sebaran status laporan"><circle r="15.9155" cx="21" cy="21" fill="none" stroke="#F1F5F9" stroke-width="5.2"/>' + seg +
      '<text x="21" y="20.5" text-anchor="middle" style="font-size:7px;font-weight:800;fill:#1E293B;font-family:inherit">' + esc(pusat !== undefined ? pusat : U.num(tot)) + '</text>' +
      '<text x="21" y="26" text-anchor="middle" style="font-size:2.6px;font-weight:700;fill:#94A3B8;font-family:inherit;letter-spacing:.1em">TOTAL</text></svg>';
    var lg = items.map(function (it) { return '<div><i style="background:' + it.c + '"></i>' + esc(it.label) + '<b>' + Math.round(it.v / tot * 100) + '%</b></div>'; }).join('');
    return '<div class="donut-w">' + svg + '<div class="legend">' + lg + '</div></div>';
  };
})();
