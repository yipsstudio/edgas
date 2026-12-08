/* =========================================================
   EdGas — admin.js : Panel Admin & Super Admin
   CRUD generik (allowlist di server) + layar khusus:
   Showcase, Produk & Kode, Order, Batch, Absensi, Pengguna,
   Pengaturan (rahasia tersamar), Log.
   ========================================================= */
'use strict';

/* ---------- Definisi modul ---------- */
var IKON_SARAN = 'upload_file, menu_book, support_agent, redeem, install_mobile, forum, school, rocket_launch, auto_awesome, description, play_circle, link';
var MODUL = {
  landing: { tabel: 'landing_sections', judul: 'Landing Page', urut: true, toggle: 'aktif', desk: 'Atur urutan, judul, dan tampil/tidaknya setiap bagian landing page. Tulis *kata* untuk highlight biru.',
    kolom: [['tipe', 'Bagian', 'select', ['hero', 'katalog', 'showcase', 'komunitas', 'testimoni', 'faq', 'cta']], ['judul', 'Judul', 'text', null, 'Contoh: Kuasai Google *Apps Script* dari Nol'], ['subjudul', 'Subjudul', 'textarea'], ['aktif', 'Tampil', 'bool']],
    baris: function (r) { return '<b>' + esc(r.judul || '(tanpa judul)') + '</b><div class="mut sangat-kecil">' + esc((r.subjudul || '').slice(0, 90)) + '</div>'; }, label: function (r) { return '<span class="badge">' + esc(r.tipe) + '</span>'; } },
  pengumuman: { tabel: 'announcements', judul: 'Pengumuman', toggle: 'aktif', desk: 'Banner pengumuman untuk Guest, Member, atau semua pengunjung.',
    kolom: [['judul', 'Judul', 'text'], ['isi', 'Isi singkat', 'textarea'], ['link', 'Link (opsional)', 'text', null, 'Contoh: #/katalog atau https://…'], ['tampil_untuk', 'Tampil untuk', 'select', ['semua', 'guest', 'member']], ['mulai', 'Mulai tampil', 'datetime'], ['selesai', 'Selesai tampil', 'datetime'], ['bisa_ditutup', 'Bisa ditutup pengguna', 'bool'], ['aktif', 'Aktif', 'bool']],
    baris: function (r) { return '<b>' + esc(r.judul) + '</b><div class="mut sangat-kecil">' + (r.mulai || r.selesai ? tgl(r.mulai) + ' – ' + tgl(r.selesai) : 'Tanpa batas waktu') + '</div>'; }, label: function (r) { return '<span class="badge b-' + (r.tampil_untuk === 'guest' ? 'beli' : r.tampil_untuk === 'member' ? 'ekspres' : 'aktif') + '">' + esc(r.tampil_untuk || 'semua') + '</span>'; } },
  faq: { tabel: 'faq', judul: 'FAQ & Helpdesk', urut: true, toggle: 'aktif', desk: 'Pertanyaan umum yang tampil di landing page dan halaman Panduan.',
    kolom: [['pertanyaan', 'Pertanyaan', 'text'], ['jawaban', 'Jawaban', 'textarea'], ['kategori', 'Kategori', 'select', ['panduan', 'helpdesk']], ['aktif', 'Aktif', 'bool']],
    baris: function (r) { return '<b>' + esc(r.pertanyaan) + '</b><div class="mut sangat-kecil dua-baris">' + esc(r.jawaban) + '</div>'; }, label: function (r) { return '<span class="badge">' + esc(r.kategori || 'panduan') + '</span>'; } },
  panduan: { tabel: 'guides', judul: 'Panduan Manual', urut: true, toggle: 'aktif', desk: 'Langkah-langkah penggunaan portal untuk member.',
    kolom: [['judul', 'Judul', 'text'], ['isi', 'Isi panduan', 'textarea'], ['aktif', 'Aktif', 'bool']],
    baris: function (r) { return '<b>' + esc(r.judul) + '</b><div class="mut sangat-kecil dua-baris">' + esc(r.isi) + '</div>'; } },
  akses: { tabel: 'quick_links', judul: 'Akses Cepat', urut: true, toggle: 'aktif', desk: 'Menu ikon di Beranda member. Ikon memakai nama Material Symbols (misalnya: ' + IKON_SARAN + '). URL "#install" membuka pemasangan aplikasi.',
    kolom: [['label', 'Label', 'text'], ['ikon', 'Ikon', 'text', null, 'Nama ikon Material Symbols, contoh: menu_book'], ['url', 'URL', 'text', null, '#/redeem, #/panduan?cs=1, #install, atau https://…'], ['aktif', 'Aktif', 'bool']],
    baris: function (r) { return '<div class="baris">' + '<span class="ikon-ubin sm">' + ik(r.ikon || 'link') + '</span><div><b>' + esc(r.label) + '</b><div class="mut sangat-kecil mono">' + esc(r.url) + '</div></div></div>'; } },
  materi: { tabel: 'lessons', judul: 'Materi Kelas', urut: true, filterRef: 'product_id', desk: 'Video YouTube unlisted per kelas. Tempel link YouTube atau ID videonya. Centang Pratinjau agar bisa ditonton gratis.',
    kolom: [['product_id', 'Kelas', 'ref', 'products:kelas'], ['bab', 'Bab / Modul', 'text', null, 'Contoh: Google Sheets'], ['judul', 'Judul materi', 'text'], ['youtube_id', 'Link / ID YouTube', 'text', null, 'https://youtu.be/xxxx atau ID 11 karakter'], ['durasi_detik', 'Durasi (menit:detik)', 'durasi'], ['pratinjau', 'Pratinjau gratis', 'bool']],
    baris: function (r, ref) { return '<b>' + esc(r.judul) + '</b><div class="mut sangat-kecil">' + esc(namaRef(ref.products, r.product_id)) + (r.bab ? ' · ' + esc(r.bab) : '') + ' · ' + durasi(r.durasi_detik) + '</div>'; }, label: function (r) { return CC_bool(r.pratinjau) ? '<span class="badge b-gratis">Pratinjau</span>' : ''; } },
  skill: { tabel: 'skill_files', judul: 'Skill AI', urut: true, toggle: 'aktif', desk: 'File ZIP skill AI. Tempel link Google Drive (Bagikan → Siapa saja yang memiliki link). Unduhan langsung dimulai untuk member yang login.',
    kolom: [['judul', 'Judul', 'text'], ['deskripsi', 'Deskripsi', 'textarea'], ['url_zip', 'Link file ZIP (Drive)', 'text'], ['versi', 'Versi', 'text'], ['aktif', 'Aktif', 'bool']],
    baris: function (r) { return '<b>' + esc(r.judul) + '</b><div class="mut sangat-kecil">Versi ' + esc(r.versi || '-') + '</div>'; } },
  testimoni: { tabel: 'testimonials', judul: 'Testimoni', urut: true, toggle: 'aktif', desk: 'Testimoni yang tampil di landing page & Beranda member.',
    kolom: [['nama', 'Nama', 'text'], ['peran', 'Keterangan', 'text', null, 'Contoh: Alumni Batch 5'], ['isi', 'Testimoni', 'textarea'], ['rating', 'Rating (1–5)', 'number'], ['foto_url', 'URL foto (opsional)', 'text'], ['aktif', 'Aktif', 'bool']],
    baris: function (r) { return '<div class="baris">' + avatar({ nama: r.nama, foto_url: r.foto_url }, 'sm') + '<div><b>' + esc(r.nama) + '</b> <span class="mut sangat-kecil">' + esc(r.peran || '') + '</span><div class="mut sangat-kecil dua-baris">' + esc(r.isi) + '</div></div></div>'; } }
};
var KOLOM_PRODUK = [['type', 'Tipe', 'select', ['kelas', 'bootcamp', 'dokumen', 'bundle']], ['level', 'Level', 'select', ['pemula', 'ekspres']], ['judul', 'Judul', 'text'], ['harga', 'Harga (Rp)', 'number', null, 'Isi 0 untuk produk gratis'], ['kode_produk', 'Kode produk / token', 'text', null, 'Token yang ditempel di pesan Lynk, contoh BOOT-H5KVRF'],
  ['lynk_product_id', 'ID / nama produk di Lynk', 'text', null, 'Dipakai webhook untuk mencocokkan order'], ['link_beli', 'Link beli (Lynk)', 'text'], ['deskripsi', 'Deskripsi', 'textarea'], ['ikon', 'Ikon thumbnail', 'text', null, 'Dua ikon Material dipisah koma, contoh: code,table_chart'], ['thumbnail_url', 'URL gambar thumbnail (opsional)', 'text'],
  ['file_url', 'Link dokumen (khusus tipe dokumen)', 'text'], ['label_akses', 'Akses', 'select', ['beli', 'gratis']], ['featured', 'Tampil di Beranda', 'bool'], ['status', 'Status', 'select', ['aktif', 'nonaktif']]];
