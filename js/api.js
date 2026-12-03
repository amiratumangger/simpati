/* API: fetch ke GAS (text/plain, tanpa preflight), dedup in-flight, batcher baca, retry jaringan. */
(function () {
  var cfg = window.SIMPATI_CONFIG || {};
  var A = window.API = { token: null, onAuth: null, onNet: null, busy: 0, ms: 0 };
  var inflight = {}, epoch = 0, queue = [], timer = null;
  var READ = /^(boot|sync|riwayat)$/;

  A.url = function () { return cfg.GAS_URL || ''; };
  A.ok = function () { return /^https:\/\/script\.google(usercontent)?\.com\//.test(A.url()); };

  function err(res) {
    var e = new Error((res && res.message) || 'Terjadi kesalahan.');
    e.code = res && res.code; e.res = res;
    if (e.code === 'AUTH' && A.onAuth) A.onAuth(e);
    return e;
  }
  function net(e) { var x = new Error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.'); x.net = true; x.cause = e; return x; }

  function fetchJson(url, opt, timeout) {
    var ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var to = ac ? setTimeout(function () { ac.abort(); }, timeout || 40000) : 0;
    if (ac) opt.signal = ac.signal;
    A.busy++; if (A.onBusy) A.onBusy(A.busy);
    return fetch(url, opt).then(function (r) { return r.json(); }).then(function (j) {
      clearTimeout(to); A.busy--; if (A.onBusy) A.onBusy(A.busy);
      if (j && j.ms) A.ms = j.ms;
      if (A.onNet) A.onNet(true);
      return j;
    }, function (e) {
      clearTimeout(to); A.busy--; if (A.onBusy) A.onBusy(A.busy);
      if (A.onNet) A.onNet(false);
      throw net(e);
    });
  }

  function send(action, data, o) {
    o = o || {};
    var body = Object.assign({ action: action, token: A.token }, data || {});
    var tries = o.retry === undefined ? (READ.test(action) ? 2 : 0) : o.retry, n = 0;
    function once() {
      return fetchJson(A.url(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', credentials: 'omit' }, o.timeout)
        .then(function (j) { if (!j || !j.success) throw err(j); return j; })
        .catch(function (e) {
          if (e.net && n < tries) { n++; return new Promise(function (r) { setTimeout(r, 500 * Math.pow(2, n)); }).then(once); }
          throw e;
        });
    }
    return once();
  }

  function flush() {
    var q = queue; queue = []; timer = null;
    if (q.length === 1) { send(q[0].action, q[0].data).then(q[0].res, q[0].rej); return; }
    send('batch', { calls: q.map(function (x) { return Object.assign({ action: x.action }, x.data); }) }).then(function (r) {
      q.forEach(function (x, i) { var h = r.hasil[i]; if (h && h.success) x.res(h); else x.rej(err(h)); });
    }, function (e) { q.forEach(function (x) { x.rej(e); }); });
  }

  /** Panggil API. Baca: dedup + batch otomatis. Tulis: menaikkan epoch (membatalkan dedup lama). */
  A.call = function (action, data, o) {
    if (!READ.test(action)) { epoch++; return send(action, data, o); }
    var k = epoch + '|' + action + '|' + JSON.stringify(data || {});
    if (inflight[k]) return inflight[k];
    var p = new Promise(function (res, rej) {
      queue.push({ action: action, data: data, res: res, rej: rej });
      if (!timer) timer = setTimeout(flush, 0);
    });
    inflight[k] = p;
    var clear = function () { delete inflight[k]; };
    p.then(clear, clear);
    return p;
  };

  /** GET publik (tanpa token). */
  A.get = function (action) {
    var n = 0;
    function once() {
      return fetchJson(A.url() + '?action=' + encodeURIComponent(action), { method: 'GET', redirect: 'follow', credentials: 'omit' }, 30000)
        .then(function (j) { if (!j || !j.success) throw err(j); return j; })
        .catch(function (e) { if (e.net && n < 2) { n++; return new Promise(function (r) { setTimeout(r, 600 * n); }).then(once); } throw e; });
    }
    return once();
  };
  A.hangat = function () { if (A.ok()) fetch(A.url() + '?action=ping', { credentials: 'omit' }).catch(function () {}); };
})();
