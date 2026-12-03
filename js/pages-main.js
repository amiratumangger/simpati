/* Halaman utama: Dashboard (admin & coachee), Daftar Laporan + Drawer verifikasi, Unggah. */
(function () {
  var esc = U.esc;
  var isAdmin = function () { return St.user && St.user.role === 'Admin'; };
  var ST = { all: 'Semua', wait: 'Menunggu', ok: 'Terverifikasi', rev: 'Perlu Revisi' };
  var STMAP = { wait: 'Menunggu Verifikasi', ok: 'Terverifikasi', rev: 'Perlu Revisi' };
  function icoStatus(s) { return s === 'Terverifikasi' ? '' : s === 'Perlu Revisi' ? 'rev' : 'wait'; }
  function nm(l) { return (l._c && l._c.Nama) || '—'; }

  // =============== DASHBOARD ===============
  var DS = { tab: 'all', tren: 'bulan' };
  function daftarMini(list, n) {
    if (!list.length) return UI.empty('doc', 'Belum ada laporan', 'Laporan yang masuk akan tampil di sini.');
    return '<div class="list">' + list.slice(0, n).map(function (l) {
      return '<div class="li click" data-act="buka-lap" data-id="' + esc(l.ID_Laporan) + '"><span class="docico ' + icoStatus(l.Status_Verifikasi) + '">' + ic('doc') + '</span>' +
        '<div class="grow"><div class="t">' + esc(l.Judul) + '</div><div class="s">' + (isAdmin() ? esc(nm(l)) + ' · ' + esc(l._c.Angkatan ? 'Angkatan ' + l._c.Angkatan : '') : 'Diunggah ' + U.tgl(l.Tanggal_Unggah)) + '</div></div>' +
        '<span class="d">' + U.tgl(l.Tanggal_Unggah) + '</span>' + U.badge(l.Status_Verifikasi) + '</div>';
    }).join('') + '</div>';
  }
  function dashTabList() {
    var list = St.laporan.filter(function (l) { return DS.tab === 'all' || l.Status_Verifikasi === STMAP[DS.tab]; });
    return daftarMini(list, 5);
  }
  function tabsHtml(hit, act, cur) {
    var cnt = { all: hit.total, wait: hit.wait, ok: hit.ok, rev: hit.rev };
    return '<div class="tabs">' + Object.keys(ST).map(function (k) { return '<button data-act="' + act + '" data-v="' + k + '" class="' + (cur === k ? 'on' : '') + '">' + ST[k] + '<span class="n">' + cnt[k] + '</span></button>'; }).join('') + '</div>';
  }
  function adminDash() {
    var s = St.stats(), hit = St.hitung(St.laporan);
    var terkini = St.laporan.slice(0, 4);
    return '<section class="grid g4">' +
      UI.stat('green', 'users', 'Total Coachee', s.coachee, '<span>+' + s.coacheeBulanIni + ' coachee bulan ini</span>', '<span class="pill">Angkatan ' + esc(St.cfg.ANGKATAN_AKTIF || '—') + '</span>') +
      UI.stat('blue', 'doc', 'Total Laporan', s.laporan, '<span>' + s.rate + '% tingkat pengumpulan</span>', '<span class="pill">' + (s.growth === null ? s.lapBulan + ' bln ini' : (s.growth >= 0 ? '+' : '') + String(s.growth).replace('.', ',') + '%') + '</span>') +
      UI.stat('purple', 'checkc', 'Terverifikasi', s.ok, '<span>' + s.okMinggu + ' laporan minggu ini</span>', '<span class="pill">' + (s.laporan ? Math.round(s.ok / s.laporan * 100) : 0) + '%</span>') +
      UI.stat('orange', 'clip', 'Menunggu Verifikasi', s.wait, '<a class="f-link" href="#/laporan?tab=wait">Perlu Tinjauan Sekarang ' + ic('arrow', 'xs') + '</a>', s.wait ? '<span class="pill ' + (s.wait > 10 ? 'pulse' : '') + '">Prioritas</span>' : '<span class="pill">Aman</span>') +
      '</section>' +
      '<section class="grid g75"><div class="card"><div class="card-h"><div><h2>Daftar Laporan Aktualisasi</h2></div><a class="btn soft sm" href="#/laporan">Lihat semua ' + ic('arrow', 'xs') + '</a></div><div id="ds-tabs">' + tabsHtml(hit, 'ds-tab', DS.tab) + '</div><div id="ds-list" style="margin-top:8px">' + dashTabList() + '</div></div>' +
      '<div class="card"><div class="card-h"><div><h2>Tren Laporan Masuk</h2><div class="sub">Jumlah laporan diunggah</div></div><select class="inp" id="ds-tren" style="width:auto;height:34px;font-weight:700;border-radius:10px"><option value="bulan" ' + (DS.tren === 'bulan' ? 'selected' : '') + '>Bulanan</option><option value="minggu" ' + (DS.tren === 'minggu' ? 'selected' : '') + '>Mingguan</option></select></div><div id="ds-chart">' + UI.area(St.tren(DS.tren), 'd') + '</div></div></section>' +
      '<section class="grid g75"><div class="card"><div class="card-h"><div><h2>Laporan Coachee Terkini</h2><div class="sub">Aktivitas unggahan terbaru</div></div></div>' +
      (terkini.length ? '<div class="list">' + terkini.map(function (l) {
        var w = l.Status_Verifikasi === 'Menunggu Verifikasi';
        return '<div class="li"><span class="click" data-act="buka-lap" data-id="' + esc(l.ID_Laporan) + '">' + U.av(nm(l)) + '</span><div class="grow click" data-act="buka-lap" data-id="' + esc(l.ID_Laporan) + '"><div class="t">' + esc(nm(l)) + '</div><div class="s">' + esc(l._c.NIP || l._c.ID_Coachee || '') + ' · ' + esc(U.rel(l.Tanggal_Unggah)) + '</div></div>' + U.badge(l.Status_Verifikasi) +
          '<button class="btn sm ' + (w ? 'pri' : 'line') + '" data-act="buka-lap" data-id="' + esc(l.ID_Laporan) + '">' + (w ? 'Verifikasi' : 'Tinjau') + '</button></div>';
      }).join('') + '</div>' : UI.empty('users', 'Belum ada aktivitas', 'Belum ada coachee yang mengunggah laporan.')) + '</div>' +
      '<div class="card"><div class="card-h"><div><h2>Sebaran Status Laporan</h2><div class="sub">Dari ' + U.num(s.coachee) + ' coachee aktif</div></div></div>' + UI.donut(St.sebaran(), U.num(s.coachee)) +
      '<button class="btn line block" data-act="rekap-pdf" style="margin-top:18px">' + ic('print', 'sm') + 'Unduh Rekap PDF</button></div></section>';
  }
  document.addEventListener('change', function (e) { if (e.target.id === 'ds-tren') { DS.tren = e.target.value; var c = U.$('#ds-chart'); if (c) c.innerHTML = UI.area(St.tren(DS.tren), 'd'); } });
  Acts['ds-tab'] = function (t) { DS.tab = t.dataset.v; U.$('#ds-tabs').innerHTML = tabsHtml(St.hitung(St.laporan), 'ds-tab', DS.tab); U.$('#ds-list').innerHTML = dashTabList(); };

  function langkah(l) { // 4 tahap alur verifikasi
    var s = l ? l.Status_Verifikasi : '', n = s === 'Terverifikasi' ? 4 : s === 'Perlu Revisi' ? 3 : s ? 2 : 0;
    var arr = [['Draf Diunggah', 'upload'], ['Review Mentor & Coach', 'users'], ['Revisi Catatan Admin', 'pencil'], ['Verifikasi Final BPSDM', 'shield']];
    return '<div class="stepper">' + arr.map(function (a, i) {
      var cls = s === 'Terverifikasi' ? 'done' : (i + 1 < n ? 'done' : (i + 1 === n ? 'now' + (s === 'Perlu Revisi' ? ' rev' : '') : ''));
      if (s === 'Menunggu Verifikasi' && i === 2) cls = '';
      return '<div class="step ' + cls + '"><span class="c">' + (cls.indexOf('done') === 0 ? ic('check', 'sm') : ic(a[1], 'sm')) + '</span><span>' + a[0] + '</span></div>';
    }).join('') + '</div>';
  }
  function coacheeDash() {
    var me = St.me || {}, s = St.hitung(St.laporan);
    var aktif = St.laporan.filter(function (l) { return l.Status_Verifikasi !== 'Terverifikasi'; })[0] || St.laporan[0];
    var agenda = St.agenda.slice().sort(function (a, b) { return String(a.Tanggal).localeCompare(String(b.Tanggal)); });
    var hariIni = U.tglIn(new Date());
    var idx = agenda.findIndex(function (a) { return a.Tanggal >= hariIni; }); if (idx < 0) idx = Math.max(0, agenda.length - 4);
    agenda = agenda.slice(Math.max(0, idx - 1), idx + 4);
    return '<section class="card hello"><div><h2 style="font-size:20px;font-weight:800">Selamat Datang, ' + esc(me.Nama || St.user.nama) + '!</h2>' +
      '<div class="row" style="margin-top:10px;gap:8px">' + (me.Angkatan ? '<span class="chip">' + ic('cap', 'xs') + 'Angkatan ' + esc(me.Angkatan) + '</span>' : '') + (me.Jabatan ? '<span class="chip">' + esc(me.Jabatan) + '</span>' : '') + (me.Instansi ? '<span class="chip">' + ic('bank', 'xs') + esc(me.Instansi) + '</span>' : '') + (me.Coach ? '<span class="chip">' + ic('user', 'xs') + 'Coach: ' + esc(me.Coach) + '</span>' : '') + '</div></div>' +
      '<a class="btn pri" href="#/unggah">' + ic('upload', 'sm') + 'Unggah Laporan Baru</a></section>' +
      '<section class="grid g3">' + UI.stat('blue', 'doc', 'Laporan Saya', s.total, '<span>Total berkas diunggah</span>', '') +
      UI.stat('purple', 'checkc', 'Terverifikasi', s.ok, '<span>Sudah disetujui BPSDM</span>', '') +
      UI.stat('orange', 'alert', 'Perlu Revisi', s.rev, '<span>' + (s.wait ? s.wait + ' menunggu verifikasi' : 'Perlu perbaikan berkas') + '</span>', '') + '</section>' +
      '<section class="grid g75"><div class="grid" style="gap:20px;align-content:start">' +
      '<div class="card"><div class="card-h"><h2>Alur Verifikasi Laporan Berjalan</h2></div>' + (aktif ? langkah(aktif) +
        '<div class="note info" style="margin-top:18px;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span class="docico" style="background:#fff">' + ic('doc') + '</span><div class="grow"><small style="font-weight:800;letter-spacing:.06em;text-transform:uppercase;font-size:10px">Dokumen Aktif</small><div style="font-weight:800;color:var(--text)">' + esc(aktif.Judul) + '</div><div style="font-size:12px;color:var(--muted)">#' + esc(aktif.ID_Laporan) + ' · diunggah ' + U.tgl(aktif.Tanggal_Unggah) + '</div></div>' + U.badge(aktif.Status_Verifikasi) + '</div>'
        : UI.empty('upload', 'Belum ada laporan', 'Unggah laporan aktualisasi pertama Anda untuk memulai alur verifikasi.', '<a class="btn pri" href="#/unggah">Unggah Laporan</a>')) + '</div>' +
      (aktif && aktif.Status_Verifikasi === 'Perlu Revisi' ? '<div class="note amber"><div class="row" style="gap:10px;margin-bottom:6px"><span style="color:#B45309">' + ic('alert') + '</span><b style="font-size:15px">Catatan Verifikasi</b></div><p style="line-height:1.6">' + esc(aktif.Catatan_Admin || 'Admin meminta perbaikan pada berkas.') + '</p><div class="row" style="margin-top:12px"><button class="btn warn sm" data-act="buka-lap" data-id="' + esc(aktif.ID_Laporan) + '">Lihat Rincian Revisi</button><a class="btn pri sm" href="#/unggah/' + esc(aktif.ID_Laporan) + '">' + ic('upload', 'xs') + 'Unggah Perbaikan Berkas</a></div></div>' : '') +
      '<div class="card"><div class="card-h"><h2>Berkas Laporan Saya</h2><a class="btn soft sm" href="#/laporan">Lihat semua</a></div>' +
      (St.laporan.length ? '<div class="list">' + St.laporan.slice(0, 5).map(function (l) {
        return '<div class="li"><span class="docico ' + icoStatus(l.Status_Verifikasi) + '">' + ic('doc') + '</span><div class="grow click" data-act="buka-lap" data-id="' + esc(l.ID_Laporan) + '"><div class="t">' + esc(l.Judul) + '</div><div class="s">' + esc(l.Nama_File || 'Tautan Drive') + (l.Ukuran_KB > 0 ? ' · ' + U.ukuran(l.Ukuran_KB) : '') + ' · ' + U.tgl(l.Tanggal_Unggah) + '</div></div>' + U.badge(l.Status_Verifikasi) +
          '<button class="iconbtn" title="Unduh" data-act="berkas" data-mode="unduh" data-id="' + esc(l.ID_Laporan) + '">' + ic('download', 'sm') + '</button></div>';
      }).join('') + '</div>' : UI.empty('doc', 'Belum ada berkas', '')) + '</div></div>' +
      '<div class="grid" style="gap:20px;align-content:start"><div class="card"><div class="card-h"><h2>Jadwal &amp; Agenda Pelatihan</h2></div>' +
      (agenda.length ? '<div class="list">' + agenda.map(function (a) {
        var d = new Date(a.Tanggal + 'T00:00:00'), lewat = a.Tanggal < hariIni;
        return '<div class="li" style="opacity:' + (lewat ? .55 : 1) + '"><div style="width:46px;text-align:center;background:' + (lewat ? 'var(--soft)' : 'var(--pri-50)') + ';border-radius:12px;padding:6px 0;flex:none"><div style="font-size:17px;font-weight:800;line-height:1">' + d.getDate() + '</div><div style="font-size:10px;font-weight:800;text-transform:uppercase;color:var(--muted)">' + U.BULAN[d.getMonth()] + '</div></div><div class="grow"><div class="t">' + esc(a.Judul) + '</div><div class="s">' + esc(a.Keterangan || (lewat ? 'Selesai' : 'Akan datang')) + '</div></div></div>';
      }).join('') + '</div>' : UI.empty('cal', 'Belum ada agenda', 'Admin belum menambahkan jadwal.')) + '</div>' +
      '<div class="card"><div class="card-h"><h2>Penyimpanan Terintegrasi</h2></div><div class="row" style="flex-wrap:nowrap;gap:12px"><span class="docico">' + ic('folder') + '</span><div class="grow"><div class="t" style="font-weight:700;word-break:break-all">SIMPATI/Angkatan_' + esc((me.Angkatan || '').replace(/[^A-Za-z0-9]+/g, '_')) + '/' + esc(String(me.Nama || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_')) + '</div><div class="s" style="font-size:12px;color:var(--muted)">Berkas Anda tersimpan otomatis di Google Drive.</div></div></div>' +
      (St.folder ? '<a class="btn line block" style="margin-top:14px" target="_blank" rel="noopener noreferrer" href="' + esc(St.folder) + '">' + ic('ext', 'sm') + 'Buka Folder Drive</a>' : '<div style="font-size:12px;color:var(--muted);margin-top:12px">Folder dibuat otomatis saat Anda mengunggah laporan pertama.</div>') + '</div></div></section>';
  }
  Pages.dashboard = {
    head: function () {
      var n = isAdmin() ? St.user.nama : (St.me && St.me.Nama) || St.user.nama;
      return ['Selamat ' + U.sapa() + ', ' + esc(String(n).split(' ')[0] === 'Akses' ? 'Admin' : n) + '! 👋', 'Sistem Informasi Laporan Aktualisasi Coachee'];
    },
    render: function () { return isAdmin() ? adminDash() : coacheeDash(); }
  };
  Acts['rekap-pdf'] = function () {
    var s = St.stats(), rows = {};
    St.laporan.forEach(function (l) { var a = l._c.Angkatan || '—'; rows[a] = rows[a] || { t: 0, ok: 0, w: 0, r: 0 }; rows[a].t++; if (l.Status_Verifikasi === 'Terverifikasi') rows[a].ok++; else if (l.Status_Verifikasi === 'Perlu Revisi') rows[a].r++; else rows[a].w++; });
    U.cetak('Rekap Laporan Aktualisasi — ' + (St.cfg.NAMA_APLIKASI || 'SIMPATI'), (St.cfg.NAMA_INSTANSI || '') + ' · per ' + U.tgl(new Date().toISOString()),
      ['Angkatan', 'Total Laporan', 'Terverifikasi', 'Menunggu', 'Perlu Revisi'], Object.keys(rows).sort().map(function (a) { return [a, rows[a].t, rows[a].ok, rows[a].w, rows[a].r]; }),
      [['Coachee aktif', U.num(s.coachee)], ['Total laporan', U.num(s.laporan)], ['Terverifikasi', U.num(s.ok)], ['Menunggu', U.num(s.wait)], ['Perlu revisi', U.num(s.rev)], ['Tingkat pengumpulan', s.rate + '%']]);
  };

  // =============== DAFTAR LAPORAN ===============
  var VL = { q: '', tab: 'all', ang: '', dari: '', sampai: '', page: 1, per: 10, sel: {} };
  function filtered() {
    var q = VL.q.trim().toLowerCase(), d1 = VL.dari ? Date.parse(VL.dari + 'T00:00:00') : 0, d2 = VL.sampai ? Date.parse(VL.sampai + 'T23:59:59') : 0;
    return St.laporan.filter(function (l) {
      if (VL.tab !== 'all' && l.Status_Verifikasi !== STMAP[VL.tab]) return false;
      if (VL.ang && l._c.Angkatan !== VL.ang) return false;
      if (d1 && l._t < d1) return false; if (d2 && l._t > d2) return false;
      return !q || l._q.indexOf(q) >= 0;
    });
  }
  function baseFilter() { // untuk hitungan tab (tanpa filter status)
    var t = VL.tab; VL.tab = 'all'; var r = filtered(); VL.tab = t; return r;
  }
  function barisTabel(l) {
    var adm = isAdmin(), c = l._c, sel = !!VL.sel[l.ID_Laporan], w = l.Status_Verifikasi === 'Menunggu Verifikasi';
    return '<tr class="rw ' + (sel ? 'sel' : '') + '" data-id="' + esc(l.ID_Laporan) + '">' + (adm ? '<td style="width:44px"><input type="checkbox" class="cb" data-act="pilih" data-id="' + esc(l.ID_Laporan) + '" ' + (sel ? 'checked' : '') + ' aria-label="Pilih"></td>' : '') +
      '<td><div class="row" style="flex-wrap:nowrap;gap:12px"><span class="docico ' + icoStatus(l.Status_Verifikasi) + '">' + ic('doc', 'sm') + '</span><div style="min-width:0;max-width:210px"><div class="nm click" data-act="buka-lap" data-id="' + esc(l.ID_Laporan) + '" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(l.Judul) + '">' + esc(l.Judul) + '</div><div class="sm">' + esc(l.Nama_File || 'Tautan Drive') + (l.Ukuran_KB > 0 ? ' · ' + U.ukuran(l.Ukuran_KB) : '') + (Number(l.Revisi_Ke) > 0 ? ' · Revisi ke-' + l.Revisi_Ke : '') + '</div></div></div></td>' +
      (adm ? '<td><div class="row" style="flex-wrap:nowrap;gap:10px">' + U.av(nm(l), 'sm') + '<div><div class="nm">' + esc(nm(l)) + '</div><div class="sm" style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(c.Instansi || c.NIP || '') + '</div></div></div></td>' +
        '<td style="white-space:nowrap"><div class="nm">' + (c.Angkatan ? esc(c.Angkatan) : '—') + (c.Kelompok ? ' · Kel. ' + esc(c.Kelompok) : '') + '</div><div class="sm">' + (c.Coach ? 'Coach: ' + esc(c.Coach) : '') + '</div></td>' : '') +
      '<td style="white-space:nowrap"><div class="nm" style="font-weight:600">' + U.tgl(l.Tanggal_Unggah) + '</div><div class="sm">' + esc(U.rel(l.Tanggal_Unggah)) + '</div></td><td>' + U.badge(l.Status_Verifikasi) + '</td>' +
      '<td class="ac"><button class="btn sm ' + (adm && w ? 'pri' : 'line') + '" data-act="buka-lap" data-id="' + esc(l.ID_Laporan) + '">' + (adm ? (w ? 'Verifikasi' : 'Tinjau') : 'Detail') + '</button></td></tr>';
  }
  function tabelIsi() {
    var list = filtered(), pages = Math.max(1, Math.ceil(list.length / VL.per)); if (VL.page > pages) VL.page = pages;
    var part = list.slice((VL.page - 1) * VL.per, VL.page * VL.per), adm = isAdmin();
    var head = '<tr>' + (adm ? '<th><input type="checkbox" class="cb" id="lp-all" data-act="pilih-semua" aria-label="Pilih semua"></th>' : '') + '<th>Judul Laporan &amp; Berkas</th>' + (adm ? '<th>Coachee / Peserta</th><th>Angkatan</th>' : '') + '<th>Tgl Unggah</th><th>Status</th><th style="text-align:right">Aksi</th></tr>';
    var body = part.length ? part.map(barisTabel).join('') : '<tr><td colspan="' + (adm ? 7 : 4) + '">' + UI.empty('search', 'Tidak ada laporan', VL.q || VL.ang || VL.dari || VL.sampai || VL.tab !== 'all' ? 'Coba ubah kata kunci atau filter.' : 'Belum ada laporan yang masuk.') + '</td></tr>';
    return { html: '<table class="tb"><thead>' + head + '</thead><tbody>' + body + '</tbody></table>', list: list, pages: pages, part: part };
  }
  function bulkInfo() {
    var n = Object.keys(VL.sel).length, b = U.$('#lp-bulk'); if (!b) return;
    var w = Object.keys(VL.sel).filter(function (id) { return St.lmap[id] && St.lmap[id].Status_Verifikasi === 'Menunggu Verifikasi'; }).length;
    b.classList.toggle('hide', !n);
    b.innerHTML = '<span>' + n + ' laporan dipilih</span><button class="btn pri sm" data-act="massal" ' + (w ? '' : 'disabled') + '>' + ic('check', 'xs') + 'Setujui ' + w + ' yang menunggu</button><button class="btn ghost sm" data-act="pilih-batal">Batal pilih</button>';
  }
  function updateList() {
    var t = tabelIsi(), hit = St.hitung(baseFilter());
    U.$('#lp-tabs').innerHTML = tabsHtml(hit, 'lp-tab', VL.tab);
    U.$('#lp-tw').innerHTML = t.html;
    var from = t.list.length ? (VL.page - 1) * VL.per + 1 : 0;
    U.$('#lp-pg').innerHTML = '<span>Menampilkan ' + from + '–' + Math.min(VL.page * VL.per, t.list.length) + ' dari ' + U.num(t.list.length) + ' laporan</span>' + UI.pagination(VL.page, t.pages, 'lp-page');
    var all = U.$('#lp-all');
    if (all) { var n = t.part.filter(function (l) { return VL.sel[l.ID_Laporan]; }).length; all.checked = n > 0 && n === t.part.length; all.indeterminate = n > 0 && n < t.part.length; }
    bulkInfo();
  }
  function statsList() {
    var h = St.hitung(St.laporan);
    return UI.stat('blue', 'doc', isAdmin() ? 'Total Laporan' : 'Laporan Saya', h.total, '<span>Semua berkas</span>', '') + UI.stat('purple', 'checkc', 'Terverifikasi', h.ok, '<span>' + (h.total ? Math.round(h.ok / h.total * 100) : 0) + '% dari total</span>', '') +
      UI.stat('orange', 'clip', 'Menunggu Verifikasi', h.wait, '<span>Dalam antrean</span>', '') + UI.stat('green', 'alert', 'Perlu Revisi', h.rev, '<span>Menunggu perbaikan</span>', '');
  }
  Pages.laporan = {
    head: function () { return [isAdmin() ? 'Daftar Laporan' : 'Laporan Saya', isAdmin() ? 'Kelola dan verifikasi laporan aktualisasi coachee' : 'Pantau status laporan aktualisasi Anda']; },
    init: function (qs) {
      if (qs && qs.tab && ST[qs.tab]) { VL.tab = qs.tab; VL.page = 1; }
      if (qs && qs.q !== undefined) { VL.q = qs.q; VL.page = 1; }
    },
    render: function () {
      var adm = isAdmin();
      return '<section class="grid g4" id="lp-stats">' + statsList() + '</section>' +
        '<section class="card flush"><div class="toolbar"><div class="search2">' + ic('search', 'sm') + '<input class="inp" id="lp-q" placeholder="' + (adm ? 'Cari judul laporan, nama coachee, NIP, atau sekolah…' : 'Cari judul laporan…') + '" value="' + esc(VL.q) + '"></div>' +
        (adm ? '<select class="inp" id="lp-ang"><option value="">Semua Angkatan</option>' + St.angkatan().map(function (a) { return '<option value="' + esc(a) + '" ' + (VL.ang === a ? 'selected' : '') + '>Angkatan ' + esc(a) + '</option>'; }).join('') + '</select>' : '') +
        '<input class="inp" type="date" id="lp-d1" title="Dari tanggal" value="' + VL.dari + '"><input class="inp" type="date" id="lp-d2" title="Sampai tanggal" value="' + VL.sampai + '">' +
        '<button class="iconbtn" data-act="segarkan" title="Segarkan data">' + ic('refresh', 'sm') + '</button>' +
        '<span class="grow"></span><button class="btn line sm" data-act="xlsx-lap">' + ic('sheet', 'sm') + 'Unduh Excel</button><button class="btn line sm" data-act="pdf-lap">' + ic('print', 'sm') + 'Unduh PDF</button>' +
        (adm ? '' : '<a class="btn pri sm" href="#/unggah">' + ic('upload', 'sm') + 'Unggah Baru</a>') + '</div>' +
        '<div style="padding:0 20px" id="lp-tabs"></div><div class="bulk hide" id="lp-bulk"></div><div class="tw" id="lp-tw"></div><div class="pager" id="lp-pg"></div></section>';
    },
    after: function () { updateList(); },
    update: function () { var s = U.$('#lp-stats'); if (s) { s.innerHTML = statsList(); updateList(); } },
    cleanup: function () { VL.sel = {}; }
  };
  document.addEventListener('input', U.debounce(function (e) { if (e.target.id === 'lp-q') { VL.q = e.target.value; VL.page = 1; updateList(); } }, 90));
  document.addEventListener('change', function (e) {
    var id = e.target.id;
    if (id === 'lp-ang') { VL.ang = e.target.value; VL.page = 1; updateList(); }
    else if (id === 'lp-d1') { VL.dari = e.target.value; VL.page = 1; updateList(); }
    else if (id === 'lp-d2') { VL.sampai = e.target.value; VL.page = 1; updateList(); }
  });
  Acts['lp-tab'] = function (t) { VL.tab = t.dataset.v; VL.page = 1; updateList(); };
  Acts['lp-page'] = function (t) { VL.page = Number(t.dataset.p); updateList(); var tw = U.$('#lp-tw'); if (tw) tw.scrollIntoView({ block: 'nearest' }); };
  Acts.pilih = function (t) { if (t.checked) VL.sel[t.dataset.id] = 1; else delete VL.sel[t.dataset.id]; var tr = t.closest('tr'); if (tr) tr.classList.toggle('sel', t.checked); updateHeadChk(); bulkInfo(); };
  function updateHeadChk() { var all = U.$('#lp-all'); if (!all) return; var rows = U.$$('#lp-tw .rw .cb'), n = rows.filter(function (c) { return c.checked; }).length; all.checked = n > 0 && n === rows.length; all.indeterminate = n > 0 && n < rows.length; }
  Acts['pilih-semua'] = function (t) { U.$$('#lp-tw .rw .cb').forEach(function (c) { c.checked = t.checked; if (t.checked) VL.sel[c.dataset.id] = 1; else delete VL.sel[c.dataset.id]; c.closest('tr').classList.toggle('sel', t.checked); }); bulkInfo(); };
  Acts['pilih-batal'] = function () { VL.sel = {}; updateList(); };
  Acts.segarkan = function (t) { t.classList.add('pulse'); St.refresh().then(function () { UI.toast('Data diperbarui.'); }, function (e) { UI.toast(e.message, 'err'); }).then(function () { t.classList.remove('pulse'); }); };

  // ---- ekspor ----
  function kolomEkspor(l) {
    var c = l._c;
    return [l.ID_Laporan, l.Judul, nm(l), c.NIP || '', c.Instansi || '', c.Angkatan || '', c.Kelompok || '', c.Coach || '', U.tgl(l.Tanggal_Unggah, true), l.Status_Verifikasi, l.Catatan_Admin || '', l.Tanggal_Verifikasi ? U.tgl(l.Tanggal_Verifikasi, true) : '', l.Verifikator || '', l.Link_File || ''];
  }
  var HEAD_EKS = ['ID Laporan', 'Judul Laporan', 'Nama Coachee', 'NIP', 'Instansi', 'Angkatan', 'Kelompok', 'Coach', 'Tanggal Unggah', 'Status', 'Catatan Verifikator', 'Tanggal Verifikasi', 'Verifikator', 'Link Berkas'];
  Acts['xlsx-lap'] = function () {
    var list = filtered(); if (!list.length) return UI.toast('Tidak ada data untuk diunduh.', 'warn');
    var rows = list.map(function (l, i) { return [String(i + 1)].concat(kolomEkspor(l)); });
    U.unduh(U.xlsx('Laporan', ['No'].concat(HEAD_EKS), rows, [6, 12, 46, 26, 22, 30, 10, 10, 22, 22, 20, 40, 22, 22, 50]), 'Rekap_Laporan_SIMPATI_' + U.tglIn(new Date()) + '.xlsx');
    UI.toast(U.num(list.length) + ' laporan diunduh ke Excel.');
  };
  Acts['pdf-lap'] = function () {
    var list = filtered(); if (!list.length) return UI.toast('Tidak ada data untuk dicetak.', 'warn');
    var f = [VL.tab !== 'all' ? 'Status: ' + STMAP[VL.tab] : '', VL.ang ? 'Angkatan ' + VL.ang : '', VL.q ? 'Kata kunci: "' + VL.q + '"' : ''].filter(Boolean).join(' · ');
    var h = St.hitung(list);
    U.cetak('Rekap Laporan Aktualisasi', (St.cfg.NAMA_INSTANSI || '') + ' · ' + U.tgl(new Date().toISOString()) + (f ? ' · ' + f : ''),
      ['No', 'Judul Laporan', 'Coachee', 'Instansi', 'Angkatan', 'Tgl Unggah', 'Status'], list.map(function (l, i) { return [i + 1, l.Judul, nm(l), l._c.Instansi || '', l._c.Angkatan || '', U.tgl(l.Tanggal_Unggah), l.Status_Verifikasi]; }),
      [['Total', U.num(h.total)], ['Terverifikasi', U.num(h.ok)], ['Menunggu', U.num(h.wait)], ['Perlu revisi', U.num(h.rev)]]);
  };

  // =============== DRAWER LAPORAN ===============
  var DR = { id: null, rw: {} };
  var AKSI = { LAPORAN_UNGGAH: ['Laporan diunggah', 'up', 'upload'], LAPORAN_GANTI: ['Berkas diganti', 'up', 'refresh'], VERIFIKASI_SETUJU: ['Laporan diverifikasi', '', 'check'], VERIFIKASI_REVISI: ['Diminta revisi', 'rev', 'pencil'], MIGRASI_LAPORAN: ['Diimpor dari data lama', 'up', 'history'] };
  function timeline(l) {
    var rw = DR.rw[l.ID_Laporan];
    if (rw === undefined) return '<div class="skel" style="height:56px"></div>';
    var items = rw.filter(function (x) { return AKSI[x.aksi]; });
    if (!items.length) items = [{ aksi: 'LAPORAN_UNGGAH', waktu: l.Tanggal_Unggah, aktor: nm(l), detail: '' }].concat(l.Tanggal_Verifikasi ? [{ aksi: l.Status_Verifikasi === 'Terverifikasi' ? 'VERIFIKASI_SETUJU' : 'VERIFIKASI_REVISI', waktu: l.Tanggal_Verifikasi, aktor: l.Verifikator, detail: l.Catatan_Admin }] : []);
    return '<div class="tl">' + items.slice().reverse().map(function (x) {
      var a = AKSI[x.aksi];
      return '<div class="it"><span class="pt ' + a[1] + '">' + ic(a[2], 'xs') + '</span><div><b>' + a[0] + '</b><small>' + esc(x.aktor || '') + ' · ' + U.tgl(x.waktu, true) + '</small>' + (x.aksi === 'VERIFIKASI_REVISI' && x.detail ? '<small style="color:#B45309;margin-top:4px">“' + esc(x.detail) + '”</small>' : '') + '</div></div>';
    }).join('') + '</div>';
  }
  function drawerHtml(l) {
    var adm = isAdmin(), c = l._c, w = l.Status_Verifikasi === 'Menunggu Verifikasi', ok = l.Status_Verifikasi === 'Terverifikasi';
    var berkas = l.Nama_File
      ? '<div class="file"><span class="docico">' + ic('doc') + '</span><div class="grow" style="min-width:0"><div class="t">' + esc(l.Nama_File) + '</div><div class="s">' + U.ukuran(l.Ukuran_KB) + '</div></div>' +
        (/\.pdf$/i.test(l.Nama_File) ? '<button class="btn soft sm" data-act="berkas" data-mode="lihat" data-id="' + esc(l.ID_Laporan) + '">' + ic('eye', 'xs') + 'Lihat</button>' : '') + '<button class="btn line sm" data-act="berkas" data-mode="unduh" data-id="' + esc(l.ID_Laporan) + '">' + ic('download', 'xs') + 'Unduh</button></div>'
      : '<div class="file"><span class="docico">' + ic('folder') + '</span><div class="grow"><div class="t">Tautan Google Drive</div><div class="s">Berkas tersimpan di Drive</div></div></div>';
    var footer = '';
    if (adm) {
      footer = ok ? '<button class="btn warn block" data-act="verif" data-s="Perlu Revisi" data-id="' + esc(l.ID_Laporan) + '">' + ic('pencil', 'sm') + 'Minta Revisi</button>' :
        '<button class="btn pri block" data-act="verif" data-s="Terverifikasi" data-id="' + esc(l.ID_Laporan) + '">' + ic('checkc', 'sm') + 'Setujui Laporan</button><button class="btn warn block" data-act="verif" data-s="Perlu Revisi" data-id="' + esc(l.ID_Laporan) + '">' + ic('pencil', 'sm') + 'Minta Revisi</button>';
      footer += '<button class="btn ghost block" data-act="tutup-drawer">Batal &amp; Kembali</button>';
    } else {
      footer = (!ok ? '<a class="btn pri block" href="#/unggah/' + esc(l.ID_Laporan) + '">' + ic('upload', 'sm') + (l.Status_Verifikasi === 'Perlu Revisi' ? 'Unggah Perbaikan Berkas' : 'Ganti Berkas') + '</a><button class="btn danger block" data-act="hapus-lap" data-id="' + esc(l.ID_Laporan) + '">' + ic('trash', 'sm') + 'Hapus Laporan</button>' : '') + '<button class="btn ghost block" data-act="tutup-drawer">Tutup</button>';
    }
    return '<div class="drawer-h"><h3>' + (adm ? 'Verifikasi Laporan Aktualisasi' : 'Detail Laporan') + '</h3><button class="iconbtn" data-act="tutup-drawer" aria-label="Tutup">' + ic('x') + '</button></div>' +
      '<div class="drawer-b"><div class="row" style="flex-wrap:nowrap;gap:14px">' + U.av(nm(l), 'lg') + '<div style="min-width:0"><div style="font-size:16px;font-weight:800">' + esc(nm(l)) + '</div><div style="color:var(--muted);font-size:12px">' + esc([c.NIP ? 'NIP ' + c.NIP : '', c.Jabatan].filter(Boolean).join(' · ')) + '</div><div style="color:var(--muted);font-size:12px">' + esc(c.Instansi || '') + '</div></div></div>' +
      '<div><div class="lbl" style="margin-bottom:6px">Judul Laporan</div><div style="font-size:15px;font-weight:800;line-height:1.4">' + esc(l.Judul) + '</div><div style="margin-top:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">' + U.badge(l.Status_Verifikasi) + '<span class="chip">#' + esc(l.ID_Laporan) + '</span></div></div>' +
      '<div class="meta"><div><small>Angkatan</small><b>' + esc(c.Angkatan ? 'Angkatan ' + c.Angkatan : '—') + '</b></div><div><small>Kelompok</small><b>' + esc(c.Kelompok || '—') + '</b></div><div><small>Coach Pendamping</small><b>' + esc(c.Coach || '—') + '</b></div><div><small>Mentor Instansi</small><b>' + esc(c.Mentor || '—') + '</b></div><div><small>Tanggal Unggah</small><b>' + U.tgl(l.Tanggal_Unggah, true) + '</b></div><div><small>Revisi Ke</small><b>' + (Number(l.Revisi_Ke) || 0) + '</b></div></div>' +
      '<div><div class="lbl" style="margin-bottom:8px">Berkas Terlampir</div>' + berkas + (l.Link_File ? '<a class="btn ghost sm" style="margin-top:6px" target="_blank" rel="noopener noreferrer" href="' + esc(l.Link_File) + '">' + ic('ext', 'xs') + 'Buka di Google Drive</a>' : '') + '</div>' +
      (!adm && l.Catatan_Admin && !ok ? '<div class="note amber"><b>Catatan Verifikasi</b><br>' + esc(l.Catatan_Admin) + '</div>' : '') +
      (ok && l.Verifikator ? '<div class="note green">Diverifikasi oleh <b>' + esc(l.Verifikator) + '</b> pada ' + U.tgl(l.Tanggal_Verifikasi, true) + '.</div>' : '') +
      (adm ? '<div class="field"><label for="dr-cat">Catatan Verifikasi / Arahan Revisi</label><textarea class="inp" id="dr-cat" placeholder="Tulis catatan untuk coachee (wajib diisi bila meminta revisi)…" maxlength="1000">' + esc(l.Catatan_Admin || '') + '</textarea></div>' : '') +
      '<div><div class="lbl" style="margin-bottom:10px">Riwayat Aktivitas</div><div id="dr-tl">' + timeline(l) + '</div></div>' +
      '</div><div class="drawer-f">' + footer + '</div>';
  }
  function bukaLaporan(id) {
    var l = St.lmap[id]; if (!l) return UI.toast('Laporan tidak ditemukan.', 'err');
    DR.id = id; UI.drawer(drawerHtml(l));
    API.call('riwayat', { id: id }).then(function (r) { DR.rw[id] = r.riwayat; if (DR.id === id) { var t = U.$('#dr-tl'); if (t && St.lmap[id]) t.innerHTML = timeline(St.lmap[id]); } }).catch(function () { DR.rw[id] = []; var t = U.$('#dr-tl'); if (t && St.lmap[id]) t.innerHTML = timeline(St.lmap[id]); });
  }
  Acts['buka-lap'] = function (t, e) { if (e && e.target.closest('.cb')) return; bukaLaporan(t.dataset.id); };
  Acts['tutup-drawer'] = function () { UI.tutupDrawer(); };
  UI.onDrawerClose = function () { DR.id = null; };

  // ---- verifikasi (optimistik) ----
  Acts.verif = function (t) {
    var id = t.dataset.id, status = t.dataset.s, l = St.lmap[id], cat = (U.$('#dr-cat') || {}).value || '';
    if (!l) return;
    cat = cat.trim();
    if (status === 'Perlu Revisi' && cat.length < 5) { var ta = U.$('#dr-cat'); ta.classList.add('err'); ta.focus(); return UI.toast('Isi catatan revisi (minimal 5 karakter) agar coachee tahu apa yang perlu diperbaiki.', 'warn'); }
    var prev = { Status_Verifikasi: l.Status_Verifikasi, Catatan_Admin: l.Catatan_Admin, Tanggal_Verifikasi: l.Tanggal_Verifikasi, Verifikator: l.Verifikator };
    St.tulis();
    Object.assign(l, { Status_Verifikasi: status, Catatan_Admin: status === 'Terverifikasi' ? '' : cat, Tanggal_Verifikasi: new Date().toISOString(), Verifikator: St.user.nama });
    delete DR.rw[id]; St.save(); St.emit('data'); UI.tutupDrawer();
    UI.toast(status === 'Terverifikasi' ? 'Laporan disetujui. Notifikasi email dikirim ke coachee.' : 'Permintaan revisi dikirim ke coachee.');
    API.call('laporan.verifikasi', { id: id, status: status, catatan: cat }).then(function (r) { St.tulis(); St.setLaporan(Object.assign({}, U.unpack(r.laporan)[0])); })
      .catch(function (e) { Object.assign(St.lmap[id] || {}, prev); St.index(); St.emit('data'); UI.toast('Gagal menyimpan: ' + e.message, 'err'); });
  };
  Acts.massal = function () {
    var ids = Object.keys(VL.sel).filter(function (id) { return St.lmap[id] && St.lmap[id].Status_Verifikasi === 'Menunggu Verifikasi'; });
    if (!ids.length) return;
    UI.confirm('Setujui ' + ids.length + ' laporan?', 'Semua laporan terpilih yang berstatus <b>Menunggu Verifikasi</b> akan ditandai <b>Terverifikasi</b> dan coachee diberi tahu lewat email.', 'Ya, setujui semua').then(function (ok) {
      if (!ok) return;
      var prev = {}; ids.forEach(function (id) { var l = St.lmap[id]; prev[id] = { Status_Verifikasi: l.Status_Verifikasi, Catatan_Admin: l.Catatan_Admin, Tanggal_Verifikasi: l.Tanggal_Verifikasi, Verifikator: l.Verifikator }; Object.assign(l, { Status_Verifikasi: 'Terverifikasi', Catatan_Admin: '', Tanggal_Verifikasi: new Date().toISOString(), Verifikator: St.user.nama }); });
      St.tulis(); VL.sel = {}; St.save(); St.emit('data'); UI.toast(ids.length + ' laporan disetujui.');
      var chunks = []; for (var i = 0; i < ids.length; i += 100) chunks.push(ids.slice(i, i + 100));
      chunks.reduce(function (p, ch) { return p.then(function () { return API.call('laporan.massal', { ids: ch }); }); }, Promise.resolve())
        .then(function () { St.tulis(); St.refresh(); })
        .catch(function (e) { ids.forEach(function (id) { Object.assign(St.lmap[id] || {}, prev[id]); }); St.index(); St.emit('data'); UI.toast('Gagal menyimpan: ' + e.message, 'err'); });
    });
  };
  Acts['hapus-lap'] = function (t) {
    var id = t.dataset.id, l = St.lmap[id]; if (!l) return;
    UI.confirm('Hapus laporan ini?', 'Laporan “<b>' + esc(l.Judul) + '</b>” beserta berkasnya akan dihapus. Tindakan ini tidak dapat dibatalkan.', 'Ya, hapus', true).then(function (ok) {
      if (!ok) return;
      var salinan = Object.assign({}, l); UI.tutupDrawer(); St.tulis(); St.hapusLaporan(id);
      API.call('laporan.hapus', { id: id }).then(function () { UI.toast('Laporan dihapus.'); }).catch(function (e) { St.setLaporan(salinan); UI.toast('Gagal menghapus: ' + e.message, 'err'); });
    });
  };

  // ---- unduh / lihat berkas ----
  Acts.berkas = function (t) {
    var id = t.dataset.id, mode = t.dataset.mode, l = St.lmap[id]; if (!l) return;
    if (!l.Nama_File) { if (l.Link_File) window.open(l.Link_File, '_blank', 'noopener'); return; }
    var win = mode === 'lihat' ? window.open('about:blank', '_blank') : null;
    UI.toast('Menyiapkan berkas…', 'warn', 1800);
    API.call('berkas', { id: id }, { timeout: 90000 }).then(function (r) {
      var blob = U.b64Blob(r.b64, r.mime);
      if (win) { win.location = URL.createObjectURL(blob); } else U.unduh(blob, r.nama);
    }).catch(function (e) { if (win) win.close(); UI.toast(e.message, 'err'); });
  };

  // =============== UNGGAH ===============
  var UP = { file: null, busy: false, pct: 0, ganti: null };
  var CHUNK = 3 * 512 * 1024; // 1,5 MB — kelipatan 3 byte agar base64 dapat disambung
  function formatOk() { return String(St.cfg.FORMAT_BERKAS || 'pdf,doc,docx').split(','); }
  Pages.unggah = {
    head: function () { return [UP.ganti ? 'Unggah Perbaikan' : 'Unggah Laporan', 'Kirim berkas laporan aktualisasi untuk diverifikasi']; },
    init: function (qs, rest) { UP.ganti = rest && St.lmap[rest] ? St.lmap[rest] : null; UP.file = null; UP.pct = 0; },
    render: function () {
      var adm = isAdmin(), g = UP.ganti, maks = Number(St.cfg.MAKS_MB) || 10;
      return '<div class="grid g75" style="align-items:start"><div class="card"><form id="up-form" novalidate>' +
        '<div class="card-h"><div><h2>' + (g ? 'Ganti Berkas Laporan' : 'Formulir Unggah Laporan') + '</h2><div class="sub">' + (g ? 'Status akan kembali menjadi “Menunggu Verifikasi”.' : 'Isi judul lalu pilih berkas laporan Anda.') + '</div></div></div><div style="display:flex;flex-direction:column;gap:16px">' +
        (g && g.Catatan_Admin && g.Status_Verifikasi === 'Perlu Revisi' ? '<div class="note amber"><b>Catatan verifikator:</b><br>' + esc(g.Catatan_Admin) + '</div>' : '') +
        (adm && !g ? '<div class="field"><label for="up-c">Coachee pemilik laporan <span style="color:var(--red)">*</span></label><input class="inp" id="up-c" list="up-cl" placeholder="Ketik nama coachee…" autocomplete="off"><datalist id="up-cl">' + St.coachee.filter(function (c) { return c.Status_Aktif === 'Aktif' && c.Peran === 'Coachee'; }).map(function (c) { return '<option value="' + esc(c.Nama + ' — ' + (c.Instansi || c.Email) + ' (' + c.ID_Coachee + ')') + '">'; }).join('') + '</datalist></div>' : '') +
        '<div class="field"><label for="up-j">Judul Laporan <span style="color:var(--red)">*</span></label><input class="inp" id="up-j" maxlength="200" placeholder="mis. Laporan Aktualisasi Habituasi Nilai BerAKHLAK" value="' + esc(g ? g.Judul : '') + '"></div>' +
        '<div><div class="lbl" style="margin-bottom:6px">Berkas Laporan <span style="color:var(--red)">*</span></div>' +
        '<label class="drop" id="up-drop" for="up-f"><span class="ico">' + ic('upload', 'lg') + '</span><b id="up-fn">Tarik berkas ke sini atau klik untuk memilih</b><small id="up-fs">Format ' + formatOk().join(', ').toUpperCase() + ' · maksimal ' + maks + ' MB</small></label>' +
        '<input type="file" id="up-f" class="sr" accept="' + formatOk().map(function (x) { return '.' + x; }).join(',') + '"></div>' +
        '<div id="up-pg" class="hide"><div class="row sb" style="margin-bottom:6px"><span class="lbl" id="up-pt">Mengunggah…</span><span class="lbl" id="up-pp">0%</span></div><div class="prog"><i id="up-bar"></i></div></div>' +
        '<div class="note red hide" id="up-err" role="alert"></div>' +
        '<div class="row"><button class="btn pri" type="submit" id="up-go">' + ic('send', 'sm') + (g ? 'Kirim Perbaikan' : 'Kirim Laporan') + '</button><a class="btn line" href="#/laporan">Batal</a></div></div></form></div>' +
        '<div class="grid" style="gap:20px"><div class="card"><div class="card-h"><h3>Ketentuan Berkas</h3></div><div style="display:flex;flex-direction:column;gap:12px;color:var(--muted);line-height:1.55">' +
        '<div class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:10px"><span style="color:var(--pri)">' + ic('check', 'sm') + '</span><span>Format <b style="color:var(--text)">' + formatOk().join(', ').toUpperCase() + '</b>, ukuran maksimal <b style="color:var(--text)">' + maks + ' MB</b>.</span></div>' +
        '<div class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:10px"><span style="color:var(--pri)">' + ic('check', 'sm') + '</span><span>Berkas disimpan otomatis ke folder Google Drive pribadi Anda.</span></div>' +
        '<div class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:10px"><span style="color:var(--pri)">' + ic('check', 'sm') + '</span><span>Anda mendapat email saat laporan diterima, diverifikasi, atau perlu revisi.</span></div></div></div>' +
        '<div class="note info"><b>Tips:</b> beri nama berkas yang jelas. Unggahan besar dikirim bertahap — jangan tutup halaman sampai selesai.</div></div></div>';
    }
  };
  function pilihFile(f) {
    var er = U.$('#up-err'); er.classList.add('hide');
    if (!f) return;
    var ext = (f.name.split('.').pop() || '').toLowerCase(), maks = (Number(St.cfg.MAKS_MB) || 10) * 1048576;
    if (formatOk().indexOf(ext) < 0) { er.textContent = 'Format .' + ext + ' tidak diizinkan. Gunakan ' + formatOk().join(', ').toUpperCase() + '.'; er.classList.remove('hide'); return; }
    if (f.size > maks) { er.textContent = 'Ukuran berkas ' + (f.size / 1048576).toFixed(1) + ' MB melebihi batas ' + (maks / 1048576) + ' MB.'; er.classList.remove('hide'); return; }
    UP.file = f; U.$('#up-fn').textContent = f.name; U.$('#up-fs').textContent = U.ukuran(Math.round(f.size / 1024)) + ' · klik untuk mengganti';
    var j = U.$('#up-j'); if (!j.value.trim()) j.value = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
  }
  document.addEventListener('change', function (e) { if (e.target.id === 'up-f') pilihFile(e.target.files[0]); });
  ['dragover', 'dragenter'].forEach(function (ev) { document.addEventListener(ev, function (e) { var d = e.target.closest && e.target.closest('#up-drop'); if (d) { e.preventDefault(); d.classList.add('over'); } }); });
  ['dragleave', 'drop'].forEach(function (ev) { document.addEventListener(ev, function (e) { var d = e.target.closest && e.target.closest('#up-drop'); if (d) { e.preventDefault(); d.classList.remove('over'); if (ev === 'drop' && e.dataTransfer.files[0]) pilihFile(e.dataTransfer.files[0]); } }); });
  window.addEventListener('beforeunload', function (e) { if (UP.busy) { e.preventDefault(); e.returnValue = ''; } });

  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'up-form') return;
    e.preventDefault(); if (UP.busy) return;
    var er = U.$('#up-err'), judul = U.$('#up-j').value.trim(), adm = isAdmin();
    var tampil = function (m) { er.textContent = m; er.classList.remove('hide'); };
    er.classList.add('hide');
    var idC = '';
    if (adm && !UP.ganti) {
      var m = (U.$('#up-c').value.match(/\((CCH-\d+)\)\s*$/) || [])[1]; if (!m) return tampil('Pilih coachee dari daftar yang muncul.'); idC = m;
    }
    if (judul.length < 5) return tampil('Judul laporan minimal 5 karakter.');
    if (!UP.file) return tampil('Pilih berkas laporan terlebih dahulu.');
    kirim(UP.file, judul, idC);
  });
  function kirim(file, judul, idC) {
    UP.busy = true; var btn = U.$('#up-go'); btn.disabled = true; U.$('#up-pg').classList.remove('hide');
    var total = Math.max(1, Math.ceil(file.size / CHUNK)), uid = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10), res = null;
    var setPct = function (p, t) { U.$('#up-bar').style.width = p + '%'; U.$('#up-pp').textContent = Math.round(p) + '%'; if (t) U.$('#up-pt').textContent = t; };
    setPct(2, 'Menyiapkan berkas…');
    (function loop(i) {
      if (i >= total) return Promise.resolve();
      return U.fileB64(file.slice(i * CHUNK, Math.min(file.size, (i + 1) * CHUNK))).then(function (b64) {
        var body = { uid: uid, idx: i, total: total, size: file.size, namaFile: file.name, judul: judul, b64: b64 };
        if (UP.ganti) body.idLaporan = UP.ganti.ID_Laporan; if (idC) body.idCoachee = idC;
        return API.call('laporan.unggah', body, { timeout: 120000, retry: 2 });
      }).then(function (r) { res = r; setPct(Math.min(97, ((i + 1) / total) * 100), i + 1 < total ? 'Mengunggah bagian ' + (i + 2) + ' dari ' + total + '…' : 'Menyimpan…'); return loop(i + 1); });
    })(0).then(function () {
      setPct(100, 'Selesai'); St.tulis();
      var row = U.unpack(res.laporan)[0]; var old = St.lmap[row.ID_Laporan]; if (old) Object.assign(old, row); else St.laporan.push(row);
      St.index(); St.save(); St.emit('data');
      UI.toast(UP.ganti ? 'Perbaikan terkirim. Laporan kembali menunggu verifikasi.' : 'Laporan berhasil diunggah.');
      UP.file = null; UP.ganti = null; UP.busy = false; location.hash = '#/laporan'; setTimeout(function () { St.refresh(); }, 500);
    }).catch(function (e) {
      UP.busy = false; btn.disabled = false; U.$('#up-pg').classList.add('hide');
      var er = U.$('#up-err'); if (er) { er.textContent = e.message; er.classList.remove('hide'); }
      UI.toast('Unggahan gagal: ' + e.message, 'err');
    });
  }
})();