var KOLOM_PRODUK_ADMIN = ['judul', 'deskripsi', 'thumbnail_url', 'ikon', 'featured', 'level', 'status'];
var KOLOM_BATCH = [['product_id', 'Program bootcamp', 'ref', 'products:bootcamp'], ['nama', 'Nama batch', 'text', null, 'Contoh: Bootcamp Batch Jan 2027'], ['kode_batch', 'Kode batch', 'text', null, 'Dipakai peserta untuk bergabung'], ['kuota', 'Kuota peserta aktif', 'number'], ['status', 'Status', 'select', ['dibuka', 'penuh', 'selesai']], ['link_ruang', 'Link ruang belajar (Zoom/Meet)', 'text'], ['mulai', 'Tanggal mulai', 'date']];
var KOLOM_SESI = [['pertemuan', 'Pertemuan ke-', 'number'], ['topik', 'Topik', 'text'], ['jadwal', 'Jadwal (WIB)', 'datetime'], ['durasi_menit', 'Durasi (menit)', 'number'], ['link_rekaman', 'Link rekaman', 'text']];
function CC_bool(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
function namaRef(list, id) { var x = (list || []).filter(function (r) { return r.id === id; })[0]; return x ? (x.judul || x.nama) : '-'; }
function ytId(v) { v = String(v || '').trim(); var m = v.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : v; }
function keDetik(v) { v = String(v || '').trim(); if (/^\d+:\d{1,2}$/.test(v)) { var p = v.split(':'); return (+p[0]) * 60 + (+p[1]); } return Number(v) || 0; }

/* ---------- Pembuat formulir ---------- */
function inputField(k, r, ref) {
  var nama = k[0], label = k[1], jenis = k[2], opsi = k[3], bantu = k[4], v = r[nama] === undefined || r[nama] === null ? '' : r[nama], h = '';
  if (jenis === 'bool') return '<label class="cek field" style="flex-direction:row"><input type="checkbox" name="' + nama + '"' + (r.id ? (CC_bool(v) ? ' checked' : '') : (['aktif', 'bisa_ditutup', 'featured'].indexOf(nama) > -1 ? ' checked' : '')) + '>' + esc(label) + '</label>';
  if (jenis === 'select') h = '<select class="select" name="' + nama + '">' + opsi.map(function (o) { return '<option ' + (String(v) === o ? 'selected' : '') + '>' + o + '</option>'; }).join('') + '</select>';
  else if (jenis === 'ref') { var bg = opsi.split(':'), list = (ref[bg[0]] || []).filter(function (x) { return !bg[1] || x.type === bg[1]; }); h = '<select class="select" name="' + nama + '"><option value="">— pilih —</option>' + list.map(function (o) { return '<option value="' + esc(o.id) + '" ' + (v === o.id ? 'selected' : '') + '>' + esc(o.judul || o.nama) + '</option>'; }).join('') + '</select>'; }
  else if (jenis === 'textarea') h = '<textarea class="textarea" name="' + nama + '">' + esc(v) + '</textarea>';
  else if (jenis === 'datetime') h = '<input class="input" type="datetime-local" name="' + nama + '" value="' + esc(String(v).replace(' ', 'T').slice(0, 16)) + '">';
  else if (jenis === 'date') h = '<input class="input" type="date" name="' + nama + '" value="' + esc(String(v).slice(0, 10)) + '">';
  else if (jenis === 'durasi') h = '<input class="input" name="' + nama + '" value="' + (v ? durasi(v) : '') + '" placeholder="12:30">';
  else h = '<input class="input" ' + (jenis === 'number' ? 'type="number" inputmode="numeric"' : '') + ' name="' + nama + '" value="' + esc(v) + '">';
  return '<div class="field"><label>' + esc(label) + '</label>' + h + (bantu ? '<span class="bantu">' + esc(bantu) + '</span>' : '') + '</div>';
}
function bacaForm(form, kolom) {
  var d = dataForm(form);
  kolom.forEach(function (k) {
    if (!(k[0] in d)) return;
    if (k[2] === 'datetime' && d[k[0]]) d[k[0]] = d[k[0]].replace('T', ' ') + (d[k[0]].length === 16 ? ':00' : '');
    if (k[2] === 'durasi') d[k[0]] = keDetik(d[k[0]]);
    if (k[0] === 'youtube_id') d[k[0]] = ytId(d[k[0]]);
  });
  return d;
}
function formModal(o) {
  // o: {judul, kolom, row, ref, simpan(d) → Promise}
  var m = Modal.buka({ judul: o.judul, kanan: true, isi: '<form class="kol" novalidate id="fAdmin">' + o.kolom.map(function (k) { return inputField(k, o.row || {}, o.ref || {}); }).join('') + (o.ekstra || '') + '</form>', kaki: '<button class="btn outline" data-tutup>Batal</button><button class="btn" id="btnSimpanAdmin">' + ik('save') + 'Simpan</button>', saatBuka: o.saatBuka });
  var kirim = function () {
    var f = $('#fAdmin', m.el), d = bacaForm(f, o.kolom), b = $('#btnSimpanAdmin', m.el);
    tombolMuat(b, true);
    o.simpan(d, m).then(function () { m.tutup(); }).catch(function (er) { tombolMuat(b, false); tampilGalat(f, er); });
  };
  $('#btnSimpanAdmin', m.el).onclick = kirim;
  $('#fAdmin', m.el).addEventListener('submit', function (e) { e.preventDefault(); kirim(); });
  return m;
}
function simpanBaris(tabel, row) { return T('admin.simpan', { tabel: tabel, row: row }); }
function hapusBaris(tabel, id, nama) {
  return Modal.konfirmasi('Hapus <b>' + esc(nama || 'data ini') + '</b>? Tindakan ini tidak dapat dibatalkan.', { ya: 'Hapus', bahaya: true }).then(function (y) {
    if (!y) return false; return T('admin.hapus', { tabel: tabel, id: id }).then(function () { Toast('Data dihapus'); Router.muatUlang(); return true; });
  });
}
function statKartu(list) { return '<div class="grid g4" style="margin-bottom:20px">' + list.map(function (s) { return '<div class="kartu rapat stat"><span class="ikon-ubin ' + (s[3] || '') + '">' + ik(s[0]) + '</span><div><span class="mut kecil">' + esc(s[1]) + '</span><b>' + esc(s[2]) + '</b></div></div>'; }).join('') + '</div>'; }
function saklar(nama, nilai, data) { return '<label class="saklar" title="' + esc(nama) + '"><input type="checkbox" ' + (CC_bool(nilai) ? 'checked' : '') + ' ' + data + '><span></span></label>'; }

/* ---------- Halaman admin (satu rute, banyak modul) ---------- */
hal('admin', {
  akses: 'admin', judul: 'Panel Admin', kerangka: 'tabel',
  muat: function (q, params) {
    var m = (params || [])[0];
    if (MODUL[m]) return [['admin.list', { tabel: MODUL[m].tabel }]];
    return { showcase: [['admin.list', { tabel: 'showcase' }]], produk: [['admin.list', { tabel: 'products' }]], order: [['order.list', {}]], batch: [['batch.ringkas', {}]], absensi: [['batch.ringkas', {}]], pengguna: [['admin.list', { tabel: 'users' }]], pengaturan: [['admin.list', { tabel: 'site_settings' }], ['rahasia.status', {}]], log: [['log.list', { filter: '' }]] }[m] || [['admin.ringkas', {}]];
  },
  render: function (ctx) {
    var m = ctx.params[0] || '';
    var superSaja = ['order', 'batch', 'absensi', 'pengguna', 'pengaturan', 'log'];
    if (superSaja.indexOf(m) > -1 && !Sesi.sup()) { ctx.el.innerHTML = kosong('lock', 'Khusus Super Admin', 'Menu ini hanya dapat dibuka oleh Super Admin.'); return; }
    if (MODUL[m]) return adminGenerik(ctx, m);
    var f = { showcase: adminShowcase, produk: adminProduk, order: adminOrder, batch: adminBatch, absensi: adminAbsensi, pengguna: adminPengguna, pengaturan: adminPengaturan, log: adminLog }[m];
    if (f) return f(ctx);
    return adminRingkas(ctx);
  }
});

function adminRingkas(ctx) {
  ctx.judul('Panel Admin');
  return Q('admin.ringkas').then(function (r) {
    if (ctx.basi()) return;
    var kartu = [['collections_bookmark', 'Karya menunggu', r.showcase_menunggu, 'kuning'], ['inventory_2', 'Produk aktif', r.produk_aktif], ['group', 'Member', r.member, 'lav']];
    if (Sesi.sup()) kartu.push(['shopping_cart', 'Order paid', r.order_paid, 'hijau']);
    ctx.el.innerHTML = statKartu(kartu) + (Sesi.sup() && r.webhook_gagal ? '<div class="info-kuning" style="margin-bottom:20px">' + ik('warning') + '<div class="grow">' + r.webhook_gagal + ' webhook gagal tercatat. <a href="#/admin/log?f=webhook_gagal" class="tebal">Cek log</a></div></div>' : '') +
      MENU.slice(3).filter(function (g) { return g.peran === 'admin' || Sesi.sup(); }).map(function (g) { return '<h3 class="h-sm" style="margin:8px 0 12px">' + g.g + '</h3><div class="akses-cepat" style="margin-bottom:20px">' + g.item.filter(function (i) { return !(i[3] === 'hanyaAdmin' && Sesi.sup()); }).map(function (i) { return '<a href="#/' + i[0] + '" data-pf="' + i[0] + '"><span class="ikon-ubin sm">' + ik(i[1]) + '</span>' + i[2] + '</a>'; }).join('') + '</div>'; }).join('');
  });
}

/* ---------- CRUD generik ---------- */
function adminGenerik(ctx, kunci) {
  var M = MODUL[kunci]; ctx.judul(M.judul);
  return Q('admin.list', { tabel: M.tabel }).then(function (d) {
    if (ctx.basi()) return;
    var st = HST['adm_' + kunci] = HST['adm_' + kunci] || {}, ref = d.ref || {};
    var rows = d.rows;
    var tampil = function () {
      var c = (st.c || '').toLowerCase();
      return rows.filter(function (r) { if (M.filterRef && st.ref && r[M.filterRef] !== st.ref) return false; return !c || JSON.stringify(r).toLowerCase().indexOf(c) > -1; });
    };
    var gambarBaris = function () {
      var h = tampil(); if (!h.length) return '<tr><td colspan="5">' + kosong('inbox', 'Belum ada data', 'Tekan Tambah untuk membuat data pertama.') + '</td></tr>';
      return h.map(function (r) {
        return '<tr data-id="' + esc(r.id) + '"' + (M.urut && !st.c ? ' draggable="true"' : '') + '>' + (M.urut ? '<td style="width:36px" class="seret-sel">' + (st.c ? '' : '<span class="seret" title="Seret untuk mengurutkan">' + ik('drag_indicator') + '</span>') + '</td>' : '') +
          '<td data-l="">' + M.baris(r, ref) + '</td><td data-l="Label">' + (M.label ? M.label(r) : '') + '</td>' +
          '<td data-l="' + (M.toggle ? 'Tampil' : '') + '">' + (M.toggle ? saklar(M.toggle, r[M.toggle], 'data-toggle="' + esc(r.id) + '"') : '') + '</td>' +
          '<td class="aksi-sel"><button class="btn ghost sm" data-aksi="ubah" data-id="' + esc(r.id) + '">' + ik('edit') + 'Ubah</button><button class="btn ghost sm ikon" data-aksi="hapus" data-id="' + esc(r.id) + '" aria-label="Hapus">' + ik('delete') + '</button></td></tr>';
      }).join('');
    };
    var filterRef = M.filterRef ? '<select class="select" id="fRef" style="max-width:260px;min-height:40px"><option value="">Semua kelas</option>' + (ref.products || []).filter(function (p) { return p.type === 'kelas'; }).map(function (p) { return '<option value="' + esc(p.id) + '" ' + (st.ref === p.id ? 'selected' : '') + '>' + esc(p.judul) + '</option>'; }).join('') + '</select>' : '';
    ctx.el.innerHTML = '<p class="mut" style="margin-bottom:16px;max-width:760px">' + esc(M.desk) + '</p><div class="tabel-wadah"><div class="tabel-kepala"><div class="baris bungkus grow"><div class="input-ikon" style="max-width:300px;flex:1">' + ik('search') + '<input class="input" type="search" id="cariAdm" placeholder="Cari…" value="' + esc(st.c || '') + '" style="min-height:40px"></div>' + filterRef + '</div><button class="btn sm" data-aksi="tambah">' + ik('add') + 'Tambah</button></div>' +
      '<div class="tabel-gulir"><table class="tabel kartu-hp"><tbody id="tbAdm">' + gambarBaris() + '</tbody></table></div></div>';
    var buka = function (row) {
      var r = row || {}; if (!row && M.filterRef && st.ref) r[M.filterRef] = st.ref;
      formModal({ judul: (row ? 'Ubah ' : 'Tambah ') + M.judul, kolom: M.kolom, row: r, ref: ref, simpan: function (data) {
        if (row) data.id = row.id;
        if (!row && M.urut) data.urutan = rows.length + 1;
        return simpanBaris(M.tabel, data).then(function () { Toast('Tersimpan'); Router.muatUlang(); });
      } });
    };
    ctx.aksi({
      tambah: function () { buka(null); },
      ubah: function (b) { buka(rows.filter(function (r) { return r.id === b.getAttribute('data-id'); })[0]); },
      hapus: function (b) { var r = rows.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0]; hapusBaris(M.tabel, r.id, r.judul || r.label || r.nama || r.pertanyaan); }
    });
    ctx.on('input', '#cariAdm', debounce(function (t) { st.c = t.value; $('#tbAdm', ctx.el).innerHTML = gambarBaris(); }, 120));
    ctx.on('change', '#fRef', function (t) { st.ref = t.value; $('#tbAdm', ctx.el).innerHTML = gambarBaris(); });
    ctx.on('change', '[data-toggle]', function (t) {
      var row = { id: t.getAttribute('data-toggle') }; row[M.toggle] = t.checked;
      simpanBaris(M.tabel, row).then(function () { Toast(t.checked ? 'Ditampilkan' : 'Disembunyikan'); var r = rows.filter(function (x) { return x.id === row.id; })[0]; if (r) r[M.toggle] = t.checked; }).catch(function (er) { t.checked = !t.checked; Toast(er.message, 'err'); });
    });
    if (M.urut) pasangSeret(ctx, '#tbAdm', function (ids) { return T('admin.urut', { tabel: M.tabel, ids: ids }).then(function () { Toast('Urutan disimpan'); }); });
  });
}
function pasangSeret(ctx, sel, simpan) {
  var seret = null;
  ctx.on('dragstart', sel + ' tr[draggable]', function (t, e) { seret = t; t.classList.add('seret-sedang'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', t.getAttribute('data-id')); } catch (x) { } });
  ctx.on('dragover', sel + ' tr[draggable]', function (t, e) { e.preventDefault(); if (!seret || t === seret) return; var r = t.getBoundingClientRect(); t.parentNode.insertBefore(seret, e.clientY > r.top + r.height / 2 ? t.nextSibling : t); });
  ctx.on('dragend', sel + ' tr[draggable]', function (t) { t.classList.remove('seret-sedang'); seret = null; simpan($$(sel + ' tr[data-id]', ctx.el).map(function (x) { return x.getAttribute('data-id'); })).catch(function (er) { Toast(er.message, 'err'); }); });
}

/* ---------- Moderasi showcase ---------- */
function adminShowcase(ctx) {
  ctx.judul('Moderasi Showcase');
  return Q('admin.list', { tabel: 'showcase' }).then(function (d) {
    if (ctx.basi()) return;
    var st = HST.admSc = HST.admSc || { tab: 'menunggu' }, ref = d.ref || {};
    var hitung = function (s) { return d.rows.filter(function (r) { return r.status === s; }).length; };
    var h = $('#hitShowcase'); if (h) { h.textContent = hitung('menunggu'); h.hidden = !hitung('menunggu'); }
    var gambar = function () {
      var list = d.rows.filter(function (r) { return r.status === st.tab; });
      if (!list.length) return kosong('collections_bookmark', 'Tidak ada karya', st.tab === 'menunggu' ? 'Semua karya sudah dimoderasi 🎉' : '');
      return '<div class="grid g3">' + list.map(function (r) {
        var g = String(r.gambar_urls || '').split('\n').filter(Boolean);
        return '<div class="kartu kol karya rapat"><div class="gambar">' + (g[0] ? '<img src="' + esc(g[0]) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : ik('web')) + '</div><div><h3 class="h-sm" style="font-size:16px">' + esc(r.judul) + '</h3><div class="mut kecil">' + esc(r.nama_member) + ' · ' + esc(namaRef(ref.batches, r.batch_id)) + '</div><div class="mut sangat-kecil">' + g.length + ' foto · ' + tgl(r.dibuat_pada) + '</div></div>' +
          (r.link_webapp ? '<a class="tautan" href="' + esc(r.link_webapp) + '" target="_blank" rel="noopener">' + ik('open_in_new') + 'Buka webapp</a>' : '') + (r.testimoni ? '<p class="mut kecil dua-baris">“' + esc(r.testimoni) + '”</p>' : '') +
          '<div class="baris" style="margin-top:auto">' + (r.status !== 'tayang' ? '<button class="btn sm sukses grow" data-aksi="mod" data-st="tayang" data-id="' + esc(r.id) + '">' + ik('check') + 'Tayangkan</button>' : '') + (r.status !== 'ditolak' ? '<button class="btn sm bahaya grow" data-aksi="mod" data-st="ditolak" data-id="' + esc(r.id) + '">' + ik('close') + 'Tolak</button>' : '') + '</div></div>';
      }).join('') + '</div>';
    };
    ctx.el.innerHTML = '<div class="tab-bar" style="margin-bottom:20px">' + [['menunggu', 'Menunggu'], ['tayang', 'Tayang'], ['ditolak', 'Ditolak']].map(function (t) { return '<button class="' + (st.tab === t[0] ? 'aktif' : '') + '" data-tab="' + t[0] + '">' + t[1] + '<span class="hitung">' + hitung(t[0]) + '</span></button>'; }).join('') + '</div><div id="isiSc">' + gambar() + '</div>';
    ctx.on('click', '[data-tab]', function (t) { st.tab = t.getAttribute('data-tab'); $$('[data-tab]', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === t); }); $('#isiSc', ctx.el).innerHTML = gambar(); });
    ctx.aksi({ mod: function (b) {
      var status = b.getAttribute('data-st'), id = b.getAttribute('data-id');
      var kirim = function (catatan) { tombolMuat(b, true); return T('showcase.moderasi', { id: id, status: status, catatan: catatan || '' }).then(function () { Toast(status === 'tayang' ? 'Karya ditayangkan di Pameran' : 'Karya ditolak'); Router.muatUlang(); }).catch(function (er) { tombolMuat(b, false); Toast(er.message, 'err'); }); };
      if (status === 'ditolak') formModal({ judul: 'Alasan penolakan', kolom: [['catatan', 'Catatan untuk member (opsional)', 'textarea']], simpan: function (dd) { return kirim(dd.catatan); } }); else kirim();
    } });
  });
}

/* ---------- Produk & kode ---------- */
function adminProduk(ctx) {
  ctx.judul(Sesi.sup() ? 'Produk & Kode' : 'Tampilan Katalog');
  return Q('admin.list', { tabel: 'products' }).then(function (d) {
    if (ctx.basi()) return;
    var rows = d.rows, bi = (d.ref || {}).bundle_items || [], st = HST.admPr = HST.admPr || {};
    var n = function (t) { return rows.filter(function (r) { return r.type === t && r.status !== 'nonaktif'; }).length; };
    var kolom = Sesi.sup() ? KOLOM_PRODUK : KOLOM_PRODUK.filter(function (k) { return KOLOM_PRODUK_ADMIN.indexOf(k[0]) > -1; });
    var gambar = function () {
      var c = (st.c || '').toLowerCase(), h = rows.filter(function (r) { return !c || (r.judul + ' ' + r.kode_produk).toLowerCase().indexOf(c) > -1; });
      return h.map(function (r) {
        var isi = r.type === 'bundle' ? bi.filter(function (b) { return b.bundle_id === r.id; }).length : null;
        return '<tr data-id="' + esc(r.id) + '"><td data-l="Produk"><div class="baris"><span class="ikon-ubin sm ' + (r.level === 'ekspres' || r.type === 'bundle' ? 'lav' : '') + '">' + ik(String(r.ikon || IKON_TIPE[r.type] || 'school').split(',')[0]) + '</span><div><b>' + esc(r.judul) + '</b>' + (isi !== null ? '<div class="mut sangat-kecil">' + isi + ' produk di dalam bundle</div>' : '') + '</div></div></td>' +
          '<td data-l="Tipe">' + esc(TIPE[r.type] || r.type) + '</td><td data-l="Level"><span class="badge ' + (r.level === 'ekspres' ? 'b-ekspres' : '') + '">' + esc(r.level || 'pemula') + '</span></td><td data-l="Harga">' + rp(r.harga) + '</td>' +
          '<td data-l="Kode">' + (Sesi.sup() ? '<span class="kode-pil">' + esc(r.kode_produk) + '</span>' : '<span class="mut">••••</span>') + '</td><td data-l="Status"><span class="badge b-' + esc(r.status || 'aktif') + '">' + esc(r.status || 'aktif') + '</span></td>' +
          '<td class="aksi-sel">' + (r.type === 'bundle' && Sesi.sup() ? '<button class="btn ghost sm" data-aksi="bundle" data-id="' + esc(r.id) + '">' + ik('inventory_2') + 'Isi</button>' : '') + '<button class="btn ghost sm" data-aksi="ubah" data-id="' + esc(r.id) + '">' + ik('edit') + 'Ubah</button></td></tr>';
      }).join('') || '<tr><td colspan="7">' + kosong('inventory_2', 'Belum ada produk', '') + '</td></tr>';
    };
    ctx.el.innerHTML = statKartu([['inventory_2', 'Produk aktif', rows.filter(function (r) { return r.status !== 'nonaktif'; }).length], ['school', 'Kelas', n('kelas')], ['rocket_launch', 'Bootcamp', n('bootcamp'), 'lav'], ['workspaces', 'Bundle', n('bundle'), 'hijau']]) +
      '<div class="tabel-wadah"><div class="tabel-kepala"><div><h3 class="h-sm">' + (Sesi.sup() ? 'Daftar Produk & Kode Akses' : 'Tampilan Katalog') + '</h3><p class="mut kecil">' + (Sesi.sup() ? 'Kode produk = token yang dikirim lewat pesan Lynk.' : 'Admin dapat mengubah judul, deskripsi, ikon, dan visibilitas.') + '</p></div><div class="baris"><div class="input-ikon">' + ik('search') + '<input class="input" type="search" id="cariPr" placeholder="Cari produk atau kode…" style="min-height:40px" value="' + esc(st.c || '') + '"></div>' + (Sesi.sup() ? '<button class="btn sm" data-aksi="tambah">' + ik('add') + 'Tambah Produk</button>' : '') + '</div></div>' +
      '<div class="tabel-gulir"><table class="tabel kartu-hp"><thead><tr><th>Produk</th><th>Tipe</th><th>Level</th><th>Harga</th><th>Kode</th><th>Status</th><th></th></tr></thead><tbody id="tbPr">' + gambar() + '</tbody></table></div></div>';
    var buka = function (row) { formModal({ judul: row ? 'Ubah Produk' : 'Tambah Produk', kolom: kolom, row: row || { status: 'aktif', level: 'pemula', type: 'kelas', label_akses: 'beli' }, simpan: function (dd) { if (row) dd.id = row.id; else dd.urutan = rows.length + 1; return simpanBaris('products', dd).then(function () { Toast('Produk tersimpan'); Router.muatUlang(); }); } }); };
    ctx.on('input', '#cariPr', debounce(function (t) { st.c = t.value; $('#tbPr', ctx.el).innerHTML = gambar(); }, 120));
    ctx.aksi({
      tambah: function () { buka(null); },
      ubah: function (b) { buka(rows.filter(function (r) { return r.id === b.getAttribute('data-id'); })[0]); },
      bundle: function (b) {
        var bid = b.getAttribute('data-id'), bundle = rows.filter(function (r) { return r.id === bid; })[0], isi = bi.filter(function (x) { return x.bundle_id === bid; });
        var m = Modal.buka({ judul: 'Isi Bundle: ' + bundle.judul, kanan: true, isi: '<p class="mut kecil" style="margin-bottom:14px">Centang produk yang termasuk. Perubahan berlaku untuk redeem berikutnya.</p><div class="daftar-item">' + rows.filter(function (r) { return r.id !== bid && r.type !== 'bundle'; }).map(function (r) { var ada = isi.filter(function (x) { return x.product_id === r.id; })[0]; return '<label class="item klik cek"><input type="checkbox" data-pid="' + esc(r.id) + '" data-bi="' + esc(ada ? ada.id : '') + '" ' + (ada ? 'checked' : '') + '><div class="grow"><div class="tebal kecil">' + esc(r.judul) + '</div><div class="mut sangat-kecil">' + esc(TIPE[r.type]) + '</div></div></label>'; }).join('') + '</div>', kaki: '<button class="btn" data-tutup>Selesai</button>', saatTutup: function () { Router.muatUlang(); } });
        m.el.addEventListener('change', function (e) {
          var c = e.target.closest('[data-pid]'); if (!c) return;
          var p = c.checked ? T('admin.simpan', { tabel: 'bundle_items', row: { bundle_id: bid, product_id: c.getAttribute('data-pid') } }).then(function (r) { c.setAttribute('data-bi', r.id); }) : T('admin.hapus', { tabel: 'bundle_items', id: c.getAttribute('data-bi') }).then(function () { c.setAttribute('data-bi', ''); });
          p.then(function () { Toast('Isi bundle diperbarui'); }).catch(function (er) { c.checked = !c.checked; Toast(er.message, 'err'); });
        });
      }
    });
  });
}

/* ---------- Order ---------- */
function adminOrder(ctx) {
  ctx.judul('Order');
  return Q('order.list').then(function (d) {
    if (ctx.basi()) return;
    var st = HST.admOr = HST.admOr || { s: '' };
    var gambar = function () {
      var c = (st.c || '').toLowerCase(), h = d.rows.filter(function (r) { return (!st.s || r.status === st.s) && (!c || (r.order_id + ' ' + r.email + ' ' + r.produk).toLowerCase().indexOf(c) > -1); }).slice(0, 300);
      return h.map(function (r) {
        return '<tr><td data-l="Order"><span class="mono">' + esc(r.order_id) + '</span></td><td data-l="Email">' + esc(r.email) + '<div class="mut sangat-kecil">' + esc(r.nomor_hp || '') + '</div></td><td data-l="Produk">' + esc(r.produk) + '</td>' +
          '<td data-l="Status"><span class="badge b-' + esc(r.status) + '">' + esc(r.status) + '</span>' + (r.diredeem ? '<div class="sangat-kecil" style="color:var(--ok);margin-top:4px">✓ diredeem</div>' : '') + '</td><td data-l="Sumber"><span class="badge b-' + (r.sumber === 'webhook' ? 'aktif' : 'antrean') + '">' + esc(r.sumber) + '</span></td><td data-l="Tanggal">' + tgl(r.paid_at || r.dibuat_pada) + '</td>' +
          '<td class="aksi-sel">' + (r.status === 'paid' ? '<button class="btn ghost sm" data-aksi="kirim" data-id="' + esc(r.id) + '">' + ik('send') + 'Kirim ulang token</button>' : '') + '<button class="btn ghost sm ikon" data-aksi="ubah" data-id="' + esc(r.id) + '" aria-label="Ubah">' + ik('edit') + '</button></td></tr>';
      }).join('') || '<tr><td colspan="7">' + kosong('shopping_cart', 'Belum ada order', 'Order dari webhook Lynk akan muncul otomatis.') + '</td></tr>';
    };
    ctx.el.innerHTML = '<div class="grid g3" style="margin-bottom:20px">' + [['check_circle', 'Paid', d.stat.paid, 'hijau'], ['hourglass_top', 'Pending', d.stat.pending, 'kuning'], ['cancel', 'Gagal', d.stat.gagal, '']].map(function (s) { return '<div class="kartu rapat stat"><span class="ikon-ubin ' + s[3] + '">' + ik(s[0]) + '</span><div><span class="mut kecil">' + s[1] + '</span><b>' + s[2] + '</b></div></div>'; }).join('') + '</div>' +
      '<div class="tabel-wadah"><div class="tabel-kepala"><div class="baris bungkus grow"><div class="input-ikon" style="max-width:300px;flex:1">' + ik('search') + '<input class="input" type="search" id="cariOr" placeholder="Cari order, email, produk…" style="min-height:40px" value="' + esc(st.c || '') + '"></div><div class="chips">' + [['', 'Semua'], ['paid', 'Paid'], ['pending', 'Pending'], ['gagal', 'Gagal']].map(function (c) { return '<button class="chip ' + (st.s === c[0] ? 'aktif' : '') + '" data-s="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div></div><button class="btn sm" data-aksi="tambah">' + ik('add') + 'Tambah Order Manual</button></div>' +
      '<div class="tabel-gulir"><table class="tabel kartu-hp"><thead><tr><th>Order ID</th><th>Email</th><th>Produk</th><th>Status</th><th>Sumber</th><th>Tanggal</th><th></th></tr></thead><tbody id="tbOr">' + gambar() + '</tbody></table></div></div>';
    ctx.on('input', '#cariOr', debounce(function (t) { st.c = t.value; $('#tbOr', ctx.el).innerHTML = gambar(); }, 120));
    ctx.on('click', '[data-s]', function (t) { st.s = t.getAttribute('data-s'); $$('[data-s]', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === t); }); $('#tbOr', ctx.el).innerHTML = gambar(); });
    ctx.aksi({
      tambah: function () {
        formModal({ judul: 'Tambah Order Manual', kolom: [['email', 'Email pembeli', 'text'], ['nomor_hp', 'Nomor HP / WA', 'text'], ['product_id', 'Produk', 'ref', 'produk'], ['order_id', 'Order ID (kosongkan = otomatis)', 'text'], ['token', 'Token khusus (opsional)', 'text', null, 'Kosongkan bila memakai kode produk'], ['status', 'Status', 'select', ['paid', 'pending', 'gagal']], ['catatan', 'Catatan', 'textarea'], ['kirim_token', 'Kirim token ke WhatsApp sekarang', 'bool']], row: { status: 'paid' }, ref: { produk: d.produk },
          simpan: function (dd) { return T('order.tambah', dd).then(function (r) { Toast('Order ' + r.order_id + ' tersimpan'); Router.muatUlang(); }); } });
      },
      ubah: function (b) {
        var r = d.rows.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0];
        formModal({ judul: 'Ubah Order ' + r.order_id, kolom: [['email', 'Email', 'text'], ['nomor_hp', 'Nomor HP', 'text'], ['product_id', 'Produk', 'ref', 'produk'], ['token', 'Token khusus', 'text'], ['status', 'Status', 'select', ['paid', 'pending', 'gagal']], ['catatan', 'Catatan', 'textarea']], row: r, ref: { produk: d.produk },
          simpan: function (dd) { dd.id = r.id; return simpanBaris('orders', dd).then(function () { Toast('Order diperbarui'); Router.muatUlang(); }); } });
      },
      kirim: function (b) { tombolMuat(b, true); T('order.kirimUlang', { id: b.getAttribute('data-id') }).then(function (r) { tombolMuat(b, false); Toast(r.pesan); }).catch(function (er) { tombolMuat(b, false); Toast(er.message, 'err'); }); }
    });
  });
}

