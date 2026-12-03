/* Halaman publik: Login & SIMPATI LAPAK. */
(function () {
  var esc = U.esc;
  window.Pages = window.Pages || {};
  window.Acts = window.Acts || {};
  var BRAND = function () { return St.cfg.NAMA_INSTANSI || 'BPSDM NTT'; };

  // =============== LOGIN ===============
  var LG = { peran: 'Coachee', lihat: false, busy: false, srv: 'w' };
  Pages.login = {
    public: true,
    render: function () {
      var adm = LG.peran === 'Admin';
      return '<div class="login-bg"><div class="login">' +
        '<div class="login-l"><div style="display:flex;justify-content:space-between;align-items:center"><span class="tag">' + ic('shield', 'sm') + ' Portal Resmi Latsar CPNS</span><span class="mark" style="background:rgba(255,255,255,.18);box-shadow:none">' + ic('cap') + '</span></div>' +
        '<div><div class="eyebrow"><i></i>BPSDM NTT Digital Coaching</div><h2>Laporan Aktualisasi, Satu Tempat Terintegrasi.</h2>' +
        '<p style="margin-top:14px;line-height:1.7;opacity:.92">Kelola, verifikasi, dan pantau pengumpulan laporan aktualisasi peserta coachee Latsar secara transparan, cepat, dan terotomasi.</p></div>' +
        '<div style="display:flex;flex-direction:column;gap:10px"><div class="feat">' + ic('refresh', 'sm') + 'Terhubung Google Sheets &amp; Drive</div><div class="feat">' + ic('mail', 'sm') + 'Notifikasi Otomatis Email</div><div class="feat">' + ic('trend', 'sm') + 'Rekapitulasi Excel &amp; PDF Seketika</div></div>' +
        '<div class="org">Afiliasi Pelayanan Publik<b>' + ic('bank', 'sm') + 'Pemerintah Provinsi Nusa Tenggara Timur — BPSDM</b></div></div>' +
        '<form class="login-r" id="lg-form" autocomplete="on" novalidate>' +
        '<div class="top"><div class="row" style="gap:12px;flex-wrap:nowrap"><span class="mark">' + ic('check') + '</span><div><b style="font-size:17px;font-weight:800">SIMPATI<span class="ver">v1.0</span></b><div style="font-size:12px;color:var(--muted);margin-top:2px">Sistem Info Laporan Aktualisasi Coachee</div></div></div>' +
        '<span class="srv ' + (LG.srv === 'ok' ? '' : LG.srv) + '" id="lg-srv"><i></i><span>' + (LG.srv === 'ok' ? 'Server Siaga' : LG.srv === 'e' ? 'Server Tidak Terjangkau' : 'Menghubungkan…') + '</span></span></div>' +
        '<div><h1 style="font-size:19px;font-weight:800">Selamat Datang di SIMPATI 👋</h1><p style="color:var(--muted);margin-top:4px">Silakan masuk menggunakan akun email terdaftar Anda</p></div>' +
        (API.ok() ? '' : '<div class="note red"><b>Aplikasi belum terhubung ke server.</b> Isi <code>GAS_URL</code> pada <code>js/config.js</code> (lihat panduan instalasi).</div>') +
        '<div class="role" role="tablist"><button type="button" data-act="peran" data-v="Admin" class="' + (adm ? 'on' : '') + '" role="tab">' + ic('shield', 'sm') + 'Masuk sebagai Admin</button><button type="button" data-act="peran" data-v="Coachee" class="' + (!adm ? 'on' : '') + '" role="tab">' + ic('user', 'sm') + 'Masuk sebagai Coachee</button></div>' +
        '<div class="field"><div class="row sb"><label for="lg-id">Alamat Email Terdaftar <span style="color:var(--red)">*</span></label><span class="chip" style="font-size:11px">' + (adm ? 'Akses Admin / Coach' : 'Akses Coachee Latsar') + '</span></div>' +
        '<div class="inp-ic">' + ic('at', 'sm') + '<input class="inp" id="lg-id" type="text" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="contoh: peserta.latsar@gmail.com" required></div></div>' +
        '<div class="field"><div class="row sb"><label for="lg-pin">Kode Verifikasi / PIN Akses</label><a href="#" data-act="bantuan-login" style="font-size:12px;font-weight:700">Butuh bantuan login?</a></div>' +
        '<div class="inp-ic">' + ic('lock', 'sm') + '<input class="inp" id="lg-pin" type="' + (LG.lihat ? 'text' : 'password') + '" autocomplete="current-password" placeholder="Masukkan PIN atau sandi Anda" required>' +
        '<button type="button" class="eye" data-act="lihat-pin" aria-label="Tampilkan PIN">' + ic(LG.lihat ? 'eyeoff' : 'eye', 'sm') + '</button></div></div>' +
        '<label class="toggle" style="font-size:12px;color:var(--muted)"><input type="checkbox" id="lg-ingat" checked> Ingat saya di perangkat ini</label>' +
        '<div class="note info" style="display:flex;gap:10px">' + ic('info', 'sm') + '<span>' + (adm ? 'Admin masuk dengan email yang didaftarkan sebagai Admin. Akun darurat tersedia bagi pemilik sistem.' : 'Coachee login dengan email yang telah dicatat pada database angkatan Latsar ' + esc(BRAND()) + '.') + '</span></div>' +
        '<div class="note red hide" id="lg-err" role="alert"></div>' +
        '<button class="btn pri block" id="lg-go" type="submit" style="height:48px;font-size:14px">Masuk ke Dashboard ' + ic('arrow', 'sm') + '</button>' +
        '<div class="or">ATAU</div>' +
        '<button type="button" class="pubbtn" data-go="lapak"><span class="ico">' + ic('globe', 'sm') + '</span><span class="grow"><b>Lihat Galeri Laporan Publik (SIMPATI LAPAK)</b><small>Akses repositori laporan aktualisasi tanpa perlu login</small></span>' + ic('arrow', 'sm') + '</button>' +
        '<div class="foot"><span style="display:flex;gap:6px;align-items:center">' + ic('shield', 'xs') + 'Enkripsi TLS 1.3 Terlindungi</span><span>© ' + new Date().getFullYear() + ' ' + esc(BRAND()) + ' — Hak Cipta Dilindungi</span></div></form></div></div>';
    },
    after: function () {
      LG.srv = 'w';
      if (API.ok()) API.get('ping').then(function () { setSrv('ok'); }, function () { setSrv('e'); }); else setSrv('e');
      var el = U.$('#lg-id'); if (el) el.focus();
    }
  };
  function setSrv(v) {
    LG.srv = v; var s = U.$('#lg-srv'); if (!s) return;
    s.className = 'srv ' + (v === 'ok' ? '' : v); s.lastChild.textContent = v === 'ok' ? 'Server Siaga' : v === 'e' ? 'Server Tidak Terjangkau' : 'Menghubungkan…';
  }
  Acts.peran = function (t) { var id = U.$('#lg-id').value; LG.peran = t.dataset.v; App.renderView(); U.$('#lg-id').value = id; };
  Acts['lihat-pin'] = function () {
    var i = U.$('#lg-pin'), v = i.value; LG.lihat = !LG.lihat; i.type = LG.lihat ? 'text' : 'password';
    U.$('.eye').innerHTML = ic(LG.lihat ? 'eyeoff' : 'eye', 'sm'); i.focus(); i.value = v;
  };
  Acts['bantuan-login'] = function () {
    UI.modal({ title: 'Bantuan Login', width: '500px', body:
      '<div class="note green"><b>Coachee</b><br>Gunakan email yang didaftarkan admin dan PIN 6 digit yang dikirim ke email Anda atau diberikan panitia. Setelah masuk, ganti PIN di menu <b>Pengaturan</b>.</div>' +
      '<div class="note amber"><b>Lupa PIN?</b><br>Hubungi admin ' + esc(BRAND()) + ' untuk mereset PIN. Setelah 5 kali salah, akun terkunci selama 15 menit.</div>' +
      '<div class="note info"><b>Admin</b><br>Masuk dengan email Admin. Bila belum ada akun Admin, pemilik sistem dapat memakai akun darurat (lihat panduan instalasi).</div>',
      foot: '<button class="btn pri" data-act="tutup">Mengerti</button>' });
  };
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'lg-form') return;
    e.preventDefault();
    if (LG.busy) return;
    var id = U.$('#lg-id').value.trim(), pin = U.$('#lg-pin').value, er = U.$('#lg-err'), btn = U.$('#lg-go');
    var tampil = function (m) { er.textContent = m; er.classList.remove('hide'); };
    er.classList.add('hide');
    if (!API.ok()) return tampil('Aplikasi belum terhubung ke server (GAS_URL belum diisi).');
    if (!id || !pin) return tampil('Email dan PIN wajib diisi.');
    LG.busy = true; btn.disabled = true; btn.innerHTML = '<span class="pulse">Memeriksa…</span>';
    API.call('login', { id: id, pin: pin, sebagai: LG.peran }).then(function (r) {
      St.simpanSesi(r.token, r.user, U.$('#lg-ingat').checked);
      St.reset(); St.user = r.user;
      App.mulai(true);
    }).catch(function (x) {
      tampil(x.message); LG.busy = false; btn.disabled = false; btn.innerHTML = 'Masuk ke Dashboard ' + ic('arrow', 'sm');
      if (x.code === 'LOGIN') U.$('#lg-pin').select();
    }).then(function () { LG.busy = false; });
  });

  // =============== LAPAK (galeri publik) ===============
  var LP = { data: null, aktif: true, q: '', ang: '', n: 12, err: '' };
  var LPKEY = 'simpati.lapak';
  function lapakMuat() {
    if (!LP.data) { try { var c = JSON.parse(localStorage.getItem(LPKEY) || 'null'); if (c) { LP.data = U.unpack(c.data); LP.aktif = c.aktif; } } catch (e) { /* tanpa cache */ } }
    API.get('lapak').then(function (r) {
      LP.data = U.unpack(r.data); LP.aktif = r.aktif; LP.err = ''; if (r.cfg) { St.cfg = Object.assign({}, St.cfg, r.cfg); }
      try { localStorage.setItem(LPKEY, JSON.stringify({ data: r.data, aktif: r.aktif })); } catch (e) { /* kuota */ }
      if (App.halaman === 'lapak') Pages.lapak.update();
    }).catch(function (e) { LP.err = e.message; if (App.halaman === 'lapak') Pages.lapak.update(); });
  }
  function lapakFilter() {
    var q = LP.q.toLowerCase();
    return (LP.data || []).filter(function (d) { return (!LP.ang || d.Angkatan === LP.ang) && (!q || (d.Judul + ' ' + d.Nama + ' ' + d.Instansi + ' ' + d.Angkatan).toLowerCase().indexOf(q) >= 0); });
  }
  function lapakIsi() {
    if (!LP.data) return LP.err ? '<div class="card">' + UI.empty('alert', 'Tidak dapat memuat galeri', LP.err, '<button class="btn pri" data-act="lapak-muat">Coba lagi</button>') + '</div>' : '<div class="gal">' + UI.skel(6, 150).replace(/margin-bottom:10px/g, 'margin:0') + '</div>';
    if (!LP.aktif) return '<div class="card">' + UI.empty('lock', 'Galeri publik sedang ditutup', 'Pengelola menonaktifkan galeri untuk sementara.') + '</div>';
    var list = lapakFilter();
    if (!list.length) return '<div class="card">' + UI.empty('search', 'Tidak ada laporan yang cocok', 'Ubah kata kunci atau filter angkatan.') + '</div>';
    var show = list.slice(0, LP.n);
    return '<div class="gal">' + show.map(function (d) {
      return '<article class="card gcard"><div class="row sb" style="flex-wrap:nowrap"><span class="docico">' + ic('doc') + '</span><span class="badge b-ok">Terverifikasi</span></div>' +
        '<h3>' + esc(d.Judul) + '</h3>' +
        '<div style="display:flex;flex-direction:column;gap:4px;color:var(--muted);font-size:12px">' + (d.Nama ? '<span>' + ic('user', 'xs') + ' ' + esc(d.Nama) + '</span>' : '') + '<span>' + ic('bank', 'xs') + ' ' + esc(d.Instansi || '—') + '</span><span>' + ic('cap', 'xs') + ' Angkatan ' + esc(d.Angkatan || '—') + ' · ' + U.tgl(d.Tanggal) + '</span></div>' +
        '<a class="btn soft block" href="' + esc(d.Link) + '" target="_blank" rel="noopener noreferrer" style="margin-top:auto">' + ic('ext', 'sm') + 'Buka Laporan</a></article>';
    }).join('') + '</div>' + (list.length > LP.n ? '<div style="text-align:center"><button class="btn line" data-act="lapak-lagi">Tampilkan lebih banyak (' + (list.length - LP.n) + ')</button></div>' : '');
  }
  Pages.lapak = {
    public: true,
    render: function () {
      lapakMuat();
      var angs = {}; (LP.data || []).forEach(function (d) { if (d.Angkatan) angs[d.Angkatan] = 1; });
      return '<div class="pub-h"><div class="in"><div class="row" style="gap:10px;flex-wrap:nowrap"><span class="mark">' + ic('check') + '</span><div><b style="font-size:18px;font-weight:800;letter-spacing:-.02em">simpati<span style="color:var(--pri)">.</span></b><small style="display:block;font-size:10px;letter-spacing:.09em;font-weight:700;color:var(--muted);text-transform:uppercase">' + esc(BRAND()) + '</small></div></div>' +
        (St.user ? '<a class="btn soft" href="#/dashboard">' + ic('grid', 'sm') + 'Kembali ke Dashboard</a>' : '<a class="btn pri" href="#/login">Masuk ' + ic('arrow', 'sm') + '</a>') + '</div></div>' +
        '<div class="wrap"><div class="hero"><h1>SIMPATI LAPAK — Galeri Laporan Aktualisasi</h1><p>Kumpulan laporan aktualisasi coachee Latsar yang telah terverifikasi. Cari berdasarkan judul, nama, instansi, atau angkatan.</p></div>' +
        '<div class="card" style="padding:14px"><div class="row"><div class="search2 grow" style="position:relative;min-width:220px"><span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:#94A3B8">' + ic('search', 'sm') + '</span><input class="inp" id="lp-q" style="padding-left:38px" placeholder="Cari judul, nama, instansi…" value="' + esc(LP.q) + '"></div>' +
        '<select class="inp" id="lp-ang" style="width:auto;min-width:170px"><option value="">Semua Angkatan</option>' + Object.keys(angs).sort().reverse().map(function (a) { return '<option ' + (LP.ang === a ? 'selected' : '') + ' value="' + esc(a) + '">Angkatan ' + esc(a) + '</option>'; }).join('') + '</select>' +
        '<span class="chip" id="lp-n"></span></div></div><div id="lp-list"></div></div>';
    },
    after: function () { Pages.lapak.update(); },
    update: function () {
      var l = U.$('#lp-list'); if (!l) return;
      l.innerHTML = lapakIsi();
      var n = U.$('#lp-n'); if (n) n.textContent = LP.data ? U.num(lapakFilter().length) + ' laporan' : 'Memuat…';
      var sel = U.$('#lp-ang');
      if (sel && LP.data && sel.options.length <= 1) { var angs = {}; LP.data.forEach(function (d) { if (d.Angkatan) angs[d.Angkatan] = 1; }); Object.keys(angs).sort().reverse().forEach(function (a) { var o = document.createElement('option'); o.value = a; o.textContent = 'Angkatan ' + a; sel.appendChild(o); }); }
    }
  };
  document.addEventListener('input', function (e) { if (e.target.id === 'lp-q') { LP.q = e.target.value; LP.n = 12; Pages.lapak.update(); } });
  document.addEventListener('change', function (e) { if (e.target.id === 'lp-ang') { LP.ang = e.target.value; LP.n = 12; Pages.lapak.update(); } });
  Acts['lapak-lagi'] = function () { LP.n += 12; Pages.lapak.update(); };
  Acts['lapak-muat'] = function () { LP.err = ''; lapakMuat(); Pages.lapak.update(); };
})();
