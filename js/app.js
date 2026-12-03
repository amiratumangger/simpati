/* App: shell, router hash, delegasi klik, boot (SWR), sinkronisasi, notifikasi. Navigasi antar-menu tanpa jaringan. */
(function () {
  var esc = U.esc;
  var App = window.App = { halaman: '', cur: null, _shell: false, _skel: false };
  var STATIC = { unggah: 1, bantuan: 1 }; // halaman berisi form: tidak dirender ulang saat data berubah
  var isAdmin = function () { return St.user && St.user.role === 'Admin'; };
  var app = function () { return document.getElementById('app'); };

  // ---------- Router ----------
  function parse() {
    var h = location.hash.replace(/^#\/?/, ''), qs = {}, q = h.indexOf('?');
    if (q >= 0) { h.slice(q + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) qs[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); }); h = h.slice(0, q); }
    var parts = h.split('/');
    return { name: parts[0] || '', rest: decodeURIComponent(parts.slice(1).join('/')), qs: qs };
  }
  function route() {
    var r = parse(), logged = !!(St.user && API.token), name = r.name;
    if (!Pages[name]) name = logged ? 'dashboard' : 'login';
    if (!Pages[name].public && !logged) name = 'login';
    if (logged && name === 'login') name = 'dashboard';
    if (name === 'coachee' && !isAdmin()) name = 'dashboard';
    if (name !== r.name) { try { history.replaceState(null, '', '#/' + name); } catch (e) { /* abaikan */ } }
    if (App.cur && App.cur.cleanup) { try { App.cur.cleanup(); } catch (e) { console.error(e); } }
    UI.tutupDrawer(); UI.tutupModal(); closePop(); sideTutup();
    App.halaman = name; App.cur = Pages[name];
    if (App.cur.public) { App._shell = false; renderPublic(); return; }
    if (!App._shell) bangunShell();
    if (App.cur.init) App.cur.init(r.qs, r.rest);
    isiView(true);
    chrome();
    window.scrollTo(0, 0);
  }
  function renderPublic() {
    app().innerHTML = App.cur.render();
    document.title = (name2title(App.halaman)) + ' — ' + (St.cfg.NAMA_APLIKASI || 'SIMPATI');
    if (App.cur.after) App.cur.after();
  }
  function name2title(n) { return ({ login: 'Masuk', lapak: 'SIMPATI LAPAK' })[n] || n; }
  App.renderView = function () { if (App.cur && App.cur.public) renderPublic(); else isiView(false); };
  function isiView(animasi) {
    var v = document.getElementById('view'); if (!v) return;
    if (!St.loaded) { App._skel = true; v.innerHTML = '<div class="grid g4">' + UI.skel(4, 130).replace(/margin-bottom:10px/g, 'margin:0') + '</div>' + UI.skel(3, 120); setHead(); return; }
    App._skel = false;
    v.innerHTML = App.cur.render();
    if (animasi) { v.classList.remove('page'); void v.offsetWidth; v.classList.add('page'); }
    setHead();
    if (App.cur.after) App.cur.after();
  }
  function setHead() {
    var h = App.cur && App.cur.head ? App.cur.head() : ['', ''];
    var t = document.getElementById('h-t'), s = document.getElementById('h-s'); if (t) { t.innerHTML = h[0]; s.textContent = h[1]; }
    var plain = String(h[0]).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').split(',')[0];
    document.title = (App.halaman === 'dashboard' ? 'Dashboard' : plain) + ' — ' + (St.cfg.NAMA_APLIKASI || 'SIMPATI');
  }

  // ---------- Shell ----------
  function bangunShell() {
    var adm = isAdmin();
    app().innerHTML = '<div class="shell"><aside class="side" id="side"><div><div class="brand"><span class="mark">' + ic('check') + '</span><div><b>simpati<i>.</i></b><small>' + esc(St.cfg.NAMA_INSTANSI || 'BPSDM NTT') + '</small></div></div>' +
      '<div class="navlbl">Menu Utama</div><nav class="nav" id="nav"></nav></div>' +
      '<div class="nav-bot nav" style="padding:0 12px 18px"><a href="#/lapak">' + ic('globe', 'sm') + 'SIMPATI LAPAK</a><a href="#/bantuan" data-nav="bantuan">' + ic('help', 'sm') + 'Bantuan</a><button class="out" data-act="keluar">' + ic('logout', 'sm') + 'Keluar</button></div></aside>' +
      '<div class="scrim" id="scrim" data-act="menu"></div>' +
      '<div class="main"><header class="head"><div class="row" style="flex-wrap:nowrap;gap:12px;min-width:0"><button class="iconbtn burger" data-act="menu" aria-label="Menu">' + ic('menu') + '</button><div style="min-width:0"><h1 id="h-t"></h1><p id="h-s"></p></div></div>' +
      '<div class="head-r"><span class="sync" id="sync"><i></i><span>Tersinkron</span></span><div class="search">' + ic('search', 'sm') + '<input id="h-q" type="search" placeholder="Cari laporan…" aria-label="Cari laporan"></div>' +
      '<div style="position:relative"><button class="iconbtn" id="bell" data-act="bell" aria-label="Notifikasi">' + ic('bell') + '</button><span id="bell-n" class="hide" style="position:absolute;top:-2px;right:-2px;min-width:18px;height:18px;border-radius:99px;background:var(--red);color:#fff;font-size:10px;font-weight:800;display:grid;place-items:center;padding:0 4px;pointer-events:none"></span><div class="pop" id="pop"></div></div>' +
      '<a class="me" href="#/pengaturan" title="Pengaturan akun">' + U.av(St.user.nama) + '<span class="who"><b>' + esc(St.user.nama) + '</b><small>' + (adm ? 'Administrator' : 'Coachee') + '</small></span></a></div></header><main class="page" id="view"></main></div>';
    App._shell = true;
    var q = document.getElementById('h-q');
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter' && q.value.trim()) { location.hash = '#/laporan?q=' + encodeURIComponent(q.value.trim()); q.blur(); } });
  }
  function chrome() { // nav aktif, hitungan, bell
    var nav = document.getElementById('nav'); if (!nav) return;
    var adm = isAdmin(), w = adm ? St.hitung(St.laporan).wait : 0;
    var items = [['dashboard', 'Dashboard', 'grid'], ['laporan', adm ? 'Laporan' : 'Laporan Saya', 'doc', w], ['unggah', 'Unggah Laporan', 'upload'], adm ? ['coachee', 'Coachee', 'users'] : null, ['pengaturan', 'Pengaturan', 'gear']].filter(Boolean);
    nav.innerHTML = items.map(function (n) { return '<a href="#/' + n[0] + '" data-nav="' + n[0] + '" class="' + (App.halaman === n[0] ? 'on' : '') + '">' + ic(n[2], 'sm') + n[1] + (n[3] ? '<span class="cnt">' + n[3] + '</span>' : '') + '</a>'; }).join('');
    U.$$('.nav-bot a[data-nav]').forEach(function (a) { a.classList.toggle('on', App.halaman === a.dataset.nav); });
    var n = St.loaded ? St.notifBaru() : 0, b = document.getElementById('bell-n');
    if (b) { b.textContent = n > 9 ? '9+' : n; b.classList.toggle('hide', !n); }
  }
  function sideTutup() { var s = document.getElementById('side'), c = document.getElementById('scrim'); if (s) s.classList.remove('on'); if (c) c.classList.remove('on'); }
  function closePop() { var p = document.getElementById('pop'); if (p) p.classList.remove('on'); }

  // ---------- Klik global ----------
  Acts.tutup = function () { UI.tutupModal(); };
  Acts.menu = function () { var s = document.getElementById('side'), c = document.getElementById('scrim'); s.classList.toggle('on'); c.classList.toggle('on'); };
  Acts.keluar = function () {
    UI.confirm('Keluar dari SIMPATI?', 'Anda perlu masuk kembali untuk membuka dashboard.', 'Keluar').then(function (ok) {
      if (!ok) return; St.hentiSync(); St.keluar(); history.replaceState(null, '', '#/login'); App.mulai(false);
    });
  };
  Acts.bell = function (t, e) {
    var p = document.getElementById('pop'), buka = !p.classList.contains('on');
    if (!buka) return closePop();
    var list = St.notif();
    p.innerHTML = '<h4>Notifikasi</h4>' + (list.length ? '<div class="list">' + list.map(function (n) {
      return '<div class="li click" data-act="notif" data-id="' + esc(n.id) + '"><span class="docico">' + ic(n.ic) + '</span><div class="grow"><div class="t">' + esc(n.judul) + '</div><div class="s">' + esc(n.sub) + ' · ' + esc(U.rel(new Date(n.t).toISOString())) + '</div></div></div>';
    }).join('') + '</div>' : UI.empty('bell', 'Belum ada notifikasi', isAdmin() ? 'Laporan baru akan muncul di sini.' : 'Hasil verifikasi akan muncul di sini.'));
    p.classList.add('on'); St.notifDibaca(); chrome();
  };
  Acts.notif = function (t) { closePop(); Acts['buka-lap']({ dataset: { id: t.dataset.id } }); };
  Acts['boot-ulang'] = function () { isiView(false); boot(); };
  document.addEventListener('click', function (e) {
    var go = e.target.closest('[data-go]');
    if (go) { e.preventDefault(); location.hash = '#/' + go.dataset.go; return; }
    if (!e.target.closest('.pop') && !e.target.closest('#bell')) closePop();
    if (e.target.id === 'ov') { UI.tutupModal(); UI.tutupDrawer(); return; }
    var t = e.target.closest('[data-act]'); if (!t) return;
    if (t.tagName === 'A' && t.getAttribute('href') === '#') e.preventDefault();
    var f = Acts[t.dataset.act]; if (f) f(t, e);
  });
  window.addEventListener('hashchange', route);

  // ---------- Status jaringan & sinkron ----------
  var net = function (on) { var n = document.getElementById('net'); if (n) n.classList.toggle('hide', on); var s = document.getElementById('sync'); if (s) s.classList.toggle('off', !on); };
  API.onNet = net;
  API.onBusy = function (n) { var s = document.getElementById('sync'); if (!s) return; s.classList.toggle('busy', n > 0); s.lastChild.textContent = !navigator.onLine ? 'Offline' : n > 0 ? 'Menyinkronkan…' : 'Tersinkron'; };
  window.addEventListener('offline', function () { net(false); });
  window.addEventListener('online', function () { net(true); });
  API.onAuth = function () {
    if (!St.user) return;
    St.hentiSync(); St.keluar(); history.replaceState(null, '', '#/login'); App.mulai(false);
    UI.toast('Sesi berakhir. Silakan masuk kembali.', 'warn');
  };
  St.on(function () {
    if (!App._shell) return;
    chrome();
    if (App._skel) { route(); return; }
    var p = App.cur; if (!p) return;
    if (p.update) p.update(); else if (!STATIC[App.halaman]) isiView(false);
  });

  // ---------- Boot ----------
  function boot() {
    return St.refresh().catch(function (e) {
      if (St.loaded || e.code === 'AUTH') return;
      var v = document.getElementById('view');
      if (v) v.innerHTML = '<div class="card">' + UI.empty('wifioff', 'Data belum dapat dimuat', e.message, '<button class="btn pri" data-act="boot-ulang">Coba lagi</button>') + '</div>';
    });
  }
  App.mulai = function (fresh) {
    var s = St.sesi();
    if (!s) {
      St.hentiSync(); App._shell = false; St.user = null; API.token = null;
      if (!/^#\/(login|lapak)/.test(location.hash)) { try { history.replaceState(null, '', '#/login'); } catch (e) { /* abaikan */ } }
      route(); return;
    }
    API.token = s.token; St.user = s.user;
    if (fresh) { try { history.replaceState(null, '', '#/dashboard'); } catch (e) { /* abaikan */ } }
    St.muatSnap();
    App._shell = false; route();
    boot(); St.mulaiSync();
  };
  var nb = document.getElementById('net'); if (nb) nb.innerHTML = ic('wifioff', 'sm') + 'Tidak ada koneksi — menampilkan data tersimpan';
  if (API.ok()) API.hangat();
  App.mulai(false);
})();