/* ---------- Batch ---------- */
function adminBatch(ctx) {
  ctx.judul('Batch Bootcamp');
  return Promise.all([Q('batch.ringkas'), Q('admin.list', { tabel: 'batches' })]).then(function (h) {
    if (ctx.basi()) return;
    var list = h[0], ref = h[1].ref || {};
    ctx.el.innerHTML = '<div class="baris antara bungkus" style="margin-bottom:18px"><p class="mut">Setiap batch menerima maksimal peserta aktif sesuai kuota (default 50). Pendaftar berikutnya masuk antrean.</p><button class="btn sm" data-aksi="tambah">' + ik('add') + 'Batch Baru</button></div>' +
      (list.length ? '<div class="grid g2">' + list.map(function (b) {
        var kuota = Number(b.kuota) || 50, p = Math.min(100, Math.round(b.terisi * 100 / kuota));
        return '<div class="kartu"><div class="baris antara atas"><div><h3 class="h-sm">' + esc(b.nama) + '</h3><div class="mut kecil">' + esc(b.produk) + ' · <span class="kode-pil">' + esc(b.kode_batch) + '</span></div></div><span class="badge b-' + esc(b.status) + '">' + esc(b.status) + '</span></div>' +
          '<div class="baris antara kecil" style="margin:16px 0 6px"><span>Kapasitas · <b>' + b.terisi + '/' + kuota + '</b> terisi' + (b.antrean ? ' · antrean ' + b.antrean : '') + '</span><b class="hl">' + p + '%</b></div><div class="bar"><i style="width:' + p + '%"></i></div>' +
          '<div class="mut kecil" style="margin:14px 0 8px">Jadwal ' + b.sesi.length + ' pertemuan</div><div class="baris bungkus" style="gap:6px">' + b.sesi.map(function (s) { return '<button class="chip" style="min-height:32px;padding:4px 10px;font-size:12.5px" data-aksi="sesi" data-bid="' + esc(b.id) + '" data-sid="' + esc(s.id) + '">' + ik('event') + 'P' + esc(s.pertemuan) + ': ' + tgl(s.jadwal, false).replace(/ \d{4}$/, '') + '</button>'; }).join('') + '<button class="chip" style="min-height:32px;padding:4px 10px;font-size:12.5px" data-aksi="sesi" data-bid="' + esc(b.id) + '">' + ik('add') + 'Sesi</button></div>' +
          '<div class="baris bungkus" style="margin-top:16px"><button class="btn sm outline" data-aksi="ubah" data-id="' + esc(b.id) + '">' + ik('edit') + 'Ubah</button><a class="btn sm outline" href="#/admin/absensi?b=' + esc(b.id) + '">' + ik('fact_check') + 'Absensi</a>' + (b.antrean ? '<button class="btn sm soft" data-aksi="pindah" data-id="' + esc(b.id) + '">' + ik('move_down') + 'Pindahkan antrean</button>' : '') + '</div></div>';
      }).join('') + '</div>' : kosong('calendar_month', 'Belum ada batch', 'Buat batch pertama untuk program bootcamp.'));
    var cari = function (id) { return list.filter(function (b) { return b.id === id; })[0]; };
    ctx.aksi({
      tambah: function () { formModal({ judul: 'Batch Baru', kolom: KOLOM_BATCH, row: { kuota: 50, status: 'dibuka' }, ref: ref, simpan: function (d) { return simpanBaris('batches', d).then(function () { Toast('Batch dibuat. Tambahkan jadwal sesi.'); Router.muatUlang(); }); } }); },
      ubah: function (b) { var r = cari(b.getAttribute('data-id')); formModal({ judul: 'Ubah Batch', kolom: KOLOM_BATCH, row: r, ref: ref, simpan: function (d) { d.id = r.id; return simpanBaris('batches', d).then(function () { Toast('Batch diperbarui'); Router.muatUlang(); }); } }); },
      sesi: function (b) {
        var bt = cari(b.getAttribute('data-bid')), sid = b.getAttribute('data-sid'), s = sid ? bt.sesi.filter(function (x) { return x.id === sid; })[0] : { pertemuan: bt.sesi.length + 1, durasi_menit: 120 };
        var m = formModal({ judul: (sid ? 'Ubah ' : 'Tambah ') + 'Sesi — ' + bt.nama, kolom: KOLOM_SESI, row: s, ekstra: sid ? '<button type="button" class="btn bahaya sm" id="hapusSesi" style="align-self:flex-start">' + ik('delete') + 'Hapus sesi</button>' : '',
          simpan: function (d) { d.batch_id = bt.id; if (sid) d.id = sid; return simpanBaris('bootcamp_sessions', d).then(function () { Toast('Jadwal tersimpan'); Router.muatUlang(); }); } });
        var hs = $('#hapusSesi', m.el); if (hs) hs.onclick = function () { m.tutup(); hapusBaris('bootcamp_sessions', sid, 'Pertemuan ' + s.pertemuan); };
      },
      pindah: function (b) {
        var dari = cari(b.getAttribute('data-id')), tujuan = list.filter(function (x) { return x.id !== dari.id && x.status === 'dibuka' && x.product_id === dari.product_id; });
        if (!tujuan.length) return Toast('Buat batch baru berstatus "dibuka" untuk program yang sama terlebih dahulu.', 'warn', 4500);
        formModal({ judul: 'Pindahkan antrean ' + dari.nama, kolom: [['ke', 'Batch tujuan', 'ref', 'tujuan']], ref: { tujuan: tujuan }, row: { ke: tujuan[0].id },
          simpan: function (d) { return T('batch.pindahAntrean', { dari: dari.id, ke: d.ke }).then(function (r) { Toast(r.pindah + ' peserta dipindahkan'); Router.muatUlang(); }); } });
      }
    });
  });
}

