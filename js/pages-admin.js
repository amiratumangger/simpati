/* Halaman admin & akun: Kelola Coachee, Pengaturan, Bantuan. */
(function () {
  var esc = U.esc;
  var isAdmin = function () { return St.user && St.user.role === 'Admin'; };

  function salin(teks) {
    try { navigator.clipboard.writeText(teks).then(function () { UI.toast('Disalin.'); }, function () { UI.toast('Tidak dapat menyalin otomatis.', 'warn'); }); }
    catch (e) { UI.toast('Tidak dapat menyalin otomatis.', 'warn'); }
  }
  Acts.salin = function (t) { salin(t.dataset.v); };
  function upsertCoachee(row) {
    var i = St.coachee.findIndex(function (c) { return c.ID_Coachee === row.ID_Coachee; });
    if (i < 0) St.coachee.push(row); else St.coachee[i] = Object.assign(St.coachee[i], row);
    St.index(); St.save(); St.emit('data');
  }
  function field(id, label, val, o) {
    o = o || {};
    return '<div class="field ' + (o.full ? 'full' : '') + '"><label for="' + id + '">' + label + (o.req ? ' <span style="color:var(--red)">*</span>' : '') + '</label>' +
      (o.tag === 'select' ? '<select class="inp" id="' + id + '">' + o.opts.map(function (x) { return '<option value="' + esc(x[0]) + '" ' + (x[0] === val ? 'selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>'
        : '<input class="inp" id="' + id + '" value="' + esc(val || '') + '" ' + (o.ph ? 'placeholder="' + esc(o.ph) + '"' : '') + ' ' + (o.type ? 'type="' + o.type + '"' : '') + ' ' + (o.max ? 'maxlength="' + o.max + '"' : '') + ' ' + (o.inputmode ? 'inputmode="' + o.inputmode + '"' : '') + ' autocomplete="off">') +
      (o.hint ? '<span class="hint">' + o.hint + '</span>' : '') + '</div>';
  }
  function tampilPin(judul, daftar, intro) {
    var rows = daftar.map(function (d) { return '<tr><td><b>' + esc(d.nama) + '</b><div class="sm" style="color:var(--muted);font-size:12px">' + esc(d.email) + '</div></td><td style="font-family:ui-monospace,monospace;font-weight:800;font-size:16px;letter-spacing:.08em">' + esc(d.pin) + '</td><td style="width:44px"><button class="iconbtn" data-act="salin" data-v="' + esc(d.pin) + '" title="Salin PIN">' + ic('copy', 'sm') + '</button></td></tr>'; }).join('');
    UI.modal({ title: judul, width: '560px', body: '<div class="note amber" style="margin-bottom:12px"><b>Simpan sekarang.</b> ' + (intro || 'PIN hanya ditampilkan sekali dan tidak dapat dilihat lagi.') + '</div><div class="tw" style="max-height:52vh;overflow:auto"><table class="tb"><thead><tr><th>Nama</th><th>PIN</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>',
      foot: (daftar.length > 1 ? '<button class="btn line" id="pin-xl">' + ic('sheet', 'sm') + 'Unduh Excel</button>' : '') + '<button class="btn pri" data-act="tutup">Selesai</button>' });
    var b = U.$('#pin-xl'); if (b) b.onclick = function () { U.unduh(U.xlsx('PIN', ['Nama', 'Email', 'PIN'], daftar.map(function (d) { return [d.nama, d.email, d.pin]; }), [30, 36, 12]), 'PIN_Coachee_' + U.tglIn(new Date()) + '.xlsx'); };
  }

  // =============== KELOLA COACHEE ===============
  var VC = { q: '', ang: '', st: '', page: 1, per: 12 };
  function jumlahLaporan() { var m = {}; St.laporan.forEach(function (l) { m[l.ID_Coachee] = (m[l.ID_Coachee] || 0) + 1; }); return m; }
  function cFilter() {
    var q = VC.q.trim().toLowerCase();
    return St.coachee.filter(function (c) {
      if (VC.ang && c.Angkatan !== VC.ang) return false;
      if (VC.st === 'aktif' && c.Status_Aktif !== 'Aktif') return false;
      if (VC.st === 'off' && c.Status_Aktif === 'Aktif') return false;
      if (VC.st === 'nopin' && (c.Punya_PIN === 'ya' || c.Status_Aktif !== 'Aktif')) return false;
      if (VC.st === 'admin' && c.Peran !== 'Admin') return false;
      return !q || c._q.indexOf(q) >= 0;
    }).sort(function (a, b) { return String(a.Nama).localeCompare(String(b.Nama), 'id'); });
  }
  function cStats() {
    var a = St.coachee.filter(function (c) { return c.Status_Aktif === 'Aktif'; }).length, np = St.coachee.filter(function (c) { return c.Status_Aktif === 'Aktif' && c.Punya_PIN !== 'ya'; }).length;
    return UI.stat('green', 'users', 'Total Akun', St.coachee.length, '<span>' + St.angkatan().length + ' angkatan</span>', '') + UI.stat('blue', 'checkc', 'Aktif', a, '<span>Dapat masuk</span>', '') +
      UI.stat('purple', 'lock', 'Nonaktif', St.coachee.length - a, '<span>Akses dicabut</span>', '') + UI.stat('orange', 'key', 'Belum Punya PIN', np, np ? '<a class="f-link" href="#" data-act="buat-pin">Buat PIN sekarang ' + ic('arrow', 'xs') + '</a>' : '<span>Semua siap login</span>', '');
  }
  function cTabel() {
    var list = cFilter(), pages = Math.max(1, Math.ceil(list.length / VC.per)); if (VC.page > pages) VC.page = pages;
    var part = list.slice((VC.page - 1) * VC.per, VC.page * VC.per), jml = jumlahLaporan();
    var body = part.length ? part.map(function (c) {
      var on = c.Status_Aktif === 'Aktif';
      return '<tr class="rw"><td><div class="row" style="flex-wrap:nowrap;gap:10px">' + U.av(c.Nama, 'sm') + '<div style="min-width:0"><div class="nm">' + esc(c.Nama) + (c.Peran === 'Admin' ? ' <span class="chip" style="font-size:10px;padding:1px 8px">Admin</span>' : '') + '</div><div class="sm">' + esc(c.Email) + '</div></div></div></td>' +
        '<td><div class="nm">' + esc(c.NIP || '—') + '</div><div class="sm">' + esc(c.Instansi || '') + '</div></td>' +
        '<td><div class="nm">' + (c.Angkatan ? 'Angkatan ' + esc(c.Angkatan) : '—') + (c.Kelompok ? ' · Kel. ' + esc(c.Kelompok) : '') + '</div><div class="sm">' + esc([c.Coach ? 'Coach: ' + c.Coach : '', c.Mentor ? 'Mentor: ' + c.Mentor : ''].filter(Boolean).join(' · ')) + '</div></td>' +
        '<td style="text-align:center"><b>' + (jml[c.ID_Coachee] || 0) + '</b></td>' +
        '<td><label class="toggle" title="' + (on ? 'Nonaktifkan' : 'Aktifkan') + '"><input type="checkbox" data-act="aktif" data-id="' + esc(c.ID_Coachee) + '" ' + (on ? 'checked' : '') + (c.ID_Coachee === St.user.id ? ' disabled' : '') + '><span class="sm" style="font-size:12px">' + (on ? 'Aktif' : 'Nonaktif') + '</span></label>' + (on && c.Punya_PIN !== 'ya' ? '<div class="sm" style="color:var(--amber);font-weight:700;font-size:11px;margin-top:3px">Belum ada PIN</div>' : '') + '</td>' +
        '<td class="ac" style="white-space:nowrap"><button class="iconbtn" data-act="c-edit" data-id="' + esc(c.ID_Coachee) + '" title="Ubah">' + ic('pencil', 'sm') + '</button><button class="iconbtn" data-act="c-pin" data-id="' + esc(c.ID_Coachee) + '" title="' + (c.Punya_PIN === 'ya' ? 'Reset PIN' : 'Buat PIN') + '">' + ic('key', 'sm') + '</button></td></tr>';
    }).join('') : '<tr><td colspan="6">' + UI.empty('users', 'Tidak ada data', VC.q || VC.ang || VC.st ? 'Ubah kata kunci atau filter.' : 'Tambah coachee atau impor dari Excel.') + '</td></tr>';
    var from = list.length ? (VC.page - 1) * VC.per + 1 : 0;
    return { html: '<table class="tb"><thead><tr><th>Nama &amp; Email</th><th>NIP &amp; Instansi</th><th>Angkatan &amp; Pendamping</th><th style="text-align:center">Laporan</th><th>Status</th><th style="text-align:right">Aksi</th></tr></thead><tbody>' + body + '</tbody></table>',
      pager: '<span>Menampilkan ' + from + '–' + Math.min(VC.page * VC.per, list.length) + ' dari ' + U.num(list.length) + ' akun</span>' + UI.pagination(VC.page, pages, 'c-page') };
  }
  function cUpdate() { var t = cTabel(); U.$('#c-tw').innerHTML = t.html; U.$('#c-pg').innerHTML = t.pager; }
  Pages.coachee = {
    head: function () { return ['Kelola Coachee', 'Tambah, ubah, nonaktifkan, dan impor data peserta']; },
    render: function () {
      return '<section class="grid g4" id="c-stats">' + cStats() + '</section><section class="card flush"><div class="toolbar"><div class="search2">' + ic('search', 'sm') + '<input class="inp" id="c-q" placeholder="Cari nama, email, NIP, instansi…" value="' + esc(VC.q) + '"></div>' +
        '<select class="inp" id="c-ang"><option value="">Semua Angkatan</option>' + St.angkatan().map(function (a) { return '<option value="' + esc(a) + '" ' + (VC.ang === a ? 'selected' : '') + '>Angkatan ' + esc(a) + '</option>'; }).join('') + '</select>' +
        '<select class="inp" id="c-st"><option value="">Semua Status</option><option value="aktif" ' + (VC.st === 'aktif' ? 'selected' : '') + '>Aktif</option><option value="off" ' + (VC.st === 'off' ? 'selected' : '') + '>Nonaktif</option><option value="nopin" ' + (VC.st === 'nopin' ? 'selected' : '') + '>Belum punya PIN</option><option value="admin" ' + (VC.st === 'admin' ? 'selected' : '') + '>Admin</option></select><span class="grow"></span>' +
        '<button class="btn line sm" data-act="c-xlsx">' + ic('sheet', 'sm') + 'Unduh Excel</button><button class="btn line sm" data-act="c-impor">' + ic('upload', 'sm') + 'Impor Excel</button><button class="btn pri sm" data-act="c-edit">' + ic('userplus', 'sm') + 'Tambah Coachee</button></div>' +
        '<div class="tw" id="c-tw"></div><div class="pager" id="c-pg"></div></section>';
    },
    after: cUpdate,
    update: function () { var s = U.$('#c-stats'); if (s) { s.innerHTML = cStats(); cUpdate(); } }
  };
  document.addEventListener('input', U.debounce(function (e) { if (e.target.id === 'c-q') { VC.q = e.target.value; VC.page = 1; cUpdate(); } }, 90));
  document.addEventListener('change', function (e) {
    if (e.target.id === 'c-ang') { VC.ang = e.target.value; VC.page = 1; cUpdate(); }
    else if (e.target.id === 'c-st') { VC.st = e.target.value; VC.page = 1; cUpdate(); }
  });
  Acts['c-page'] = function (t) { VC.page = Number(t.dataset.p); cUpdate(); };
  Acts['c-xlsx'] = function () {
    var l = cFilter(); if (!l.length) return UI.toast('Tidak ada data.', 'warn');
    U.unduh(U.xlsx('Coachee', ['No', 'Nama', 'Email', 'NIP', 'Instansi', 'Jabatan', 'Angkatan', 'Kelompok', 'Coach', 'Mentor', 'No HP', 'Peran', 'Status'], l.map(function (c, i) { return [String(i + 1), c.Nama, c.Email, c.NIP, c.Instansi, c.Jabatan, c.Angkatan, c.Kelompok, c.Coach, c.Mentor, c.No_HP, c.Peran, c.Status_Aktif]; }), [6, 30, 34, 22, 28, 22, 10, 10, 24, 24, 16, 10, 10]), 'Data_Coachee_' + U.tglIn(new Date()) + '.xlsx');
  };
  Acts.aktif = function (t) {
    var id = t.dataset.id, c = St.cmap[id], baru = t.checked; if (!c) return;
    var lama = c.Status_Aktif; c.Status_Aktif = baru ? 'Aktif' : 'Nonaktif'; St.tulis(); St.save(); St.emit('data');
    API.call('coachee.aktif', { id: id, aktif: baru }).then(function () { UI.toast(c.Nama + (baru ? ' diaktifkan.' : ' dinonaktifkan dan sesinya diakhiri.')); })
      .catch(function (e) { c.Status_Aktif = lama; St.emit('data'); UI.toast(e.message, 'err'); });
  };
  Acts['c-edit'] = function (t) {
    var c = t.dataset.id ? St.cmap[t.dataset.id] : null, v = c || {};
    UI.modal({ title: c ? 'Ubah Data Coachee' : 'Tambah Coachee', width: '640px', body:
      '<form id="c-form" novalidate><div class="form-g">' + field('f-nama', 'Nama Lengkap', v.Nama, { req: 1, max: 100, full: 1 }) + field('f-email', 'Email (untuk login)', v.Email, { req: 1, type: 'email', max: 100, full: 1, inputmode: 'email' }) +
      field('f-nip', 'NIP', v.NIP, { inputmode: 'numeric', max: 25 }) + field('f-hp', 'No. HP', v.No_HP, { inputmode: 'tel', max: 20 }) +
      field('f-ins', 'Instansi / Asal Sekolah', v.Instansi, { max: 120 }) + field('f-jab', 'Jabatan', v.Jabatan, { max: 100 }) +
      field('f-ang', 'Angkatan', v.Angkatan || (c ? '' : St.cfg.ANGKATAN_AKTIF || ''), { max: 20 }) + field('f-kel', 'Kelompok', v.Kelompok, { max: 30 }) +
      field('f-coach', 'Coach', v.Coach, { max: 100 }) + field('f-mentor', 'Mentor', v.Mentor, { max: 100 }) +
      field('f-peran', 'Peran Akun', v.Peran || 'Coachee', { tag: 'select', opts: [['Coachee', 'Coachee'], ['Admin', 'Admin']], full: 1, hint: 'Admin dapat memverifikasi laporan dan mengelola data.' }) +
      '</div><div class="note red hide" id="c-err" style="margin-top:12px" role="alert"></div><input type="submit" hidden></form>',
      foot: '<button class="btn line" data-act="tutup">Batal</button><button class="btn pri" id="c-save" data-id="' + esc(v.ID_Coachee || '') + '">' + (c ? 'Simpan Perubahan' : 'Simpan &amp; Buat PIN') + '</button>' });
    U.$('#c-save').onclick = function () { U.$('#c-form').requestSubmit ? U.$('#c-form').requestSubmit() : U.$('#c-form').dispatchEvent(new Event('submit', { cancelable: true })); };
  };
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'c-form') return;
    e.preventDefault();
    var btn = U.$('#c-save'), er = U.$('#c-err'), id = btn.dataset.id, g = function (k) { return U.$('#' + k).value.trim(); };
    var d = { ID_Coachee: id, Nama: g('f-nama'), Email: g('f-email'), NIP: g('f-nip'), No_HP: g('f-hp'), Instansi: g('f-ins'), Jabatan: g('f-jab'), Angkatan: g('f-ang'), Kelompok: g('f-kel'), Coach: g('f-coach'), Mentor: g('f-mentor'), Peran: g('f-peran') };
    er.classList.add('hide');
    if (d.Nama.length < 3) { er.textContent = 'Nama minimal 3 karakter.'; return er.classList.remove('hide'); }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.Email)) { er.textContent = 'Format email tidak valid.'; return er.classList.remove('hide'); }
    btn.disabled = true; btn.textContent = 'Menyimpan…'; St.tulis();
    API.call('coachee.simpan', d).then(function (r) {
      upsertCoachee(U.unpack(r.coachee)[0]); UI.tutupModal();
      if (r.pin) tampilPin('Akun Berhasil Dibuat', [{ nama: d.Nama, email: d.Email, pin: r.pin }], 'PIN juga dikirim ke email coachee (bila notifikasi aktif).'); else UI.toast('Data disimpan.');
    }).catch(function (x) { btn.disabled = false; btn.textContent = 'Simpan'; er.textContent = x.message; er.classList.remove('hide'); });
  });
  Acts['c-pin'] = function (t) {
    var c = St.cmap[t.dataset.id]; if (!c) return;
    var ada = c.Punya_PIN === 'ya';
    UI.confirm(ada ? 'Reset PIN ' + esc(c.Nama) + '?' : 'Buat PIN untuk ' + esc(c.Nama) + '?', ada ? 'PIN lama tidak berlaku lagi dan semua sesi login akun ini diakhiri. PIN baru dikirim ke email dan ditampilkan sekali di layar.' : 'PIN 6 digit dibuat dan dikirim ke email coachee.', ada ? 'Ya, reset PIN' : 'Buat PIN').then(function (ok) {
      if (!ok) return; St.tulis();
      API.call('coachee.resetPin', { id: c.ID_Coachee }).then(function (r) { c.Punya_PIN = 'ya'; St.save(); St.emit('data'); tampilPin('PIN Baru', [{ nama: r.nama, email: r.email, pin: r.pin }]); }).catch(function (e) { UI.toast(e.message, 'err'); });
    });
  };
  Acts['buat-pin'] = function (t, e) {
    if (e) e.preventDefault();
    var ids = St.coachee.filter(function (c) { return c.Status_Aktif === 'Aktif' && c.Punya_PIN !== 'ya'; }).map(function (c) { return c.ID_Coachee; });
    if (!ids.length) return UI.toast('Semua akun aktif sudah punya PIN.', 'warn');
    UI.confirm('Buat PIN untuk ' + ids.length + ' akun?', 'PIN dibuat bertahap (20 akun per proses) lalu dikirim ke email masing-masing. Daftar PIN ditampilkan sekali agar dapat Anda unduh.', 'Ya, buat PIN').then(function (ok) {
      if (!ok) return;
      var hasil = [], total = ids.length;
      UI.modal({ title: 'Membuat PIN…', width: '420px', noFocus: true, body: '<div class="prog"><i id="bp-bar" style="width:3%"></i></div><p id="bp-t" style="margin-top:10px;color:var(--muted)">0 dari ' + total + ' akun</p>' });
      var chunks = []; for (var i = 0; i < ids.length; i += 20) chunks.push(ids.slice(i, i + 20));
      chunks.reduce(function (p, ch) {
        return p.then(function () { St.tulis(); return API.call('coachee.buatPin', { ids: ch }, { timeout: 90000 }); }).then(function (r) {
          r.hasil.forEach(function (h) { hasil.push(h); var c = St.cmap[h.id]; if (c) c.Punya_PIN = 'ya'; });
          var b = U.$('#bp-bar'); if (b) { b.style.width = Math.max(3, hasil.length / total * 100) + '%'; U.$('#bp-t').textContent = hasil.length + ' dari ' + total + ' akun'; }
        });
      }, Promise.resolve()).then(function () { UI.tutupModal(); St.save(); St.emit('data'); tampilPin(hasil.length + ' PIN Dibuat', hasil); })
        .catch(function (e) { UI.tutupModal(); St.save(); St.emit('data'); UI.toast(e.message + (hasil.length ? ' (' + hasil.length + ' akun sudah berhasil.)' : ''), 'err'); if (hasil.length) tampilPin(hasil.length + ' PIN Dibuat', hasil); });
    });
  };

  // ---- impor Excel/CSV ----
  var ALIAS = { NIP: ['nip', 'nomorindukpegawai'], Nama: ['nama', 'namalengkap', 'namacoachee', 'namapeserta'], Email: ['email', 'emailaktif', 'alamatemail', 'surel'], Instansi: ['instansi', 'asalsekolah', 'sekolah', 'unitkerja', 'satuankerja', 'asalinstansi'],
    Jabatan: ['jabatan'], Angkatan: ['angkatan', 'kodeangkatan', 'kode', 'kodeangkatan'], Kelompok: ['kelompok', 'kel'], Coach: ['coach', 'namacoach', 'pelatih'], Mentor: ['mentor', 'namamentor'], No_HP: ['nohp', 'hp', 'nomorhp', 'telepon', 'telp', 'wa', 'whatsapp', 'nowa'] };
  function peta(header) {
    var m = {}; header.forEach(function (h, i) { var k = String(h).toLowerCase().replace(/[^a-z0-9]/g, ''); Object.keys(ALIAS).forEach(function (f) { if (m[f] === undefined && ALIAS[f].indexOf(k) >= 0) m[f] = i; }); });
    return m;
  }
  var IM = { rows: [] };
  Acts['c-impor'] = function () {
    IM.rows = [];
    UI.modal({ title: 'Impor Coachee dari Excel / CSV', width: '620px', body:
      '<div class="note info" style="margin-bottom:12px">Kolom yang dikenali: <b>Nama, Email</b> (wajib), NIP, Instansi/Asal Sekolah, Jabatan, Angkatan, Kelompok, Coach, Mentor, No HP. Email yang sudah ada hanya diperbarui, tidak digandakan.</div>' +
      '<label class="drop" for="im-f"><span class="ico">' + ic('upload', 'lg') + '</span><b id="im-fn">Pilih berkas .xlsx atau .csv</b><small>Baris pertama berisi judul kolom</small></label><input type="file" id="im-f" class="sr" accept=".xlsx,.csv,.txt">' +
      '<div id="im-res" style="margin-top:14px"></div>',
      foot: '<button class="btn ghost" data-act="c-templat">' + ic('download', 'sm') + 'Unduh Templat</button><span class="grow"></span><button class="btn line" data-act="tutup">Batal</button><button class="btn pri" id="im-go" disabled>Impor</button>' });
    U.$('#im-go').onclick = imporJalan;
  };
  Acts['c-templat'] = function () { U.unduh(U.xlsx('Templat', ['Nama', 'Email', 'NIP', 'Instansi', 'Jabatan', 'Angkatan', 'Kelompok', 'Coach', 'Mentor', 'No HP'], [['Contoh Nama, S.Pd', 'contoh@gmail.com', '199001012020012001', 'SMP Negeri 1 Contoh', 'Guru Ahli Pertama', St.cfg.ANGKATAN_AKTIF || 'XXIV', '1', 'Nama Coach', 'Nama Mentor', '081234567890']], [30, 30, 22, 28, 22, 10, 10, 22, 22, 16]), 'Templat_Impor_Coachee.xlsx'); };
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'im-f' || !e.target.files[0]) return;
    var f = e.target.files[0], res = U.$('#im-res'), go = U.$('#im-go'); go.disabled = true;
    U.$('#im-fn').textContent = f.name; res.innerHTML = '<div class="skel" style="height:60px"></div>';
    var baca = /\.xlsx$/i.test(f.name) ? f.arrayBuffer().then(U.bacaXlsx) : f.text().then(U.parseCSV);
    baca.then(function (tbl) {
      if (tbl.length < 2) throw new Error('Berkas kosong atau hanya berisi judul kolom.');
      var m = peta(tbl[0]); if (m.Nama === undefined || m.Email === undefined) throw new Error('Kolom "Nama" dan "Email" tidak ditemukan pada baris pertama.');
      IM.rows = tbl.slice(1).map(function (r) { var o = {}; Object.keys(m).forEach(function (k) { o[k] = String(r[m[k]] === undefined ? '' : r[m[k]]).trim(); }); return o; }).filter(function (o) { return o.Nama || o.Email; });
      if (IM.rows.length > 3000) throw new Error('Maksimal 3.000 baris per berkas.');
      res.innerHTML = '<div class="skel" style="height:60px"></div>';
      return kirimImpor(true).then(function (r) {
        res.innerHTML = '<div class="grid" style="grid-template-columns:repeat(4,1fr);gap:10px">' + [['Baru', r.baru, 'green'], ['Diperbarui', r.diperbarui, 'blue'], ['Dilewati', r.dilewati, 'purple'], ['Bermasalah', r.galat.length, 'orange']].map(function (x) { return '<div class="stat ' + x[2] + '" style="padding:12px"><div class="t"><span>' + x[0] + '</span></div><div class="n" style="font-size:22px">' + x[1] + '</div></div>'; }).join('') + '</div>' +
          (r.galat.length ? '<div class="note amber" style="margin-top:10px;max-height:120px;overflow:auto"><b>Baris bermasalah (tidak diimpor):</b><br>' + r.galat.slice(0, 15).map(function (g) { return 'Baris ' + g.baris + ': ' + esc(g.alasan); }).join('<br>') + '</div>' : '') +
          '<p style="margin-top:10px;color:var(--muted)">Ini hanya pratinjau — belum ada data yang disimpan.</p>';
        go.disabled = !(r.baru || r.diperbarui); go.textContent = 'Impor ' + (r.baru + r.diperbarui) + ' baris';
      });
    }).catch(function (x) { IM.rows = []; res.innerHTML = '<div class="note red">' + esc(x.message) + '</div>'; });
  });
  function kirimImpor(dry) {
    var chunks = []; for (var i = 0; i < IM.rows.length; i += 300) chunks.push(IM.rows.slice(i, i + 300));
    var tot = { baru: 0, diperbarui: 0, dilewati: 0, galat: [] };
    return chunks.reduce(function (p, ch, ci) {
      return p.then(function () { if (!dry) St.tulis(); return API.call('coachee.impor', { rows: ch, dry: dry }, { timeout: 90000 }); }).then(function (r) {
        tot.baru += r.baru; tot.diperbarui += r.diperbarui; tot.dilewati += r.dilewati;
        r.galat.forEach(function (g) { tot.galat.push({ baris: g.baris + ci * 300 + 1, alasan: g.alasan }); });
      });
    }, Promise.resolve()).then(function () { return tot; });
  }
  function imporJalan() {
    var go = U.$('#im-go'); go.disabled = true; go.textContent = 'Mengimpor…';
    kirimImpor(false).then(function (r) { UI.tutupModal(); UI.toast(r.baru + ' coachee baru, ' + r.diperbarui + ' diperbarui.'); return St.refresh().then(function () { if (r.baru) { setTimeout(function () { UI.toast('Klik "Buat PIN sekarang" agar coachee baru dapat masuk.', 'warn', 6000); }, 600); } }); })
      .catch(function (e) { go.disabled = false; go.textContent = 'Coba lagi'; U.$('#im-res').insertAdjacentHTML('beforeend', '<div class="note red" style="margin-top:10px">' + esc(e.message) + '</div>'); });
  }

  // =============== PENGATURAN ===============
  var SYS = null;
  Pages.pengaturan = {
    head: function () { return ['Pengaturan', isAdmin() ? 'Akun, aplikasi, agenda, dan keamanan sistem' : 'Profil dan keamanan akun Anda']; },
    init: function () { SYS = null; },
    render: function () {
      var u = St.user, me = St.me || {}, adm = isAdmin();
      var akun = '<div class="card"><div class="card-h"><div><h2>Profil Akun</h2><div class="sub">' + esc(u.email) + ' · ' + esc(u.role) + '</div></div>' + U.av(u.nama, 'lg') + '</div>' +
        (u.darurat ? '<div class="note amber">Anda masuk dengan <b>akun darurat</b>. Buat akun Admin sungguhan di menu <b>Coachee</b>, lalu masuk dengan akun tersebut. Sandi darurat diganti lewat editor Apps Script.</div>' :
          '<form id="pf-form" class="form-g" novalidate>' + (me.Nama ? field('pf-nama', 'Nama', me.Nama, {}).replace('<input', '<input disabled') : '') + (me.Nama ? field('pf-hp', 'No. HP', me.No_HP, { inputmode: 'tel', max: 20 }) : '') +
          (me.Nama ? '<div class="full row"><button class="btn pri sm" type="submit">Simpan Profil</button></div>' : '') + '</form>') + '</div>';
      var pin = u.darurat ? '' : '<div class="card"><div class="card-h"><div><h2>Ganti PIN</h2><div class="sub">Minimal 6 karakter. Sesi di perangkat lain akan berakhir.</div></div></div><form id="pin-form" class="form-g" novalidate>' +
        '<div class="field full"><label for="pn-lama">PIN lama</label><input class="inp" id="pn-lama" type="password" autocomplete="current-password"></div>' +
        '<div class="field"><label for="pn-baru">PIN baru</label><input class="inp" id="pn-baru" type="password" autocomplete="new-password"></div><div class="field"><label for="pn-ulang">Ulangi PIN baru</label><input class="inp" id="pn-ulang" type="password" autocomplete="new-password"></div>' +
        '<div class="note red hide full" id="pn-err"></div><div class="full"><button class="btn pri sm" type="submit">Ganti PIN</button></div></form></div>';
      if (!adm) return '<div class="grid g75">' + akun + pin + '</div>';
      var c = St.cfg, yn = function (k) { return c[k] === 'ya' ? 'checked' : ''; };
      var app = '<div class="card"><div class="card-h"><div><h2>Pengaturan Aplikasi</h2><div class="sub">Berlaku langsung untuk semua pengguna</div></div></div><form id="app-form" class="form-g" novalidate>' +
        field('s-nama', 'Nama Aplikasi', c.NAMA_APLIKASI, { max: 40 }) + field('s-ins', 'Nama Instansi', c.NAMA_INSTANSI, { max: 80 }) + field('s-ang', 'Angkatan Aktif', c.ANGKATAN_AKTIF, { max: 20 }) +
        field('s-mb', 'Ukuran Maks. Berkas (MB)', c.MAKS_MB, { inputmode: 'numeric', hint: '1–25 MB' }) + field('s-fmt', 'Format Berkas', c.FORMAT_BERKAS, { full: 1, hint: 'Pisahkan dengan koma: pdf, doc, docx' }) +
        field('s-mail', 'Email Penerima Notifikasi Laporan Baru', c.EMAIL_ADMIN_NOTIF, { full: 1, hint: 'Pisahkan dengan koma. Kosong = pemilik skrip.' }) +
        '<label class="toggle full"><input type="checkbox" id="s-notif" ' + yn('NOTIF_EMAIL_AKTIF') + '>Kirim notifikasi email otomatis</label><label class="toggle full"><input type="checkbox" id="s-lapak" ' + yn('LAPAK_AKTIF') + '>Tampilkan galeri publik SIMPATI LAPAK</label><label class="toggle full"><input type="checkbox" id="s-nama2" ' + yn('LAPAK_TAMPIL_NAMA') + '>Tampilkan nama coachee di galeri publik</label>' +
        field('s-url', 'Alamat Aplikasi (GitHub Pages)', '', { full: 1, ph: 'https://username.github.io/simpati/', hint: 'Dipakai sebagai tombol di email. Kosongkan bila tidak ingin mengubah.' }) +
        '<div class="note red hide full" id="app-err"></div><div class="full"><button class="btn pri sm" type="submit">Simpan Pengaturan</button></div></form></div>';
      var ag = '<div class="card"><div class="card-h"><div><h2>Agenda Pelatihan</h2><div class="sub">Tampil di dashboard coachee</div></div><button class="btn pri sm" data-act="ag-edit">' + ic('plus', 'sm') + 'Tambah</button></div><div id="ag-list">' + agendaList() + '</div></div>';
      var sys = '<div class="card"><div class="card-h"><div><h2>Keamanan &amp; Sistem</h2><div class="sub">Status rahasia ditampilkan tersamar</div></div><button class="iconbtn" data-act="sys-muat" title="Muat ulang">' + ic('refresh', 'sm') + '</button></div><div id="sys-box">' + UI.skel(3, 28) + '</div></div>';
      var mig = '<div class="card"><div class="card-h"><div><h2>Migrasi dari Spreadsheet Lama</h2><div class="sub">Sumber hanya dibaca, tidak diubah. Aman diulang.</div></div></div><form id="mg-form" class="form-g" novalidate>' +
        field('mg-src', 'Tautan / ID Spreadsheet Lama', '', { full: 1, ph: 'https://docs.google.com/spreadsheets/d/…' }) + field('mg-tipe', 'Jenis Data', 'coachee', { tag: 'select', opts: [['coachee', 'Data Coachee'], ['laporan', 'Data Laporan']], full: 1 }) +
        '<div class="full row"><button class="btn line sm" type="submit" data-dry="1">Pindai (tanpa menyimpan)</button><button class="btn pri sm" type="submit" data-dry="0">Jalankan Migrasi</button></div><div class="full" id="mg-res"></div></form></div>';
      return '<div class="grid g75" style="align-items:start"><div class="grid" style="gap:20px">' + akun + app + mig + '</div><div class="grid" style="gap:20px">' + pin + ag + sys + '</div></div>';
    },
    after: function () { if (isAdmin()) sysMuat(); },
    update: function () { var l = U.$('#ag-list'); if (l) l.innerHTML = agendaList(); }
  };
  function agendaList() {
    var a = St.agenda.slice().sort(function (x, y) { return String(y.Tanggal).localeCompare(String(x.Tanggal)); });
    if (!a.length) return UI.empty('cal', 'Belum ada agenda', 'Tambahkan jadwal pelatihan untuk coachee.');
    return '<div class="list">' + a.slice(0, 12).map(function (x) { return '<div class="li"><span class="docico">' + ic('cal') + '</span><div class="grow"><div class="t">' + esc(x.Judul) + '</div><div class="s">' + U.tgl(x.Tanggal) + (x.Angkatan ? ' · Angkatan ' + esc(x.Angkatan) : ' · Semua angkatan') + '</div></div><button class="iconbtn" data-act="ag-edit" data-id="' + esc(x.ID_Agenda) + '">' + ic('pencil', 'sm') + '</button><button class="iconbtn" data-act="ag-hapus" data-id="' + esc(x.ID_Agenda) + '">' + ic('trash', 'sm') + '</button></div>'; }).join('') + '</div>';
  }
  function sysMuat() {
    API.call('sistem.status').then(function (r) {
      var b = U.$('#sys-box'); if (!b) return; SYS = r;
      var dot = function (ok, t, bad) { return '<span class="badge ' + (ok ? 'b-ok' : 'b-rev') + '">' + (ok ? t : bad) + '</span>'; };
      b.innerHTML = '<dl class="kv"><dt>Versi API</dt><dd>' + esc(r.versi) + '</dd><dt>Rahasia sesi</dt><dd>' + dot(r.sessionSecret, 'Terpasang', 'Belum ada') + '</dd><dt>Akun darurat</dt><dd>' + dot(r.aksesDarurat, 'Terpasang', 'Belum ada') + '</dd>' +
        '<dt>Pemicu email</dt><dd>' + dot(r.triggerAntrian, 'Aktif', 'Belum aktif — jalankan setupAppEnvironment') + '</dd><dt>Spreadsheet</dt><dd>' + esc(r.spreadsheet || '—') + '</dd><dt>Folder induk</dt><dd>' + esc(r.folderInduk || '—') + '</dd>' +
        '<dt>Kuota email</dt><dd>' + (r.kuotaEmail === null ? '—' : U.num(r.kuotaEmail) + ' tersisa hari ini') + '</dd></dl>' +
        '<button class="btn danger sm" style="margin-top:14px" data-act="sys-rotasi">' + ic('shield', 'sm') + 'Akhiri Semua Sesi Login</button>';
    }).catch(function (e) { var b = U.$('#sys-box'); if (b) b.innerHTML = '<div class="note red">' + esc(e.message) + '</div>'; });
  }
  Acts['sys-muat'] = function () { var b = U.$('#sys-box'); if (b) b.innerHTML = UI.skel(3, 28); sysMuat(); };
  Acts['sys-rotasi'] = function () {
    UI.confirm('Akhiri semua sesi login?', 'Semua pengguna, termasuk Anda, harus masuk kembali. Gunakan bila ada dugaan akun disalahgunakan.', 'Ya, akhiri semua sesi', true).then(function (ok) {
      if (!ok) return; API.call('sistem.rotasiSesi').then(function () { St.keluar(); location.hash = '#/login'; App.mulai(false); UI.toast('Semua sesi berakhir. Silakan masuk kembali.'); }).catch(function (e) { UI.toast(e.message, 'err'); });
    });
  };
  document.addEventListener('submit', function (e) {
    var id = e.target.id; if (!/^(pf-form|pin-form|app-form|mg-form|ag-form)$/.test(id)) return;
    e.preventDefault();
    var btn = e.submitter || e.target.querySelector('button[type=submit]');
    if (id === 'pf-form') {
      St.tulis(); API.call('akun.profil', { No_HP: U.$('#pf-hp').value }).then(function (r) { if (St.me) { St.me.No_HP = r.No_HP; St.save(); } UI.toast('Profil disimpan.'); }).catch(function (x) { UI.toast(x.message, 'err'); });
    } else if (id === 'pin-form') {
      var er = U.$('#pn-err'), lama = U.$('#pn-lama').value, baru = U.$('#pn-baru').value, ul = U.$('#pn-ulang').value; er.classList.add('hide');
      var tampil = function (m) { er.textContent = m; er.classList.remove('hide'); };
      if (!lama || baru.length < 6) return tampil('Isi PIN lama dan PIN baru minimal 6 karakter.'); if (baru !== ul) return tampil('Konfirmasi PIN baru tidak sama.');
      btn.disabled = true;
      API.call('akun.gantiPin', { lama: lama, baru: baru }).then(function (r) { var ingat = false; try { ingat = !!localStorage.getItem('simpati.sess'); } catch (z) { /* sessionStorage */ } St.simpanSesi(r.token, St.user, ingat); e.target.reset(); UI.toast('PIN berhasil diganti.'); })
        .catch(function (x) { tampil(x.message); }).then(function () { btn.disabled = false; });
    } else if (id === 'app-form') {
      var er2 = U.$('#app-err'); er2.classList.add('hide');
      var nilai = { NAMA_APLIKASI: U.$('#s-nama').value, NAMA_INSTANSI: U.$('#s-ins').value, ANGKATAN_AKTIF: U.$('#s-ang').value, MAKS_MB: U.$('#s-mb').value, FORMAT_BERKAS: U.$('#s-fmt').value, EMAIL_ADMIN_NOTIF: U.$('#s-mail').value,
        NOTIF_EMAIL_AKTIF: U.$('#s-notif').checked ? 'ya' : 'tidak', LAPAK_AKTIF: U.$('#s-lapak').checked ? 'ya' : 'tidak', LAPAK_TAMPIL_NAMA: U.$('#s-nama2').checked ? 'ya' : 'tidak' };
      var url = U.$('#s-url').value.trim(); if (url) nilai.FRONTEND_URL = url;
      btn.disabled = true; St.tulis();
      API.call('pengaturan.simpan', { nilai: nilai }).then(function (r) { St.cfg = r.cfg; St.save(); St.emit('data'); UI.toast('Pengaturan disimpan.'); U.$('#s-url').value = ''; })
        .catch(function (x) { er2.textContent = x.message; er2.classList.remove('hide'); }).then(function () { btn.disabled = false; });
    } else if (id === 'mg-form') {
      var dry = btn && btn.dataset.dry === '1', src = U.$('#mg-src').value.trim(), box = U.$('#mg-res');
      if (!src) return UI.toast('Masukkan tautan atau ID spreadsheet lama.', 'warn');
      var go = function () {
        box.innerHTML = '<div class="skel" style="height:60px"></div>'; St.tulis();
        API.call('migrasi.jalankan', { sumber: src, tipe: U.$('#mg-tipe').value, dry: dry }, { timeout: 120000 }).then(function (r) {
          var h = r.hasil; box.innerHTML = '<div class="note ' + (dry ? 'info' : 'green') + '"><b>' + (dry ? 'Hasil pindai (belum disimpan)' : 'Migrasi selesai') + '</b><br>' + Object.keys(h).filter(function (k) { return typeof h[k] === 'number'; }).map(function (k) { return esc(k) + ': <b>' + h[k] + '</b>'; }).join(' · ') + (h.galat && h.galat.length ? '<br><br>' + h.galat.slice(0, 10).map(function (g) { return esc(typeof g === 'string' ? g : (g.baris ? 'Baris ' + g.baris + ': ' : '') + (g.alasan || '')); }).join('<br>') : '') + '</div>';
          if (!dry) St.refresh();
        }).catch(function (x) { box.innerHTML = '<div class="note red">' + esc(x.message) + '</div>'; });
      };
      if (dry) go(); else UI.confirm('Jalankan migrasi?', 'Data dari spreadsheet lama akan ditambahkan ke SIMPATI. Spreadsheet lama tidak diubah dan proses ini aman diulang.', 'Ya, jalankan').then(function (ok) { if (ok) go(); });
    } else if (id === 'ag-form') {
      var d = { ID_Agenda: btn.dataset.id || '', Tanggal: U.$('#ag-tgl').value, Judul: U.$('#ag-judul').value.trim(), Keterangan: U.$('#ag-ket').value.trim(), Angkatan: U.$('#ag-ang').value.trim() }, er3 = U.$('#ag-err');
      btn.disabled = true; St.tulis();
      API.call('agenda.simpan', d).then(function (r) { var row = U.unpack(r.agenda)[0], i = St.agenda.findIndex(function (a) { return a.ID_Agenda === row.ID_Agenda; }); if (i < 0) St.agenda.push(row); else St.agenda[i] = row; St.save(); St.emit('data'); UI.tutupModal(); UI.toast('Agenda disimpan.'); })
        .catch(function (x) { btn.disabled = false; er3.textContent = x.message; er3.classList.remove('hide'); });
    }
  });
  Acts['ag-edit'] = function (t) {
    var a = t.dataset.id ? St.agenda.filter(function (x) { return x.ID_Agenda === t.dataset.id; })[0] : null, v = a || {};
    UI.modal({ title: a ? 'Ubah Agenda' : 'Tambah Agenda', width: '480px', body: '<form id="ag-form" novalidate><div class="form-g">' + field('ag-tgl', 'Tanggal', v.Tanggal || U.tglIn(new Date()), { type: 'date', req: 1, full: 1 }) + field('ag-judul', 'Judul', v.Judul, { req: 1, max: 120, full: 1 }) + field('ag-ket', 'Keterangan', v.Keterangan, { max: 300, full: 1 }) + field('ag-ang', 'Angkatan (kosong = semua)', v.Angkatan, { max: 20, full: 1 }) +
      '</div><div class="note red hide" id="ag-err" style="margin-top:12px"></div><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn line" type="button" data-act="tutup">Batal</button><button class="btn pri" type="submit" data-id="' + esc(v.ID_Agenda || '') + '">Simpan</button></div></form>' });
  };
  Acts['ag-hapus'] = function (t) {
    var id = t.dataset.id; UI.confirm('Hapus agenda ini?', 'Agenda dihapus dari dashboard coachee.', 'Hapus', true).then(function (ok) {
      if (!ok) return; St.tulis(); API.call('agenda.hapus', { id: id }).then(function () { St.agenda = St.agenda.filter(function (a) { return a.ID_Agenda !== id; }); St.save(); St.emit('data'); UI.toast('Agenda dihapus.'); }).catch(function (e) { UI.toast(e.message, 'err'); });
    });
  };

  // =============== BANTUAN ===============
  Pages.bantuan = {
    head: function () { return ['Bantuan', 'Pertanyaan yang sering diajukan']; },
    render: function () {
      var adm = isAdmin();
      var q = adm ? [
        ['Bagaimana memverifikasi laporan?', 'Buka menu Laporan, klik Verifikasi pada baris laporan, tinjau berkas, lalu pilih Setujui atau Minta Revisi disertai catatan. Untuk banyak laporan sekaligus, centang barisnya lalu klik Setujui.'],
        ['Bagaimana menambahkan coachee banyak sekaligus?', 'Menu Coachee → Impor Excel. Unduh templat, isi, lalu unggah. Setelah itu klik "Buat PIN sekarang" agar PIN dikirim ke email masing-masing.'],
        ['Coachee lupa PIN?', 'Menu Coachee → ikon kunci pada baris coachee → Reset PIN. PIN baru dikirim ke email dan ditampilkan sekali di layar.'],
        ['Email tidak terkirim?', 'Pastikan pemicu antrian aktif (Pengaturan → Keamanan & Sistem) dan kuota email harian Google belum habis. Email dikirim paling lambat 1 menit setelah aksi.'],
        ['Kapan laporan tampil di SIMPATI LAPAK?', 'Hanya laporan berstatus Terverifikasi. Berkas dibagikan setelah diverifikasi dan kembali privat bila statusnya diubah.']
      ] : [
        ['Bagaimana mengunggah laporan?', 'Klik Unggah Laporan, isi judul, pilih berkas ' + String(St.cfg.FORMAT_BERKAS || 'pdf,doc,docx').toUpperCase() + ' (maks ' + (St.cfg.MAKS_MB || 10) + ' MB), lalu Kirim Laporan.'],
        ['Laporan saya diminta revisi, apa yang dilakukan?', 'Baca catatan verifikator pada dashboard atau detail laporan, perbaiki berkas, lalu klik Unggah Perbaikan Berkas. Status kembali menjadi Menunggu Verifikasi.'],
        ['Lupa PIN?', 'Hubungi admin ' + (St.cfg.NAMA_INSTANSI || 'BPSDM') + ' untuk reset PIN. Setelah masuk, ganti PIN di menu Pengaturan.'],
        ['Apakah berkas saya bisa dilihat orang lain?', 'Berkas bersifat privat. Hanya laporan yang sudah terverifikasi yang muncul di galeri publik SIMPATI LAPAK.']
      ];
      return '<div class="grid g75" style="align-items:start"><div class="card faq"><div class="card-h"><h2>Pertanyaan Umum</h2></div>' + q.map(function (x, i) { return '<details ' + (i === 0 ? 'open' : '') + '><summary>' + esc(x[0]) + ic('chd', 'sm') + '</summary><p>' + esc(x[1]) + '</p></details>'; }).join('') + '</div>' +
        '<div class="card"><div class="card-h"><h2>Butuh Bantuan Lain?</h2></div><p style="color:var(--muted);line-height:1.6">Hubungi admin ' + esc(St.cfg.NAMA_INSTANSI || 'BPSDM') + ' melalui kanal resmi angkatan Anda. Sertakan nama, angkatan, dan tangkapan layar kendala.</p><a class="btn soft block" style="margin-top:14px" href="#/lapak">' + ic('globe', 'sm') + 'Buka SIMPATI LAPAK</a></div></div>';
    }
  };
})();
