/* Store: state di memori + snapshot lokal, turunan statistik, sinkronisasi adaptif. Navigasi tidak menunggu jaringan. */
(function () {
  var $ = U;
  var St = window.St = {
    user: null, coachee: [], laporan: [], agenda: [], cfg: {}, ver: '', folder: '',
    cmap: {}, lmap: {}, me: null, loaded: false, lastWrite: 0, subs: [], seenKey: ''
  };
  var KEY = 'simpati.sess', SNAP = 'simpati.snap.';
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }

  St.on = function (fn) { St.subs.push(fn); };
  St.emit = function (what) { St.subs.forEach(function (f) { try { f(what); } catch (e) { console.error(e); } }); };

  // ---------- Sesi ----------
  St.sesi = function () { try { return JSON.parse(ls(KEY) || ss(KEY) || 'null'); } catch (e) { return null; } };
  St.simpanSesi = function (token, user, ingat) {
    var v = JSON.stringify({ token: token, user: user });
    ls(KEY, null); ss(KEY, null);
    if (ingat === false) ss(KEY, v); else ls(KEY, v);
    API.token = token; St.user = user;
  };
  St.keluar = function () {
    var e = St.user && St.user.email;
    ls(KEY, null); ss(KEY, null);
    if (e) ls(SNAP + e, null);
    API.token = null; St.user = null; St.reset();
  };
  St.reset = function () { St.coachee = []; St.laporan = []; St.agenda = []; St.cfg = {}; St.ver = ''; St.folder = ''; St.loaded = false; St.cmap = {}; St.lmap = {}; St.me = null; };

  // ---------- Data ----------
  var T0 = { 'Terverifikasi': 1, 'Menunggu Verifikasi': 1, 'Perlu Revisi': 1 };
  St.index = function () {
    St.cmap = {}; St.lmap = {};
    St.coachee.forEach(function (c) { St.cmap[c.ID_Coachee] = c; c._q = (c.Nama + ' ' + c.Email + ' ' + c.NIP + ' ' + c.Instansi + ' ' + c.Angkatan + ' ' + c.Coach + ' ' + c.Jabatan).toLowerCase(); });
    St.laporan.forEach(function (l) {
      St.lmap[l.ID_Laporan] = l;
      var c = St.cmap[l.ID_Coachee] || {};
      l._c = c; l._t = Date.parse(l.Tanggal_Unggah) || 0;
      l._q = (l.Judul + ' ' + (c.Nama || '') + ' ' + (c.NIP || '') + ' ' + (c.Instansi || '') + ' ' + (c.Angkatan || '') + ' ' + l.ID_Laporan).toLowerCase();
      if (!T0[l.Status_Verifikasi]) l.Status_Verifikasi = 'Menunggu Verifikasi';
    });
    St.laporan.sort(function (a, b) { return b._t - a._t; });
    St.me = St.user && St.user.role === 'Coachee' ? (St.coachee[0] || null) : null;
  };
  St.apply = function (r, dariCache) {
    St.coachee = U.unpack(r.coachee); St.laporan = U.unpack(r.laporan); St.agenda = U.unpack(r.agenda);
    St.cfg = r.cfg || {}; St.ver = r.ver || ''; St.folder = r.folder || '';
    if (r.user) St.user = r.user;
    St.index(); St.loaded = true;
    if (!dariCache) St.save();
    St.emit('data');
  };
  var saveT;
  St.save = function () {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      if (!St.user) return;
      try {
        var s = JSON.stringify({ coachee: St.coachee.map(strip), laporan: St.laporan.map(strip), agenda: St.agenda, cfg: St.cfg, ver: St.ver, folder: St.folder, user: St.user });
        if (s.length < 3.5e6) ls(SNAP + St.user.email, s);
      } catch (e) { /* kuota penuh: abaikan */ }
    }, 600);
  };
  function strip(o) { var x = {}; for (var k in o) if (k[0] !== '_') x[k] = o[k]; return x; }
  St.muatSnap = function () {
    try {
      var s = JSON.parse(ls(SNAP + St.user.email) || 'null'); if (!s) return false;
      St.coachee = s.coachee; St.laporan = s.laporan; St.agenda = s.agenda; St.cfg = s.cfg || {}; St.ver = s.ver || ''; St.folder = s.folder || '';
      St.index(); St.loaded = true; return true;
    } catch (e) { return false; }
  };

  St.refresh = function () {
    var t0 = Date.now();
    return API.call('boot').then(function (r) {
      if (t0 < St.lastWrite) { setTimeout(St.refresh, 800); return; } // data sebelum tulis terakhir: abaikan
      St.apply(r);
    });
  };
  St.tulis = function () { St.lastWrite = Date.now(); };

  St.setLaporan = function (row) { // sisipkan / perbarui satu laporan dari respons server
    var i = St.laporan.findIndex(function (l) { return l.ID_Laporan === row.ID_Laporan; });
    if (i < 0) St.laporan.push(row); else St.laporan[i] = row;
    St.index(); St.save(); St.emit('data');
  };
  St.hapusLaporan = function (id) { St.laporan = St.laporan.filter(function (l) { return l.ID_Laporan !== id; }); St.index(); St.save(); St.emit('data'); };

  // ---------- Turunan (dihitung lokal = klik instan) ----------
  St.coacheeAktif = function () { return St.coachee.filter(function (c) { return c.Peran === 'Coachee' && c.Status_Aktif === 'Aktif'; }); };
  St.angkatan = function () { var s = {}; St.coachee.forEach(function (c) { if (c.Angkatan) s[c.Angkatan] = 1; }); return Object.keys(s).sort().reverse(); };
  St.hitung = function (list) {
    var o = { total: list.length, ok: 0, wait: 0, rev: 0 };
    list.forEach(function (l) { if (l.Status_Verifikasi === 'Terverifikasi') o.ok++; else if (l.Status_Verifikasi === 'Perlu Revisi') o.rev++; else o.wait++; });
    return o;
  };
  St.stats = function () {
    var h = St.hitung(St.laporan), ca = St.coacheeAktif(), now = new Date(), bulan = now.getFullYear() * 12 + now.getMonth(), minggu = Date.now() - 7 * 864e5;
    var punya = {}; St.laporan.forEach(function (l) { punya[l.ID_Coachee] = 1; });
    var sudah = ca.filter(function (c) { return punya[c.ID_Coachee]; }).length;
    var lapBulan = 0, lapBulanLalu = 0, okMinggu = 0;
    St.laporan.forEach(function (l) {
      var d = new Date(l._t), b = d.getFullYear() * 12 + d.getMonth();
      if (b === bulan) lapBulan++; else if (b === bulan - 1) lapBulanLalu++;
      if (l.Status_Verifikasi === 'Terverifikasi' && (Date.parse(l.Tanggal_Verifikasi) || 0) > minggu) okMinggu++;
    });
    return {
      coachee: ca.length, coacheeBulanIni: ca.filter(function (c) { var d = new Date(c.Dibuat); return d.getFullYear() * 12 + d.getMonth() === bulan; }).length,
      laporan: h.total, ok: h.ok, wait: h.wait, rev: h.rev, okMinggu: okMinggu,
      rate: ca.length ? Math.round(sudah / ca.length * 100) : 0, sudah: sudah, belum: Math.max(0, ca.length - sudah),
      growth: lapBulanLalu ? Math.round((lapBulan - lapBulanLalu) / lapBulanLalu * 1000) / 10 : null, lapBulan: lapBulan
    };
  };
  /** Tren laporan masuk: 'bulan' = 12 bulan terakhir, 'minggu' = 12 minggu terakhir. */
  St.tren = function (mode, list) {
    list = list || St.laporan;
    var out = [], now = new Date(), i;
    if (mode === 'minggu') {
      var end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
      for (i = 11; i >= 0; i--) { var a = end - (i + 1) * 7 * 864e5, b = end - i * 7 * 864e5, d = new Date(b - 864e5);
        out.push({ label: d.getDate() + ' ' + U.BULAN[d.getMonth()], a: a, b: b, v: 0 }); }
      list.forEach(function (l) { for (var k = 0; k < out.length; k++) if (l._t >= out[k].a && l._t < out[k].b) { out[k].v++; break; } });
    } else {
      for (i = 11; i >= 0; i--) { var m = new Date(now.getFullYear(), now.getMonth() - i, 1); out.push({ label: U.BULAN[m.getMonth()], key: m.getFullYear() * 12 + m.getMonth(), v: 0 }); }
      list.forEach(function (l) { var d = new Date(l._t), k = d.getFullYear() * 12 + d.getMonth(); for (var j = 0; j < out.length; j++) if (out[j].key === k) { out[j].v++; break; } });
    }
    return out;
  };
  St.sebaran = function () {
    var s = St.stats();
    return [
      { k: 'ok', label: 'Terverifikasi', v: s.ok, c: '#10B981' },
      { k: 'wait', label: 'Menunggu', v: s.wait, c: '#F59E0B' },
      { k: 'rev', label: 'Perlu Revisi', v: s.rev, c: '#EF4444' },
      { k: 'belum', label: 'Belum Mengumpulkan', v: s.belum, c: '#CBD5E1' }
    ];
  };
  St.notif = function () {
    var out = [];
    if (St.user && St.user.role === 'Admin') {
      St.laporan.filter(function (l) { return l.Status_Verifikasi === 'Menunggu Verifikasi'; }).slice(0, 8).forEach(function (l) {
        out.push({ id: l.ID_Laporan, t: l._t, ic: 'doc', judul: (l._c.Nama || 'Coachee') + ' mengunggah laporan', sub: l.Judul });
      });
    } else {
      St.laporan.filter(function (l) { return l.Tanggal_Verifikasi; }).sort(function (a, b) { return Date.parse(b.Tanggal_Verifikasi) - Date.parse(a.Tanggal_Verifikasi); }).slice(0, 8).forEach(function (l) {
        out.push({ id: l.ID_Laporan, t: Date.parse(l.Tanggal_Verifikasi), ic: l.Status_Verifikasi === 'Terverifikasi' ? 'checkc' : 'alert',
          judul: l.Status_Verifikasi === 'Terverifikasi' ? 'Laporan terverifikasi' : 'Laporan perlu revisi', sub: l.Judul });
      });
    }
    return out;
  };
  St.notifBaru = function () {
    var seen = Number(ls('simpati.seen.' + (St.user && St.user.email)) || 0);
    return St.notif().filter(function (n) { return n.t > seen; }).length;
  };
  St.notifDibaca = function () { ls('simpati.seen.' + St.user.email, String(Date.now())); };

  // ---------- Sinkronisasi adaptif ----------
  var pollT, lastAct = Date.now(), syncing = false;
  ['pointerdown', 'keydown', 'scroll'].forEach(function (ev) { window.addEventListener(ev, function () { lastAct = Date.now(); }, { passive: true }); });
  function interval() {
    var idle = Date.now() - lastAct > 120000, adm = St.user && St.user.role === 'Admin';
    return idle ? 60000 : (adm ? 15000 : 25000);
  }
  St.sync = function () {
    if (syncing || !API.token || document.visibilityState !== 'visible') return Promise.resolve();
    syncing = true;
    return API.call('sync', { ver: St.ver }).then(function (r) { if (r.berubah) return St.refresh(); })
      .catch(function () { /* offline: coba lagi nanti */ }).then(function () { syncing = false; });
  };
  St.mulaiSync = function () {
    clearTimeout(pollT);
    (function loop() { pollT = setTimeout(function () { St.sync().then(loop); }, interval()); })();
  };
  St.hentiSync = function () { clearTimeout(pollT); };
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && St.user) { lastAct = Date.now(); St.sync(); } });
  window.addEventListener('online', function () { if (St.user) St.sync(); });
})();