/* ---------- Absensi ---------- */
function adminAbsensi(ctx) {
  ctx.judul('Absensi');
  return Q('batch.ringkas').then(function (list) {
    if (ctx.basi()) return;
    if (!list.length) { ctx.el.innerHTML = kosong('fact_check', 'Belum ada batch', ''); return; }
    var bid = ctx.q.b || (HST.admAb || list[0].id);
    HST.admAb = bid;
    return Q('batch.absensi', { batch_id: bid }).then(function (d) {
      if (ctx.basi()) return;
      ctx.el.innerHTML = '<div class="baris bungkus" style="margin-bottom:18px"><select class="select" id="pilBatch" style="max-width:340px">' + list.map(function (b) { return '<option value="' + esc(b.id) + '" ' + (b.id === bid ? 'selected' : '') + '>' + esc(b.nama) + '</option>'; }).join('') + '</select><span class="mut kecil">' + d.peserta.filter(function (p) { return p.status === 'aktif'; }).length + ' aktif · klik sel untuk koreksi manual</span></div>' +
        '<div class="tabel-wadah"><div class="tabel-kepala"><div><h3 class="h-sm">Matriks Absensi — ' + esc(d.batch.nama) + '</h3><p class="mut kecil">' + ik('check_circle', 'hl') + ' Hadir · ' + ik('remove_circle_outline', 'mut') + ' Tidak hadir</p></div><button class="btn sm outline" data-aksi="csv">' + ik('download') + 'CSV</button></div><div class="tabel-gulir"><table class="tabel matriks"><thead><tr><th>Peserta</th>' + d.sesi.map(function (s) { return '<th title="' + esc(s.label) + '">P' + esc(s.pertemuan) + '</th>'; }).join('') + '<th>%</th></tr></thead><tbody>' +
        (d.peserta.length ? d.peserta.map(function (p) { return '<tr><td><b>' + esc(p.nama) + '</b>' + (p.status === 'antrean' ? ' <span class="badge b-antrean">antrean</span>' : '') + '<div class="mut sangat-kecil">' + esc(p.email) + '</div></td>' + p.hadir.map(function (w, i) { return '<td><button class="btn ghost sm ikon" data-aksi="tog" data-u="' + esc(p.user_id) + '" data-s="' + esc(d.sesi[i].id) + '" data-h="' + (w ? 1 : 0) + '" title="' + esc(w || 'Tidak hadir') + '" ' + (p.status !== 'aktif' ? 'disabled' : '') + '>' + (w ? ik('check_circle', 'hl') : ik('remove_circle_outline', 'mut')) + '</button></td>'; }).join('') + '<td><span class="badge ' + (p.persen >= 80 ? '' : 'b-ekspres') + '">' + p.persen + '%</span></td></tr>'; }).join('') : '<tr><td colspan="' + (d.sesi.length + 2) + '">' + kosong('group', 'Belum ada peserta', '') + '</td></tr>') + '</tbody></table></div></div>';
      ctx.on('change', '#pilBatch', function (t) { HST.admAb = t.value; location.hash = '#/admin/absensi?b=' + t.value; });
      ctx.aksi({
        tog: function (b) { tombolMuat(b, true); T('batch.hadirManual', { session_id: b.getAttribute('data-s'), user_id: b.getAttribute('data-u'), hadir: b.getAttribute('data-h') !== '1' }).then(function () { Router.muatUlang(); }).catch(function (er) { tombolMuat(b, false); Toast(er.message, 'err'); }); },
        csv: function () {
          var rows = [['Nama', 'Email', 'Status'].concat(d.sesi.map(function (s) { return 'P' + s.pertemuan; }), ['Persen'])].concat(d.peserta.map(function (p) { return [p.nama, p.email, p.status].concat(p.hadir.map(function (w) { return w ? 'Hadir' : '-'; }), [p.persen + '%']); }));
          var csv = rows.map(function (r) { return r.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
          var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = 'Absensi ' + d.batch.nama + '.csv'; a.click();
        }
      });
    });
  });
}

/* ---------- Pengguna ---------- */
function adminPengguna(ctx) {
  ctx.judul('Pengguna');
  return Promise.all([Q('admin.list', { tabel: 'users' }), Q('admin.list', { tabel: 'products' })]).then(function (h) {
    if (ctx.basi()) return;
    var rows = h[0].rows, produk = h[1].rows, st = HST.admUs = HST.admUs || { r: '' };
    var gambar = function () {
      var c = (st.c || '').toLowerCase(), list = rows.filter(function (r) { return (!st.r || r.role === st.r) && (!c || (r.nama + ' ' + r.email + ' ' + r.nomor_hp).toLowerCase().indexOf(c) > -1); });
      return list.map(function (r) {
        var terkunci = r.redeem_terkunci && r.redeem_terkunci > Date.now();
        return '<tr><td data-l="Nama"><div class="baris">' + avatar({ nama: r.nama, foto_url: r.foto_url }, 'sm') + '<div><b>' + esc(r.nama) + '</b><div class="mut sangat-kecil">' + (r.google ? 'Google · ' : '') + tgl(r.dibuat_pada, false) + '</div></div></div></td><td data-l="Email">' + esc(r.email) + '</td><td data-l="No. HP">' + esc(r.nomor_hp || '-') + '</td>' +
          '<td data-l="Peran"><select class="select" style="min-height:36px;padding:4px 10px;font-size:14px" data-peran="' + esc(r.id) + '" ' + (r.id === Sesi.uid ? 'disabled' : '') + '>' + ['peserta', 'admin', 'super_admin'].map(function (p) { return '<option value="' + p + '" ' + (r.role === p ? 'selected' : '') + '>' + labelPeran(p) + '</option>'; }).join('') + '</select></td>' +
          '<td data-l="Status">' + (terkunci ? '<span class="badge b-terkunci">Redeem terkunci</span>' : '<span class="badge b-' + esc(r.status || 'aktif') + '">' + esc(r.status || 'aktif') + '</span>') + '</td>' +
          '<td class="aksi-sel">' + (terkunci ? '<button class="btn soft sm" data-aksi="buka" data-id="' + esc(r.id) + '">' + ik('lock_open') + 'Buka kunci</button>' : '') + '<button class="btn ghost sm" data-aksi="detail" data-id="' + esc(r.id) + '">' + ik('more_horiz') + 'Kelola</button></td></tr>';
      }).join('') || '<tr><td colspan="6">' + kosong('group', 'Tidak ada pengguna', '') + '</td></tr>';
    };
    ctx.el.innerHTML = '<div class="tabel-wadah"><div class="tabel-kepala"><div class="baris bungkus grow"><div class="input-ikon" style="max-width:320px;flex:1">' + ik('search') + '<input class="input" type="search" id="cariUs" placeholder="Cari nama, email, HP…" style="min-height:40px" value="' + esc(st.c || '') + '"></div><div class="chips">' + [['', 'Semua'], ['peserta', 'Member'], ['admin', 'Admin'], ['super_admin', 'Super Admin']].map(function (c) { return '<button class="chip ' + (st.r === c[0] ? 'aktif' : '') + '" data-r="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div></div><span class="mut kecil">' + rows.length + ' pengguna</span></div>' +
      '<div class="tabel-gulir"><table class="tabel kartu-hp"><thead><tr><th>Nama</th><th>Email</th><th>No. HP</th><th>Peran</th><th>Status</th><th></th></tr></thead><tbody id="tbUs">' + gambar() + '</tbody></table></div></div>';
    ctx.on('input', '#cariUs', debounce(function (t) { st.c = t.value; $('#tbUs', ctx.el).innerHTML = gambar(); }, 120));
    ctx.on('click', '[data-r]', function (t) { st.r = t.getAttribute('data-r'); $$('[data-r]', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === t); }); $('#tbUs', ctx.el).innerHTML = gambar(); });
    ctx.on('change', '[data-peran]', function (t) {
      var id = t.getAttribute('data-peran'), r = rows.filter(function (x) { return x.id === id; })[0], lama = r.role;
      Modal.konfirmasi('Ubah peran <b>' + esc(r.nama) + '</b> menjadi <b>' + labelPeran(t.value) + '</b>?').then(function (y) {
        if (!y) { t.value = lama; return; }
        simpanBaris('users', { id: id, role: t.value }).then(function () { r.role = t.value; Toast('Peran diperbarui'); }).catch(function (er) { t.value = lama; Toast(er.message, 'err'); });
      });
    });
    ctx.aksi({
      buka: function (b) { tombolMuat(b, true); T('user.bukaKunci', { id: b.getAttribute('data-id') }).then(function (r) { Toast(r.pesan); Router.muatUlang(); }).catch(function (er) { tombolMuat(b, false); Toast(er.message, 'err'); }); },
      detail: function (b) { kelolaPengguna(rows.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0], produk); }
    });
  });
}
function kelolaPengguna(u, produk) {
  var m = Modal.buka({ judul: u.nama, kanan: true, isi: '<div class="kol" style="gap:18px"><div class="baris">' + avatar({ nama: u.nama, foto_url: u.foto_url }, 'besar') + '<div><div class="tebal">' + esc(u.email) + '</div><div class="mut kecil">' + esc(u.nomor_hp || '-') + '</div><span class="badge b-' + esc(u.role) + '">' + labelPeran(u.role) + '</span></div></div>' +
    '<form class="kol" id="fUs">' + inputField(['nama', 'Nama', 'text'], u, {}) + inputField(['nomor_hp', 'Nomor HP', 'text'], u, {}) + inputField(['status', 'Status akun', 'select', ['aktif', 'nonaktif']], u, {}) + '<button type="submit" class="btn sm" style="align-self:flex-start">' + ik('save') + 'Simpan</button></form>' +
    '<div><h4 style="margin-bottom:10px">Hak akses produk</h4><div class="daftar-item" id="hakUs"><div class="skel" style="height:48px"></div></div><div class="baris" style="margin-top:10px"><select class="select" id="pilHak"><option value="">— beri akses produk —</option>' + produk.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.judul) + '</option>'; }).join('') + '</select><button class="btn sm" id="btnHak">Beri</button></div></div>' +
    '<div class="baris bungkus"><button class="btn outline sm" id="btnResetPin">' + ik('password') + 'Reset PIN</button><button class="btn outline sm" id="btnBukaKunci">' + ik('lock_open') + 'Buka kunci redeem/login</button></div></div>', saatTutup: function () { Router.muatUlang(); } });
  var muatHak = function () {
    T('user.hak', { id: u.id }, { diam: true }).then(function (list) {
      $('#hakUs', m.el).innerHTML = list.length ? list.map(function (e) { return '<div class="item"><div class="grow"><div class="tebal kecil">' + esc(e.judul) + '</div><div class="mut sangat-kecil">' + esc(e.sumber) + ' · ' + tgl(e.granted_at) + '</div></div><button class="btn ghost sm ikon" data-cabut="' + esc(e.id) + '" aria-label="Cabut">' + ik('remove_circle') + '</button></div>'; }).join('') : '<p class="mut kecil">Belum punya akses produk.</p>';
    });
  };
  muatHak();
  m.el.addEventListener('click', function (e) {
    var c = e.target.closest('[data-cabut]'); if (!c) return;
    Modal.konfirmasi('Cabut hak akses ini?', { bahaya: true, ya: 'Cabut' }).then(function (y) { if (y) T('user.cabutHak', { id: c.getAttribute('data-cabut') }).then(function () { Toast('Akses dicabut'); muatHak(); }).catch(function (er) { Toast(er.message, 'err'); }); });
  });
  $('#btnHak', m.el).onclick = function () { var pid = $('#pilHak', m.el).value; if (!pid) return; tombolMuat(this, true); var b = this; T('user.beriHak', { id: u.id, product_id: pid }).then(function () { tombolMuat(b, false); Toast('Akses diberikan'); muatHak(); }).catch(function (er) { tombolMuat(b, false); Toast(er.message, 'err'); }); };
  $('#fUs', m.el).addEventListener('submit', function (e) { e.preventDefault(); var d = dataForm(this), f = this; d.id = u.id; simpanBaris('users', d).then(function () { Toast('Data pengguna tersimpan'); }).catch(function (er) { tampilGalat(f, er); }); });
  $('#btnResetPin', m.el).onclick = function () { var b = this; Modal.konfirmasi('Buat PIN sementara dan kirim ke WhatsApp/email ' + esc(u.email) + '?').then(function (y) { if (!y) return; tombolMuat(b, true); T('user.resetPin', { id: u.id }).then(function (r) { tombolMuat(b, false); Toast(r.pesan); }).catch(function (er) { tombolMuat(b, false); Toast(er.message, 'err'); }); }); };
  $('#btnBukaKunci', m.el).onclick = function () { T('user.bukaKunci', { id: u.id }).then(function (r) { Toast(r.pesan); }).catch(function (er) { Toast(er.message, 'err'); }); };
}

/* ---------- Pengaturan & rahasia ---------- */
var LABEL_SETELAN = [['brand_nama', 'Nama brand'], ['brand_tagline', 'Tagline'], ['warna_utama', 'Warna utama', 'warna'], ['logo_url', 'URL logo (opsional)'], ['cs_wa', 'Nomor CS WhatsApp', null, '62812…'], ['grup_wa', 'Link grup WhatsApp'], ['link_lynk', 'Link toko Lynk'], ['portal_url', 'URL portal (GitHub Pages)', null, 'Dipakai di pesan WhatsApp'],
  ['hero_label', 'Label kecil hero'], ['teks_cta', 'Teks tombol ajakan'], ['stat_peserta', 'Statistik: peserta'], ['stat_kelas', 'Statistik: jumlah kelas'], ['stat_batch', 'Statistik: jumlah batch'], ['stat_rating', 'Statistik: rating'],
  ['komunitas_judul', 'Judul banner komunitas'], ['komunitas_sub', 'Teks banner komunitas'], ['footer_teks', 'Teks footer'], ['instagram', 'Link Instagram'], ['tiktok', 'Link TikTok'], ['youtube', 'Link YouTube'], ['sertifikat_ttd', 'Nama penanda tangan sertifikat'], ['sertifikat_jabatan', 'Jabatan penanda tangan']];
function adminPengaturan(ctx) {
  ctx.judul('Pengaturan');
  return Promise.all([Q('admin.list', { tabel: 'site_settings' }), Q('rahasia.status')]).then(function (h) {
    if (ctx.basi()) return;
    var set = {}, rows = h[0].rows, rh = h[1]; rows.forEach(function (r) { set[r.key] = r; });
    ctx.el.innerHTML = '<div class="kol-utama"><div class="kartu"><h3 class="h-sm" style="margin-bottom:4px">Pengaturan Situs</h3><p class="mut kecil" style="margin-bottom:16px">Teks & tautan yang tampil di portal. Disimpan di tab site_settings.</p><form class="kol" id="fSet">' +
      LABEL_SETELAN.map(function (l) { var v = set[l[0]] ? set[l[0]].value : ''; return '<div class="field"><label>' + esc(l[1]) + '</label>' + (l[2] === 'warna' ? '<div class="baris"><input type="color" name="' + l[0] + '" value="' + esc(v || '#2563EB') + '" style="width:52px;height:44px;border:0;background:none;padding:0"><span class="mono mut">' + esc(v || '#2563EB') + '</span></div>' : '<input class="input" name="' + l[0] + '" value="' + esc(v) + '" placeholder="' + esc(l[3] || '') + '">') + '</div>'; }).join('') +
      '<button class="btn" type="submit" style="align-self:flex-start">' + ik('save') + 'Simpan Pengaturan</button></form></div>' +
      '<div class="kol" style="gap:20px"><div class="kartu"><h3 class="h-sm" style="margin-bottom:4px">Integrasi & Rahasia</h3><p class="mut kecil" style="margin-bottom:16px">Disimpan di Script Properties, tidak pernah di spreadsheet atau di kode. Nilai lama ditampilkan tersamar; kosongkan bila tidak diubah.</p><form class="kol" id="fRahasia">' +
      [['FONNTE_TOKEN', 'Token Fonnte (WhatsApp)'], ['GOOGLE_CLIENT_ID', 'Google OAuth Client ID'], ['LYNK_WEBHOOK_SECRET', 'Secret webhook Lynk']].map(function (k) { var s = rh[k[0]] || {}; return '<div class="field"><label>' + k[1] + ' ' + (s.ada ? '<span class="badge b-aktif">terisi</span>' : '<span class="badge b-beli">kosong</span>') + '</label><input class="input mono" name="' + k[0] + '" placeholder="' + esc(s.samar || 'belum diisi') + '" autocomplete="off"></div>'; }).join('') +
      '<div class="baris bungkus"><button class="btn sm" type="submit">' + ik('lock') + 'Simpan Rahasia</button><button class="btn sm outline" type="button" data-aksi="acak">' + ik('autorenew') + 'Buat secret webhook baru</button></div></form></div>' +
      '<div class="kartu"><h3 class="h-sm" style="margin-bottom:8px">URL Webhook Lynk.id</h3><p class="mut kecil" style="margin-bottom:10px">Tempel URL ini di pengaturan webhook Lynk. Rahasiakan karena memuat secret.</p><div class="baris"><input class="input mono" readonly value="' + esc(rh.webhook_url || '') + '" id="urlHook" style="font-size:12px"><button class="btn sm outline ikon" data-aksi="salin" aria-label="Salin">' + ik('content_copy') + '</button></div></div>' +
      '<div class="kartu"><h3 class="h-sm" style="margin-bottom:8px">Antrean Notifikasi</h3><div class="baris"><span class="badge b-antri">' + rh.antrean + ' antre</span><span class="badge b-gagal">' + rh.notif_gagal + ' gagal</span></div><p class="mut kecil" style="margin-top:10px">Pesan WhatsApp dikirim lewat Fonnte di latar. Bila Fonnte gagal, sistem beralih ke email.</p><button class="btn sm outline" style="margin-top:12px" data-aksi="kuras">' + ik('send') + 'Proses antrean sekarang</button></div></div></div>';
    ctx.on('input', 'input[type=color]', function (t) { t.nextElementSibling.textContent = t.value; });
    ctx.on('submit', '#fSet', function (f, e) {
      e.preventDefault(); var d = dataForm(f), b = $('button[type=submit]', f), ubah = Object.keys(d).filter(function (k) { return (set[k] ? set[k].value : '') !== d[k]; });
      if (!ubah.length) return Toast('Tidak ada perubahan.');
      tombolMuat(b, true);
      ubah.reduce(function (p, k) { return p.then(function () { return T('admin.simpan', { tabel: 'site_settings', row: set[k] ? { id: set[k].id, value: d[k] } : { key: k, value: d[k] } }, { diam: true }); }); }, Promise.resolve())
        .then(function () { Toast(ubah.length + ' pengaturan tersimpan'); Router.muatUlang(); }).catch(function (er) { tombolMuat(b, false); Toast(er.message, 'err'); });
    });
    ctx.on('submit', '#fRahasia', function (f, e) {
      e.preventDefault(); var d = dataForm(f), b = $('button[type=submit]', f);
      if (!Object.keys(d).some(function (k) { return d[k]; })) return Toast('Isi minimal satu nilai.', 'warn');
      tombolMuat(b, true);
      T('rahasia.simpan', d).then(function (r) { Toast('Diperbarui: ' + r.diubah.join(', ')); Router.muatUlang(); }).catch(function (er) { tombolMuat(b, false); Toast(er.message, 'err'); });
    });
    ctx.aksi({
      acak: function () { Modal.konfirmasi('Buat secret baru? URL webhook lama di Lynk harus diganti dengan URL baru.').then(function (y) { if (y) T('rahasia.simpan', { acak_webhook: true }).then(function () { Toast('Secret baru dibuat. Perbarui URL di Lynk.'); Router.muatUlang(); }); }); },
      salin: function () { var i = $('#urlHook', ctx.el); i.select(); try { navigator.clipboard.writeText(i.value); } catch (e) { document.execCommand('copy'); } Toast('URL webhook disalin'); },
      kuras: function (b) { tombolMuat(b, true); T('notif.kuras', {}).then(function (n) { tombolMuat(b, false); Toast((n || 0) + ' pesan diproses'); Router.muatUlang(); }).catch(function (er) { tombolMuat(b, false); Toast(er.message, 'err'); }); }
    });
  });
}

/* ---------- Log ---------- */
function adminLog(ctx) {
  ctx.judul('Log Aktivitas');
  var f = ctx.q.f || '';
  return Q('log.list', { filter: f }).then(function (list) {
    if (ctx.basi()) return;
    ctx.el.innerHTML = '<div class="chips" style="margin-bottom:16px">' + [['', 'Semua'], ['webhook', 'Webhook'], ['webhook_gagal', 'Webhook gagal'], ['notif', 'Notifikasi']].map(function (c) { return '<a class="chip ' + (f === c[0] ? 'aktif' : '') + '" href="#/admin/log' + (c[0] ? '?f=' + c[0] : '') + '">' + c[1] + '</a>'; }).join('') + '</div>' +
      '<div class="kartu">' + (list.length ? list.map(function (l) {
        var gagal = /gagal/.test(l.aksi);
        return '<div class="log-item"><span class="ikon-ubin sm ' + (gagal ? 'kuning' : '') + '">' + ik(gagal ? 'warning' : /webhook/.test(l.aksi) ? 'webhook' : /redeem/.test(l.aksi) ? 'redeem' : 'history') + '</span><div class="grow" style="min-width:0"><div class="baris antara bungkus"><b class="kecil">' + esc(l.aksi) + '</b><span class="mut sangat-kecil">' + tgl(l.waktu) + '</span></div><div class="mut sangat-kecil">' + esc(l.aktor) + '</div>' + (l.detail ? '<div class="mono mut" style="font-size:12px;word-break:break-all;margin-top:4px">' + esc(String(l.detail).slice(0, 400)) + '</div>' : '') + '</div></div>';
      }).join('') : kosong('history', 'Log kosong', '')) + '</div>';
  });
}
