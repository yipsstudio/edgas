/* =========================================================
   EdGas — halaman.js : halaman publik & member
   Setiap halaman mendeklarasikan muat(q) dengan kunci yang
   sama persis dengan render → prefetch & batch otomatis.
   ========================================================= */
'use strict';

/* ---------------- Komponen bersama ---------------- */
var TIPE = { kelas: 'Kelas', bootcamp: 'Bootcamp', dokumen: 'Dokumen', bundle: 'Bundle' };
var IKON_TIPE = { kelas: 'code,table_chart', bootcamp: 'videocam,calendar_month', dokumen: 'description,checklist', bundle: 'inventory_2,star' };
function thumb(p, badge) {
  var ik2 = String(p.ikon || IKON_TIPE[p.type] || 'school').split(',').slice(0, 2);
  return '<div class="thumb ' + (p.level === 'ekspres' ? 't-ekspres' : '') + (p.type === 'bundle' ? ' t-bundle' : '') + '">' +
    (p.thumbnail_url ? '<img src="' + esc(p.thumbnail_url) + '" alt="" loading="lazy">' : '<div class="ikon-duo">' + ik2.map(function (x) { return ik(x.trim()); }).join('') + '</div>') +
    (badge !== false ? badgeAkses(p) : '') + '</div>';
}
function badgeAkses(p) {
  if (p.akses === 'dimiliki') return '<span class="badge b-dimiliki">Dimiliki</span>';
  if (p.level === 'ekspres') return '<span class="badge b-ekspres">' + ik('bolt') + 'Ekspres</span>';
  if (p.akses === 'gratis') return '<span class="badge b-gratis">Gratis</span>';
  return '<span class="badge b-beli">Beli</span>';
}
function metaProduk(p) {
  if (p.type === 'kelas') return ik('play_lesson') + (p.jumlah || 0) + ' materi · Video';
  if (p.type === 'bootcamp') return ik('event') + (p.jumlah || 6) + ' pertemuan · Live';
  if (p.type === 'bundle') return ik('inventory_2') + (p.jumlah || 0) + ' produk';
  return ik('description') + 'Dokumen siap pakai';
}
function tujuanDimiliki(p) {
  if (p.type === 'kelas') return { href: '#/belajar/' + p.id, label: 'Buka Ruang Belajar' };
  if (p.type === 'bootcamp') return { href: '#/bootcamp', label: 'Masuk Ruang Belajar' };
  if (p.type === 'dokumen') return { href: p.file_url || '#/template', label: 'Buka Dokumen', luar: !!p.file_url };
  return { href: '#/kelas', label: 'Buka Ruang Belajar' };
}
function tombolProduk(p, kelas) {
  kelas = kelas || 'sm';
  if (p.akses === 'dimiliki') { var t = tujuanDimiliki(p); return '<a class="btn soft ' + kelas + '" href="' + esc(t.href) + '"' + (t.luar ? ' target="_blank" rel="noopener"' : '') + '>' + esc(t.label) + '</a>'; }
  if (p.akses === 'gratis') return '<button class="btn outline ' + kelas + '" data-klaim="' + esc(p.id) + '">' + ik('lock_open') + 'Akses Gratis</button>';
  var link = p.link_beli || (Shell.set().link_lynk) || '#';
  return '<a class="btn ' + kelas + '" href="' + esc(link) + '" target="_blank" rel="noopener">' + ik('shopping_bag') + 'Beli</a>';
}
function kartuProduk(p) {
  return '<article class="kartu produk klik" data-buka-produk="' + esc(p.id) + '">' + thumb(p) +
    '<div class="isi"><div class="meta">' + '<span class="badge" style="text-transform:none;letter-spacing:0">' + esc(TIPE[p.type] || p.type) + '</span>' + metaProduk(p) + '</div>' +
    '<h3 class="dua-baris">' + esc(p.judul) + '</h3><p class="mut kecil dua-baris">' + esc(p.deskripsi || '') + '</p>' +
    '<div class="bawah"><span class="harga ' + (p.gratis ? 'gratis' : '') + '">' + (p.akses === 'dimiliki' ? '<span class="mut kecil tebal">Milik Anda</span>' : rp(p.harga)) + '</span>' + tombolProduk(p) + '</div></div></article>';
}
function kartuKarya(k) {
  return '<article class="kartu karya klik rapat" data-karya="' + esc(k.id) + '"><div class="gambar">' + (k.gambar && k.gambar[0] ? '<img src="' + esc(k.gambar[0]) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : ik('web')) + '</div>' +
    '<div style="padding:12px 4px 2px"><h3 class="h-sm dua-baris" style="font-size:16px">' + esc(k.judul) + '</h3><div class="baris antara" style="margin-top:6px"><span class="mut kecil">Oleh <b>' + esc(k.nama || '-') + '</b></span>' + (k.batch ? '<span class="badge" style="text-transform:none;letter-spacing:0">' + esc(k.batch.replace(/^Bootcamp\s*/i, '')) + '</span>' : '') + '</div></div></article>';
}
function bukaKarya(k) {
  Modal.buka({ judul: k.judul, lebar: true, isi: '<div class="kol" style="gap:16px">' +
    (k.gambar && k.gambar.length ? '<div class="karya"><div class="gambar" style="aspect-ratio:16/9"><img id="gbUtama" src="' + esc(k.gambar[0]) + '" alt="" referrerpolicy="no-referrer"></div></div>' + (k.gambar.length > 1 ? '<div class="galeri">' + k.gambar.map(function (g) { return '<img src="' + esc(g) + '" alt="" data-gb="' + esc(g) + '" referrerpolicy="no-referrer">'; }).join('') + '</div>' : '') : '') +
    '<div class="baris antara bungkus"><div><div class="tebal">' + esc(k.nama || '-') + '</div><div class="mut kecil">' + esc(k.batch || '') + '</div></div>' + (k.link_webapp ? '<a class="btn" href="' + esc(k.link_webapp) + '" target="_blank" rel="noopener">' + ik('open_in_new') + 'Buka Webapp</a>' : '') + '</div>' +
    (k.deskripsi ? '<p class="mut" style="white-space:pre-line">' + esc(k.deskripsi) + '</p>' : '') +
    (k.testimoni ? '<div class="kartu datar" style="background:var(--pri-s);border:0"><div class="bintang">' + ik('format_quote', 'fill') + '</div><p style="font-style:italic">' + esc(k.testimoni) + '</p></div>' : '') + '</div>',
    saatBuka: function (m) { m.el.addEventListener('click', function (e) { var g = e.target.closest('[data-gb]'); if (g) $('#gbUtama', m.el).src = g.getAttribute('data-gb'); }); } });
}
function kartuTesti(t) {
  return '<div class="kartu testi"><div class="bintang">' + new Array(Math.max(1, Math.min(5, t.rating || 5)) + 1).join(ik('star', 'fill')) + '</div><p class="mut">“' + esc(t.isi) + '”</p><div class="baris" style="margin-top:auto">' + avatar({ nama: t.nama, foto_url: t.foto_url }) + '<div><div class="tebal kecil">' + esc(t.nama) + '</div><div class="mut sangat-kecil">' + esc(t.peran || '') + '</div></div></div></div>';
}
function akordion(list) { return '<div class="akordion">' + list.map(function (f) { return '<details><summary>' + esc(f.q || f.judul) + '</summary><div class="jawab">' + esc(f.a || f.isi) + '</div></details>'; }).join('') + '</div>'; }
function kosong(ikon, judul, teks, aksi) { return '<div class="kartu kosong"><div class="ilus-ubin">' + ik(ikon) + '</div><h3>' + esc(judul) + '</h3><p>' + esc(teks || '') + '</p>' + (aksi || '') + '</div>'; }
function filterKatalog(list, st) {
  var c = (st.cari || '').toLowerCase();
  return list.filter(function (p) {
    if (st.tipe === 'kelas' && !(p.type === 'kelas' || p.type === 'bootcamp' || p.type === 'bundle')) return false;
    if (st.tipe === 'dokumen' && p.type !== 'dokumen') return false;
    return !c || (p.judul + ' ' + (p.deskripsi || '')).toLowerCase().indexOf(c) > -1;
  });
}
function blokKatalog(list, st, idPref) {
  var hasil = filterKatalog(list, st);
  return '<div class="baris antara bungkus" style="margin-bottom:18px"><div class="input-ikon" style="flex:1;max-width:360px;min-width:220px">' + ik('search') + '<input class="input" type="search" placeholder="Cari kelas atau dokumen…" data-cari="' + idPref + '" value="' + esc(st.cari || '') + '" aria-label="Cari produk"></div>' +
    '<div class="chips" role="tablist">' + [['semua', 'Semua'], ['kelas', 'Kelas'], ['dokumen', 'Dokumen']].map(function (c) { return '<button class="chip ' + ((st.tipe || 'semua') === c[0] ? 'aktif' : '') + '" data-tipe="' + c[0] + '" data-for="' + idPref + '">' + c[1] + '</button>'; }).join('') + '</div></div>' +
    '<div class="grid g4" id="grid-' + idPref + '">' + (hasil.length ? hasil.map(kartuProduk).join('') : '<div style="grid-column:1/-1">' + kosong('inventory_2', st.cari ? 'Tidak ada hasil' : 'Produk segera hadir', st.cari ? 'Coba kata kunci lain.' : 'Pantau terus, kelas baru sedang disiapkan.') + '</div>') + '</div>';
}
function pasangKatalog(ctx, list, idPref) {
  var st = HST[idPref] = HST[idPref] || {};
  var gambar = function () { var g = $('#grid-' + idPref, ctx.el), h = filterKatalog(list, st); g.innerHTML = h.length ? h.map(kartuProduk).join('') : '<div style="grid-column:1/-1">' + kosong('search_off', 'Tidak ada hasil', 'Coba kata kunci lain.') + '</div>'; };
  ctx.on('input', '[data-cari="' + idPref + '"]', debounce(function (t) { st.cari = t.value; gambar(); }, 120));
  ctx.on('click', '[data-for="' + idPref + '"]', function (t) { st.tipe = t.getAttribute('data-tipe'); $$('[data-for="' + idPref + '"]', ctx.el).forEach(function (c) { c.classList.toggle('aktif', c === t); }); gambar(); });
}
function cariKarya(id) { var pb = Data.intip('pub.boot', {}) || {}, pm = Data.intip('pub.pameran', {}) || []; return (pm.concat(pb.pameran || [])).filter(function (k) { return k.id === id; })[0]; }

/* Klik global: buka produk, klaim gratis, buka karya */
document.addEventListener('click', function (e) {
  var kl = e.target.closest('[data-klaim]');
  if (kl) { e.preventDefault(); e.stopPropagation(); klaimGratis(kl.getAttribute('data-klaim'), kl); return; }
  if (e.target.closest('a,button,input')) return;
  var bp = e.target.closest('[data-buka-produk]'); if (bp) { location.hash = '#/produk/' + bp.getAttribute('data-buka-produk'); return; }
  var bk = e.target.closest('[data-karya]'); if (bk) { var k = cariKarya(bk.getAttribute('data-karya')); if (k) bukaKarya(k); }
});
function klaimGratis(id, btn) {
  if (!Sesi.token) { simpanLokal.set('edg_lanjut', '#/produk/' + id); Toast('Daftar atau masuk dulu untuk klaim akses gratis.', 'warn'); location.hash = '#/daftar'; return; }
  tombolMuat(btn, true);
  T('gratis.klaim', { product_id: id }).then(function (h) { Toast('Akses terbuka: ' + h.produk.map(function (x) { return x.judul; }).join(', ')); Router.muatUlang(); })
    .catch(function (er) { tombolMuat(btn, false); Toast(er.message, 'err'); });
}

/* ================= LANDING (/explore) ================= */
hal('explore', {
  akses: 'publik', judul: '', kerangka: 'kartu',
  muat: function () { return [['pub.boot', {}]]; },
  render: function (ctx) {
    return Q('pub.boot').then(function (d) {
      if (ctx.basi()) return;
      var s = d.setelan || {}, bag = d.bagian || [], hero = bag.filter(function (b) { return b.tipe === 'hero'; })[0];
      var html = '';
      if (hero) html += '<section class="hero"><div class="wadah hero-grid"><div><span class="label-pill">' + ik('auto_awesome') + esc(s.hero_label || 'Belajar Google Apps Script') + '</span>' +
        '<h1 class="h-xl" style="margin-top:20px">' + judulHL(hero.judul || 'Kuasai Google *Apps Script* dari Nol') + '</h1><p class="sub">' + esc(hero.subjudul || '') + '</p>' +
        '<div class="aksi"><a href="#/katalog" class="btn" data-pf="katalog">Lihat Katalog ' + ik('arrow_forward') + '</a><a href="#/daftar" class="btn outline">' + esc(s.teks_cta || 'Daftar Gratis') + '</a></div></div>' +
        '<div class="hero-visual" aria-hidden="true"><div class="lingkar"></div><div class="foto"><img src="./img/hero.jpg" alt="" width="720" height="720" fetchpriority="high"></div>' +
        '<span class="kubus" style="top:8%;right:22%"></span><span class="kubus" style="bottom:20%;right:2%;width:16px;height:16px"></span>' +
        '<div class="melayang kaca m1"><div class="baris" style="gap:10px"><div class="avatar-tumpuk"><span style="background:#2563EB">R</span><span style="background:#8B7CF6">D</span><span style="background:#10B981">A</span></div><div><b>' + esc(s.stat_peserta || '1.200+') + ' Peserta</b><div class="mut sangat-kecil">Aktif belajar</div></div></div></div>' +
        '<div class="melayang kaca m2"><div class="baris antara" style="gap:16px"><b class="kecil">Progres Belajar</b><span class="sangat-kecil" style="color:var(--ok);font-weight:700">+24%</span></div><div class="bar-mini"><i style="height:40%"></i><i style="height:58%"></i><i style="height:48%"></i><i style="height:75%"></i><i style="height:100%"></i></div></div>' +
        '<div class="melayang kaca m3"><div class="titik3"><i></i><i></i><i></i></div><div class="kode-mini"><span class="k1">function</span> <span class="k2">kirimLaporan</span>() {<br>&nbsp;&nbsp;<span class="k3">// otomatis tiap pagi</span><br>&nbsp;&nbsp;MailApp.<span class="k1">sendEmail</span>(…);<br>}</div></div></div></div>' +
        '<div class="wadah"><div class="strip-stat kaca">' + [['group', s.stat_peserta || '1.200+', 'Peserta'], ['menu_book', (s.stat_kelas || '15') + ' Kelas', 'Materi terstruktur'], ['event', (s.stat_batch || '6') + ' Batch', 'Bootcamp live'], ['star', s.stat_rating || '4,9/5', 'Rating alumni']].map(function (x) { return '<div><span class="ikon-ubin">' + ik(x[0]) + '</span><div><b>' + esc(x[1]) + '</b><span class="mut sangat-kecil">' + esc(x[2]) + '</span></div></div>'; }).join('') + '</div></div></section>';
      bag.forEach(function (b) {
        if (b.tipe === 'katalog') html += '<section class="bagian" id="katalog"><div class="wadah"><div class="bagian-kepala"><div><div class="eyebrow">Katalog Belajar</div><h2 class="h-lg" style="margin-top:6px">' + judulHL(b.judul || 'Pilih Jalur Belajarmu') + '</h2>' + (b.subjudul ? '<p>' + esc(b.subjudul) + '</p>' : '') + '</div></div>' + blokKatalog(d.produk || [], HST.lk = HST.lk || {}, 'lk') + '</div></section>';
        if (b.tipe === 'showcase' && (d.pameran || []).length) html += '<section class="bagian"><div class="wadah"><div class="bagian-kepala"><div><div class="eyebrow">Pameran Karya Member</div><h2 class="h-lg" style="margin-top:6px">' + judulHL(b.judul || 'Aplikasi Nyata Buatan Alumni') + '</h2>' + (b.subjudul ? '<p>' + esc(b.subjudul) + '</p>' : '') + '</div><a href="#/pameran" class="tautan" data-pf="pameran">Lihat semua ' + ik('arrow_forward') + '</a></div><div class="gulir-x">' + d.pameran.map(kartuKarya).join('') + '</div></div></section>';
        if (b.tipe === 'komunitas' && s.grup_wa) html += '<section class="bagian"><div class="wadah"><div class="banner-biru"><div><h2 class="h-md">' + ik('forum') + ' ' + esc(b.judul || s.komunitas_judul || 'Gabung Komunitas WhatsApp EdGas') + '</h2><p>' + esc(b.subjudul || s.komunitas_sub || '') + '</p></div><a class="btn putih" href="' + esc(s.grup_wa) + '" target="_blank" rel="noopener">' + ik('group_add') + 'Gabung Grup WA</a></div></div></section>';
        if (b.tipe === 'testimoni' && (d.testimoni || []).length) html += '<section class="bagian"><div class="wadah"><div class="bagian-kepala tengah"><div class="eyebrow">Testimoni Alumni</div><h2 class="h-lg">' + judulHL(b.judul || 'Kata Mereka') + '</h2></div><div class="grid g3">' + d.testimoni.slice(0, 6).map(kartuTesti).join('') + '</div></div></section>';
        if (b.tipe === 'faq' && (d.faq || []).length) html += '<section class="bagian" id="faq"><div class="wadah" style="max-width:820px"><div class="bagian-kepala tengah"><div class="eyebrow">Panduan & FAQ</div><h2 class="h-lg">' + judulHL(b.judul || 'Pertanyaan yang Sering Diajukan') + '</h2></div>' + akordion(d.faq) + '</div></section>';
        if (b.tipe === 'cta') html += '<section class="bagian"><div class="wadah"><div class="kartu" style="text-align:center;padding:48px 24px"><h2 class="h-lg">' + judulHL(b.judul || 'Mulai belajar hari ini') + '</h2><p class="mut" style="max-width:520px;margin:12px auto 24px">' + esc(b.subjudul || '') + '</p><a href="#/daftar" class="btn" style="min-height:52px;padding:12px 28px">' + esc(s.teks_cta || 'Daftar Gratis') + ' ' + ik('arrow_forward') + '</a></div></div></section>';
      });
      ctx.el.innerHTML = html;
      pasangKatalog(ctx, d.produk || [], 'lk');
    });
  },
  setelah: function (ctx) { if (ctx.q.faq) { var f = $('#faq'); if (f) f.scrollIntoView({ behavior: 'smooth' }); } }
});

/* ================= KATALOG ================= */
hal('katalog', {
  akses: 'publik', judul: 'Katalog', kerangka: 'kartu',
  muat: function () { return [['pub.boot', {}]]; },
  render: function (ctx) {
    return Q('pub.boot').then(function (d) {
      if (ctx.basi()) return;
      var wrap = Sesi.token ? '' : 'wadah';
      ctx.el.innerHTML = '<div class="' + wrap + '" style="' + (Sesi.token ? '' : 'padding-top:32px') + '">' + (Sesi.token ? '' : '<div class="bagian-kepala"><div><div class="eyebrow">Katalog Belajar</div><h1 class="h-lg" style="margin-top:6px">Pilih Jalur Belajarmu</h1><p>Kelas video, bootcamp live, dokumen siap pakai, dan paket hemat.</p></div></div>') +
        blokKatalog(d.produk || [], HST.kt = HST.kt || {}, 'kt') + '</div>';
      pasangKatalog(ctx, d.produk || [], 'kt');
    });
  }
});

/* ================= DETAIL PRODUK ================= */
hal('produk', {
  akses: 'publik', judul: 'Detail Produk', kerangka: 'kartu',
  muat: function (q, params) { return params && params[0] ? [['pub.produk', { id: params[0] }]] : []; },
  render: function (ctx) {
    return Q('pub.produk', { id: ctx.params[0] }).then(function (p) {
      if (ctx.basi()) return;
      ctx.judul(p.judul);
      var bab = '', kurikulum = '';
      if (p.materi.length) kurikulum = '<div class="kartu"><div class="kartu-judul"><h2 class="h-sm">Kurikulum</h2><span class="mut kecil">' + p.materi.length + ' materi · ' + durasi(p.materi.reduce(function (a, m) { return a + m.durasi; }, 0)) + '</span></div><div class="daftar-item">' +
        p.materi.map(function (m, i) { var h = m.bab && m.bab !== bab ? '<div class="bab">' + esc(m.bab) + '</div>' : ''; bab = m.bab || bab; var buka = p.akses === 'dimiliki' || m.pratinjau; return h + '<div class="item">' + ik(buka ? 'play_circle' : 'lock', buka ? 'hl' : 'mut') + '<div class="grow"><div class="tebal kecil">' + (i + 1) + '. ' + esc(m.judul) + '</div><div class="mut sangat-kecil">' + durasi(m.durasi) + (m.pratinjau && p.akses !== 'dimiliki' ? ' · Pratinjau gratis' : '') + '</div></div></div>'; }).join('') + '</div></div>';
      if (p.sesi && p.sesi.length) kurikulum = '<div class="kartu"><div class="kartu-judul"><h2 class="h-sm">Kurikulum Bootcamp</h2>' + (p.batch ? '<span class="badge b-' + esc(p.batch.status) + '">' + esc(p.batch.nama) + ' · ' + p.batch.terisi + '/' + p.batch.kuota + '</span>' : '') + '</div><div class="stepper">' +
        p.sesi.map(function (s) { return '<div class="langkah"><span class="bulat">' + s.pertemuan + '</span><div><div class="tebal">Pertemuan ' + esc(s.pertemuan) + (s.topik ? ' — ' + esc(s.topik) : '') + '</div><div class="mut kecil">' + tgl(s.jadwal) + ' WIB</div></div></div>'; }).join('') + '</div></div>';
      if (p.isi_bundle.length) kurikulum += '<div class="kartu"><h2 class="h-sm" style="margin-bottom:14px">Isi Paket</h2><div class="daftar-item">' + p.isi_bundle.map(function (x) { return '<a class="item klik" href="#/produk/' + esc(x.id) + '"><span class="ikon-ubin sm">' + ik(String(x.ikon || IKON_TIPE[x.type]).split(',')[0]) + '</span><div class="grow"><div class="tebal kecil">' + esc(x.judul) + '</div><div class="mut sangat-kecil">' + esc(TIPE[x.type]) + '</div></div>' + ik('check_circle', 'hl fill') + '</a>'; }).join('') + '</div></div>';
      var kartuHarga = '<div class="kartu" style="position:sticky;top:calc(var(--top) + 16px)"><div class="mut kecil">Harga</div><div class="h-lg" style="margin:4px 0 16px">' + (p.akses === 'dimiliki' ? 'Milik Anda' : rp(p.harga)) + '</div>' + tombolProduk(p, 'blok') +
        '<ul class="kol mut kecil" style="list-style:none;padding:0;margin:18px 0 0;gap:10px">' + ['Akses seumur hidup', p.type === 'bootcamp' ? 'Sertifikat setelah submit karya' : 'Progres & catatan pribadi', 'Komunitas WhatsApp'].map(function (x) { return '<li class="baris" style="gap:8px">' + ik('check_circle', 'hl') + esc(x) + '</li>'; }).join('') + '</ul>' +
        (p.akses === 'beli' ? '<div class="info-biru" style="margin-top:16px">' + ik('info') + '<span>Setelah bayar di Lynk, token dikirim lewat WhatsApp. Tukarkan di menu <b>Redeem</b>.</span></div>' : '') + '</div>';
      ctx.el.innerHTML = '<div class="' + (Sesi.token ? '' : 'wadah') + '" style="' + (Sesi.token ? '' : 'padding-top:24px') + '"><a href="#/katalog" class="tautan" style="margin-bottom:16px">' + ik('arrow_back') + 'Katalog</a>' +
        '<div class="pemutar" style="margin-top:12px"><div class="kol" style="gap:20px"><div class="kartu produk" style="height:auto">' + thumb(p) + '</div>' +
        '<div><div class="baris bungkus" style="gap:8px;margin-bottom:10px"><span class="badge">' + esc(TIPE[p.type]) + '</span><span class="badge ' + (p.level === 'ekspres' ? 'b-ekspres' : '') + '">' + esc(p.level === 'ekspres' ? 'Jalur Ekspres' : 'Pemula') + '</span></div><h1 class="h-lg">' + esc(p.judul) + '</h1><p class="mut" style="margin-top:10px;white-space:pre-line">' + esc(p.deskripsi || '') + '</p></div>' +
        kurikulum + '</div><div class="samping">' + kartuHarga + '</div></div></div>';
    });
  }
});

/* ================= PAMERAN KARYA ================= */
hal('pameran', {
  akses: 'publik', judul: 'Pameran Karya', kerangka: 'kartu',
  muat: function () { return [['pub.pameran', {}]]; },
  render: function (ctx) {
    return Q('pub.pameran').then(function (list) {
      if (ctx.basi()) return;
      var st = HST.pm = HST.pm || {}, batch = []; list.forEach(function (k) { if (k.batch && batch.indexOf(k.batch) === -1) batch.push(k.batch); });
      var gambar = function () { var h = list.filter(function (k) { return !st.b || k.batch === st.b; }); return h.length ? '<div class="grid g3">' + h.map(kartuKarya).join('') + '</div>' : kosong('collections', 'Belum ada karya tayang', 'Karya alumni akan tampil di sini setelah dimoderasi.'); };
      ctx.el.innerHTML = '<div class="' + (Sesi.token ? '' : 'wadah') + '" style="' + (Sesi.token ? '' : 'padding-top:32px') + '"><div class="bagian-kepala"><div><div class="eyebrow">Pameran Karya Member</div><h1 class="h-lg" style="margin-top:6px">Aplikasi Nyata Buatan Alumni</h1><p>Web app Google Apps Script hasil bootcamp EdGas.</p></div>' +
        (batch.length > 1 ? '<div class="chips"><button class="chip ' + (!st.b ? 'aktif' : '') + '" data-b="">Semua</button>' + batch.map(function (b) { return '<button class="chip ' + (st.b === b ? 'aktif' : '') + '" data-b="' + esc(b) + '">' + esc(b) + '</button>'; }).join('') + '</div>' : '') + '</div><div id="gridKarya">' + gambar() + '</div></div>';
      ctx.on('click', '[data-b]', function (t) { st.b = t.getAttribute('data-b'); $$('[data-b]', ctx.el).forEach(function (c) { c.classList.toggle('aktif', c === t); }); $('#gridKarya', ctx.el).innerHTML = gambar(); });
    });
  }
});

/* ================= LOGIN & DAFTAR ================= */
function panelAuth(isi) {
  return '<div class="auth"><div class="auth-kiri">' + logoHTML().replace('class="logo"', 'class="logo" style="color:#fff"').replace('<b>', '<b style="color:#fff">').replace('<small>', '<small style="color:rgba(255,255,255,.8)">') +
    '<div class="ilus"><div class="ilus-kartu"><div class="baris">' + '<span class="ikon-ubin" style="background:rgba(255,255,255,.2);color:#fff">' + ik('table_chart') + '</span><div><b>Laporan_Otomatis.gs</b><div style="opacity:.8;font-size:13px">Berjalan tiap pagi · 07.00</div></div>' + ik('check_circle', 'fill') + '</div><div class="grid-sel">' + new Array(17).join('<i></i>') + '</div></div></div>' +
    '<div style="position:relative;z-index:1"><h2 class="h-lg" style="color:#fff">Otomasi kerjamu,<br>sedikit demi sedikit.</h2><p style="opacity:.85;margin-top:10px">Belajar Google Apps Script dari nol bersama ribuan pemula lainnya.</p></div></div>' +
    '<div class="auth-kanan"><div class="auth-form"><div style="margin-bottom:24px" class="baris antara">' + logoHTML() + '<button class="bulat-btn" data-ganti-tema aria-label="Ganti tema">' + ik('dark_mode') + '</button></div>' + isi + '</div></div></div>';
}
var GSI = {
  muat: function () { return window.google && google.accounts ? Promise.resolve() : muatSkrip('https://accounts.google.com/gsi/client'); },
  pasang: function (el, mode, ambilHp) {
    var cid = (Data.intip('pub.boot', {}) || {}).google_client_id;
    if (!cid || DEMO) { el.innerHTML = '<button type="button" class="btn outline blok" data-google-demo>' + '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Lanjut dengan Google</button>';
      el.onclick = function () { Toast(DEMO ? 'Login Google aktif setelah backend & GOOGLE_CLIENT_ID dipasang.' : 'Login Google belum diaktifkan admin (GOOGLE_CLIENT_ID).', 'warn'); }; return; }
    GSI.muat().then(function () {
      google.accounts.id.initialize({ client_id: cid, callback: function (r) {
        var p = { credential: r.credential, mode: mode };
        if (mode === 'daftar') { p.nomor_hp = ambilHp(); if (!/^(\+?62|0)8\d{7,12}$/.test(String(p.nomor_hp).replace(/[\s-]/g, ''))) { Toast('Isi nomor HP dulu, lalu tekan tombol Google lagi.', 'warn'); var f = $('[name=nomor_hp]'); if (f) f.focus(); return; } }
        Sesi.masuk('auth.google', p).then(setelahMasuk).catch(function (er) { Toast(er.message, 'err', 5000); });
      } });
      google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', width: Math.min(400, el.offsetWidth || 360), text: mode === 'daftar' ? 'signup_with' : 'continue_with', shape: 'pill', locale: 'id' });
    }).catch(function () { el.innerHTML = '<p class="mut kecil">Tombol Google tidak dapat dimuat.</p>'; });
  }
};
function setelahMasuk(d) {
  Toast('Selamat datang, ' + d.me.nama.split(' ')[0] + ' 👋');
  var lanjut = simpanLokal.get('edg_lanjut', ''); simpanLokal.del('edg_lanjut');
  Shell.tipe = '';
  location.hash = lanjut && lanjut.indexOf('login') === -1 && lanjut.indexOf('daftar') === -1 ? lanjut : '#/beranda';
  Router.tampilkan();
}
hal('login', {
  akses: 'tamu', layout: 'auth', judul: 'Masuk', kerangka: 'auth',
  render: function (ctx) {
    ctx.el.innerHTML = panelAuth('<h1 class="h-lg">Masuk</h1><p class="mut" style="margin:6px 0 24px">Lanjutkan belajar Google Apps Script.</p>' +
      '<div class="kol"><div id="gsi"></div><div class="pemisah">atau</div>' +
      '<form class="kol" id="fLogin" novalidate><div class="field"><label for="lEmail">Email</label><input class="input" id="lEmail" name="email" type="email" autocomplete="email" required placeholder="nama@email.com"></div>' +
      '<div class="field"><label for="lPin">PIN 6 digit</label><input class="input pin" id="lPin" name="pin" type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" autocomplete="current-password" required placeholder="••••••"></div>' +
      '<button class="btn blok" type="submit" style="min-height:50px">Masuk</button></form>' +
      '<div class="info-biru">' + ik('info') + '<span>Gunakan email yang sama dengan pembelian di Lynk agar token bisa diredeem.</span></div>' +
      '<p class="kecil" style="text-align:center">Belum punya akun? <a href="#/daftar" class="tebal">Daftar</a> · <a href="#/explore">Beranda</a></p>' +
      (DEMO ? '<div class="kartu datar rapat" style="background:var(--warn-s);border-color:transparent"><div class="tebal kecil" style="margin-bottom:8px">' + ik('science') + ' Akun demo (PIN 123456)</div><div class="baris bungkus" style="gap:6px">' + DemoServer.akun.map(function (a) { return '<button type="button" class="btn xs outline" data-demo="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div><button type="button" class="tautan" style="margin-top:8px;font-size:12px" data-demo-reset>Reset data demo</button></div>' : '') + '</div>');
    ctx.on('click', '[data-demo]', function (t) { $('#lEmail').value = t.getAttribute('data-demo'); $('#lPin').value = '123456'; $('#fLogin').requestSubmit(); });
    ctx.on('click', '[data-demo-reset]', function () { DemoServer.reset(); });
    ctx.on('submit', '#fLogin', function (f, e) {
      e.preventDefault(); var d = dataForm(f), b = $('button[type=submit]', f);
      if (!/^\d{6}$/.test(d.pin)) return tampilGalat(f, { fields: { pin: 'PIN harus 6 digit angka.' } });
      tombolMuat(b, true);
      Sesi.masuk('auth.login', d).then(setelahMasuk).catch(function (er) { tombolMuat(b, false); tampilGalat(f, er); if (er.code === 'LOCKED') Toast(er.message, 'err', 5000); });
    });
  },
  setelah: function () { GSI.pasang($('#gsi'), 'login'); API.hangatkan('masuk'); }
});
hal('daftar', {
  akses: 'tamu', layout: 'auth', judul: 'Daftar', kerangka: 'auth',
  render: function (ctx) {
    ctx.el.innerHTML = panelAuth('<h1 class="h-lg">Buat Akun</h1><p class="mut" style="margin:6px 0 24px">Gratis. Akses katalog, kelas gratis, dan redeem token.</p>' +
      '<form class="kol" id="fDaftar" novalidate>' +
      '<div class="field"><label for="dNama">Nama lengkap</label><input class="input" id="dNama" name="nama" autocomplete="name" required placeholder="Rina Pratiwi"></div>' +
      '<div class="field"><label for="dEmail">Email</label><input class="input" id="dEmail" name="email" type="email" autocomplete="email" required placeholder="nama@email.com"><span class="bantu">Pakai email yang sama dengan pembelian Lynk.</span></div>' +
      '<div class="field"><label for="dHp">Nomor HP (WhatsApp)</label><input class="input" id="dHp" name="nomor_hp" type="tel" inputmode="tel" autocomplete="tel" required placeholder="081234567890"></div>' +
      '<div class="field"><label for="dPin">PIN 6 digit</label><input class="input pin" id="dPin" name="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required placeholder="••••••"><span class="bantu">PIN dipakai untuk masuk. Jangan bagikan ke siapa pun.</span></div>' +
      '<button class="btn blok" type="submit" style="min-height:50px">Daftar</button></form>' +
      '<div class="kol" style="margin-top:16px"><div class="pemisah">atau daftar cepat</div><div id="gsi"></div><p class="mut sangat-kecil" style="text-align:center">Isi nomor HP di atas sebelum memakai Google.</p>' +
      '<p class="kecil" style="text-align:center">Sudah punya akun? <a href="#/login" class="tebal">Masuk</a></p></div>');
    ctx.on('submit', '#fDaftar', function (f, e) {
      e.preventDefault(); var d = dataForm(f), b = $('button[type=submit]', f), fl = {};
      if (!d.nama.trim()) fl.nama = 'Nama wajib diisi.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) fl.email = 'Email tidak valid.';
      if (!/^(\+?62|0)8\d{7,12}$/.test(d.nomor_hp.replace(/[\s-]/g, ''))) fl.nomor_hp = 'Nomor HP tidak valid (contoh 081234567890).';
      if (!/^\d{6}$/.test(d.pin)) fl.pin = 'PIN harus 6 digit angka.';
      if (Object.keys(fl).length) return tampilGalat(f, { fields: fl });
      tombolMuat(b, true);
      Sesi.masuk('auth.daftar', d).then(setelahMasuk).catch(function (er) { tombolMuat(b, false); tampilGalat(f, er); });
    });
  },
  setelah: function () { GSI.pasang($('#gsi'), 'daftar', function () { return ($('#dHp') || {}).value || ''; }); API.hangatkan('masuk'); }
});

/* ================= BERANDA MEMBER ================= */
hal('beranda', {
  akses: 'member', judul: 'Beranda', kerangka: 'kartu',
  muat: function () { return [['auth.boot', {}], ['pub.boot', {}]]; },
  render: function (ctx) {
    return Promise.all([Q('auth.boot'), Q('pub.boot')]).then(function (h) {
      if (ctx.basi()) return;
      var b = h[0], pb = h[1], me = b.me, st = b.stat, s = pb.setelan || {}, ditutup = simpanLokal.get('edg_tutup', {});
      var umum = (b.pengumuman || []).filter(function (a) { return !ditutup[a.id]; })[0];
      var milik = (pb.produk || []).filter(function (p) { return p.akses === 'dimiliki' && p.type !== 'bundle'; }).length;
      var html = (umum ? '<div class="kartu rapat baris" data-umum="' + esc(umum.id) + '" style="background:var(--pri-s);border-color:color-mix(in srgb,var(--pri) 25%,transparent);box-shadow:none;margin-bottom:20px"><span class="ikon-ubin sm" style="background:var(--pri);color:#fff">' + ik('campaign') + '</span><div class="grow"><b>' + esc(umum.judul) + '</b> <span class="mut">' + esc(umum.isi || '') + '</span>' + (umum.link ? ' <a href="' + esc(umum.link) + '" class="tebal">Lihat</a>' : '') + '</div>' + (umum.bisa_ditutup ? '<button class="btn ghost sm ikon" data-tutup-umum aria-label="Tutup">' + ik('close') + '</button>' : '') + '</div>' : '');
      html += '<div class="kol-utama" style="align-items:stretch"><div class="sapa"><div class="grow" style="position:relative;z-index:1"><div class="baris bungkus" style="gap:8px">' + (b.badge.full_akses ? '<span class="badge putih">Full Akses</span>' : '<span class="badge putih">Member</span>') + (b.badge.profil_lengkap ? '<span class="badge putih">' + ik('verified') + 'Profil Lengkap</span>' : '') + '</div>' +
        '<h2>Halo, ' + esc(me.nama.split(' ')[0]) + ' 👋</h2><p>' + (b.lanjut ? 'Siap melanjutkan belajar hari ini? Sedikit demi sedikit, otomasi kerjamu makin rapi.' : 'Mulai perjalanan Apps Script-mu. Pilih kelas atau tukarkan token pembelian.') + '</p>' +
        '<div class="aksi"><a href="#/kelas" class="btn putih" data-pf="kelas">Kelas Saya</a><a href="#/katalog" class="btn kaca" data-pf="katalog">Lihat Katalog</a></div></div><div class="ilus-sapa">' + ik('code_blocks') + '</div></div>' +
        '<div class="stat-kol"><a href="#/kelas" class="kartu rapat klik stat" style="color:inherit"><span class="ikon-ubin">' + ik('inventory_2') + '</span><div class="grow"><span class="mut kecil">Produk aktif</span><b>' + st.produk_aktif + '</b></div>' + ik('chevron_right', 'mut') + '</a>' +
        '<a href="#/bootcamp" class="kartu rapat klik stat" style="color:inherit"><span class="ikon-ubin lav">' + ik('rocket_launch') + '</span><div class="grow"><span class="mut kecil">Bootcamp</span><div class="tebal">' + (st.bootcamp ? esc(st.bootcamp.nama) : 'Belum ikut') + '</div>' + (st.bootcamp ? '<span class="mut sangat-kecil">Hadir ' + st.bootcamp.hadir + '/' + st.bootcamp.total + '</span>' : '') + '</div>' + (st.bootcamp ? cincin(st.bootcamp.persen) : '') + '</a>' +
        '<a href="#/redeem" class="kartu rapat klik stat" style="color:inherit"><span class="ikon-ubin kuning">' + ik('receipt_long') + '</span><div class="grow"><span class="mut kecil">Pesanan menunggu</span><b>' + st.pesanan_menunggu + '</b>' + (st.belum_redeem ? '<span class="badge b-beli">' + st.belum_redeem + ' belum diredeem</span>' : '') + '</div>' + (st.pesanan_menunggu ? '' : '<span class="badge b-aktif">Aman</span>') + '</a></div></div>';
      html += '<div class="sp-24"></div><div class="kol-utama"><div class="kol" style="gap:20px">';
      if (b.lanjut) html += '<div class="kartu"><div class="kartu-judul"><h3 class="h-sm baris" style="gap:8px">' + ik('play_circle', 'hl') + 'Lanjutkan belajar</h3><span class="badge">' + b.lanjut.persen_kelas + '% selesai</span></div><div class="item" style="background:var(--sur2)"><div class="grow"><div class="tebal terpotong">' + b.lanjut.urutan + '. ' + esc(b.lanjut.judul) + '</div><div class="mut kecil">' + esc(b.lanjut.produk) + ' · ' + durasi(b.lanjut.last_sec) + '</div><div class="bar" style="margin-top:10px"><i style="width:' + b.lanjut.persen_kelas + '%"></i></div></div><a class="btn" href="#/belajar/' + esc(b.lanjut.product_id) + '/' + esc(b.lanjut.lesson_id) + '" data-pf="kelas">Lanjut</a></div></div>';
      else if (!milik) html += '<div class="kartu baris" style="gap:16px"><div class="ilus-ubin" style="width:72px;height:72px;margin:0">' + ik('confirmation_number') + '</div><div class="grow"><h3 class="h-sm">Redeem token pertama Anda</h3><p class="mut kecil">Token ada di pesan WhatsApp dari Lynk setelah pembayaran.</p></div><a href="#/redeem" class="btn">Redeem</a></div>';
      html += '<div><div class="bagian-kepala" style="margin-bottom:14px"><h2 class="h-md">Katalog</h2><a href="#/katalog" class="tautan" data-pf="katalog">Semua produk ' + ik('arrow_forward') + '</a></div><div class="grid g2">' + (pb.produk || []).filter(function (p) { return p.featured || p.akses === 'dimiliki'; }).slice(0, 4).map(kartuProduk).join('') + '</div></div>';
      if ((pb.pameran || []).length) html += '<div><div class="bagian-kepala" style="margin-bottom:14px"><h2 class="h-md">Pameran Karya Member</h2><a href="#/pameran" class="tautan" data-pf="pameran">Jelajahi ' + ik('arrow_forward') + '</a></div><div class="gulir-x">' + pb.pameran.map(kartuKarya).join('') + '</div></div>';
      html += '</div><div class="kol" style="gap:20px"><div class="kartu"><h3 class="h-sm" style="margin-bottom:14px">Akses Cepat</h3><div class="akses-cepat">' + (b.akses_cepat || []).map(function (a) { var luar = /^https?:/.test(a.url); return '<a href="' + esc(a.url || '#') + '"' + (luar ? ' target="_blank" rel="noopener"' : '') + ' data-pf="' + esc(String(a.url || '').replace(/^#\//, '').split('?')[0]) + '"><span class="ikon-ubin sm">' + ik(a.ikon || 'link') + '</span>' + esc(a.label) + '</a>'; }).join('') + '</div></div>' +
        '<div class="kartu rapat baris">' + avatar(me) + '<div class="grow"><div class="tebal terpotong">' + esc(me.nama) + '</div><div class="mut kecil terpotong">' + esc(me.email) + '</div></div><a href="#/profil" class="btn outline sm" data-pf="profil">Profil</a></div>' +
        (s.grup_wa ? '<div class="banner-biru" style="padding:22px;flex-direction:column;align-items:flex-start"><div><h3 class="h-sm">' + ik('forum') + ' Komunitas WhatsApp</h3><p class="kecil">' + esc(s.komunitas_sub || 'Diskusi & tanya jawab bareng mentor.') + '</p></div><a class="btn putih sm" href="' + esc(s.grup_wa) + '" target="_blank" rel="noopener">Gabung</a></div>' : '') +
        ((pb.testimoni || []).length ? '<div><h3 class="h-sm" style="margin-bottom:12px">Kata Member</h3>' + kartuTesti(pb.testimoni[0]) + '</div>' : '') + '</div></div>';
      ctx.el.innerHTML = html;
      ctx.on('click', '[data-tutup-umum]', function (t) { var bar = t.closest('[data-umum]'), dd = simpanLokal.get('edg_tutup', {}); dd[bar.getAttribute('data-umum')] = 1; simpanLokal.set('edg_tutup', dd); bar.remove(); Shell.perbaruiPengguna(); });
    });
  },
  setelah: function () {
    var menu = ['kelas', 'bootcamp', 'redeem', 'skill'];
    Data.prefetch(menu.reduce(function (a, m) { var d = Halaman[m]; return d && d.muat ? a.concat(d.muat({}, [])) : a; }, []));
  }
});

/* ================= KELAS SAYA ================= */
hal('kelas', {
  akses: 'member', judul: 'Kelas Saya', kerangka: 'kartu',
  muat: function () { return [['kelas.saya', {}]]; },
  render: function (ctx) {
    return Q('kelas.saya').then(function (list) {
      if (ctx.basi()) return;
      var st = HST.kelas = HST.kelas || { f: 'semua' };
      var gambar = function () {
        var h = list.filter(function (k) { return st.f === 'semua' || k.level === st.f; });
        if (!list.length) return kosong('school', 'Belum ada kelas', 'Redeem token pembelian atau klaim kelas gratis untuk mulai belajar.', '<div class="baris" style="justify-content:center"><a href="#/redeem" class="btn">' + ik('redeem') + 'Redeem</a><a href="#/katalog" class="btn outline">Katalog</a></div>');
        if (!h.length) return kosong('filter_alt_off', 'Tidak ada kelas di filter ini', '');
        return '<div class="grid g3">' + h.map(function (k) {
          return '<article class="kartu produk klik" data-href="#/belajar/' + esc(k.id) + '">' + thumb({ ikon: k.ikon, type: 'kelas', level: k.level, thumbnail_url: k.thumbnail_url }, false) +
            '<div class="isi">' + (k.level === 'ekspres' ? '<span class="badge b-ekspres" style="align-self:flex-start">' + ik('bolt') + 'Ekspres</span>' : '<span class="badge" style="align-self:flex-start">Pemula</span>') + '<h3>' + esc(k.judul) + '</h3>' +
            '<div class="baris antara kecil"><span class="mut">' + k.selesai + '/' + k.total + ' materi</span><b class="hl">' + k.persen + '%</b></div><div class="bar"><i style="width:' + k.persen + '%"></i></div>' +
            '<div class="bawah"><a class="btn blok sm" href="#/belajar/' + esc(k.id) + '">' + ik(k.persen ? 'play_arrow' : 'play_circle') + (k.persen ? 'Lanjutkan' : 'Mulai') + '</a></div></div></article>';
        }).join('') + '</div>';
      };
      ctx.el.innerHTML = '<div class="baris antara bungkus" style="margin-bottom:18px"><div class="chips">' + [['semua', 'Semua'], ['pemula', 'Pemula'], ['ekspres', 'Ekspres']].map(function (c) { return '<button class="chip ' + (st.f === c[0] ? 'aktif' : '') + '" data-f="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div><a href="#/katalog" class="tautan">' + ik('add') + 'Tambah kelas</a></div><div id="listKelas">' + gambar() + '</div>';
      ctx.on('click', '[data-f]', function (t) { st.f = t.getAttribute('data-f'); $$('[data-f]', ctx.el).forEach(function (c) { c.classList.toggle('aktif', c === t); }); $('#listKelas', ctx.el).innerHTML = gambar(); });
      ctx.on('click', '[data-href]', function (t, e) { if (!e.target.closest('a')) location.hash = t.getAttribute('data-href'); });
    });
  }
});

/* ================= PEMUTAR KELAS ================= */
var Pemutar = {
  p: null, timer: null, info: null, simpanTerakhir: 0, posisiTersimpan: -1, selesaiToast: false,
  yt: function () {
    if (window.YT && YT.Player) return Promise.resolve();
    if (!this._yt) this._yt = new Promise(function (ok) { window.onYouTubeIframeAPIReady = ok; muatSkrip('https://www.youtube.com/iframe_api').catch(function () { }); });
    return this._yt;
  },
  pasang: function (elId, info) {
    var self = this; this.lepas(); this.info = info; this.selesaiToast = info.selesai; this.posisiTersimpan = info.mulai;
    this.yt().then(function () {
      if (self.info !== info || !document.getElementById(elId)) return;
      self.p = new YT.Player(elId, { videoId: info.youtube_id, playerVars: { start: Math.floor(info.mulai || 0), rel: 0, modestbranding: 1, playsinline: 1 },
        events: { onStateChange: function (e) { if (e.data === 2 || e.data === 0) self.simpanSekarang(e.data === 0); } } });
      self.timer = setInterval(function () { self.tik(); }, 5000);
    });
  },
  posisi: function () { try { var c = this.p.getCurrentTime(), d = this.p.getDuration(); return { c: c || 0, d: d || this.info.durasi || 0 }; } catch (e) { return null; } },
  tik: function () {
    if (!this.p || !this.p.getPlayerState) return;
    var main = this.p.getPlayerState() === 1; if (!main) return;
    Idle.terakhir = 0; Idle.aktif();                                  // menonton = aktivitas sesi
    var pos = this.posisi(); if (!pos || !pos.d) return;
    var persen = pos.c / pos.d * 100;
    if (persen >= 90 && !this.selesaiToast) { this.selesaiToast = true; this.simpanSekarang(true); return; }
    if (Date.now() - this.simpanTerakhir > 20000) this.simpanSekarang();
  },
  simpanSekarang: function (akhir) {
    if (!this.p || !this.info || !Sesi.token || !this.info.boleh) return;
    var pos = this.posisi(); if (!pos) return;
    if (Math.abs(pos.c - this.posisiTersimpan) < 3 && !akhir) return;
    var info = this.info, persen = pos.d ? Math.round(pos.c / pos.d * 100) : 0; if (akhir) persen = Math.max(persen, 90);
    this.simpanTerakhir = Date.now(); this.posisiTersimpan = pos.c;
    T('progres.simpan', { lesson_id: info.lesson_id, persen: persen, last_sec: Math.round(pos.c) }, { diam: true, hanya: ['kelas.', 'auth.boot'] }).then(function (r) {
      if (r.baru_selesai) { Toast('Materi selesai ✓'); var it = $('[data-lesson="' + info.lesson_id + '"] .ms'); if (it) { it.textContent = 'check_circle'; it.className = 'ms selesai'; } var bt = $('#btnSelesai'); if (bt) { bt.innerHTML = ik('check_circle', 'fill') + 'Sudah selesai'; bt.classList.add('soft'); } }
    }).catch(function () { });
  },
  lepas: function () { if (this.p) { this.simpanSekarang(); try { this.p.destroy(); } catch (e) { } } clearInterval(this.timer); this.p = null; this.info = null; }
};
window.addEventListener('pagehide', function () { Pemutar.simpanSekarang(); });
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') Pemutar.simpanSekarang(); });

hal('belajar', {
  akses: 'member', tanpaSegarDiam: true, judul: 'Ruang Belajar', judulHP: true, kerangka: 'kartu',
  muat: function (q, params) { return params && params[0] ? [['kelas.buka', { product_id: params[0] }]] : []; },
  render: function (ctx) {
    var pid = ctx.params[0];
    return Q('kelas.buka', { product_id: pid }).then(function (k) {
      if (ctx.basi()) return;
      ctx.judul(k.judul);
      if (!k.materi.length) { ctx.el.innerHTML = kosong('video_library', 'Materi segera hadir', 'Admin sedang menyiapkan video untuk kelas ini.', '<a href="#/kelas" class="btn outline">Kembali</a>'); return; }
      var lid = ctx.params[1] || k.terakhir || k.materi[0].id, idx = Math.max(0, k.materi.findIndex(function (m) { return m.id === lid; })), m = k.materi[idx];
      var pr = k.progres[m.id] || {}, selesai = k.materi.filter(function (x) { return k.progres[x.id] && k.progres[x.id].selesai; }).length, persenKelas = Math.round(selesai * 100 / k.materi.length);
      var mulai = pr.last_sec && pr.last_sec < (m.durasi || 1e9) - 15 ? pr.last_sec : 0;
      var sebelum = k.materi[idx - 1], sesudah = k.materi[idx + 1], cat = k.catatan[m.id] || {}, bab = '';
      var daftar = '<div class="daftar-item">' + k.materi.map(function (x, i) {
        var p = k.progres[x.id] || {}, akt = x.id === m.id, h = x.bab && x.bab !== bab ? '<div class="bab">' + esc(x.bab) + '</div>' : ''; bab = x.bab || bab;
        var bisa = k.boleh || x.pratinjau;
        return h + '<a class="item klik materi-item ' + (akt ? 'aktif' : '') + '" data-lesson="' + esc(x.id) + '" href="#/belajar/' + esc(pid) + '/' + esc(x.id) + '">' + ik(!bisa ? 'lock' : p.selesai ? 'check_circle' : akt ? 'play_circle' : 'radio_button_unchecked', !bisa ? 'belum' : p.selesai ? 'selesai' : akt ? 'hl fill' : 'belum') + '<div class="grow"><div class="kecil ' + (akt ? 'tebal hl' : 'tebal') + '">' + (i + 1) + '. ' + esc(x.judul) + '</div><div class="mut sangat-kecil">' + durasi(x.durasi) + (akt ? ' · Sedang diputar' : p.persen && !p.selesai ? ' · ' + p.persen + '%' : '') + '</div></div></a>';
      }).join('') + '</div>';
      var bisaPutar = k.boleh || m.pratinjau;
      ctx.el.innerHTML = '<div class="baris antara" style="margin-bottom:14px"><a href="#/kelas" class="tautan">' + ik('arrow_back') + 'Kelas Saya</a><span class="badge">' + persenKelas + '% selesai</span></div>' +
        '<div class="pemutar"><div class="kol" style="gap:16px"><div class="video">' + (bisaPutar && m.youtube_id ? '<div id="yt"></div>' : '<div class="kunci"><div>' + ik('lock', 'fill') + '<h3 style="margin:10px 0 6px">Materi terkunci</h3><p style="opacity:.85;margin-bottom:16px">Beli kelas ini lalu redeem token untuk membuka semua materi.</p>' + (k.link_beli ? '<a class="btn putih" href="' + esc(k.link_beli) + '" target="_blank" rel="noopener">Beli di Lynk</a>' : '') + '</div></div>') + '</div>' +
        '<div><h2 class="h-md">' + (idx + 1) + '. ' + esc(m.judul) + '</h2>' + (mulai ? '<p class="mut kecil baris" style="gap:6px;margin-top:6px">' + ik('history') + 'Dilanjutkan dari ' + durasi(mulai) + '</p>' : '') + '</div>' +
        (k.boleh ? '<div class="baris"><button class="btn grow ' + (pr.selesai ? 'soft' : '') + '" id="btnSelesai" data-aksi="selesai">' + ik('check_circle', pr.selesai ? 'fill' : '') + (pr.selesai ? 'Sudah selesai' : 'Tandai selesai') + '</button>' +
        (sebelum ? '<a class="btn outline ikon" href="#/belajar/' + esc(pid) + '/' + esc(sebelum.id) + '" aria-label="Materi sebelumnya">' + ik('chevron_left') + '</a>' : '') + (sesudah ? '<a class="btn outline ikon" href="#/belajar/' + esc(pid) + '/' + esc(sesudah.id) + '" aria-label="Materi berikutnya">' + ik('chevron_right') + '</a>' : '') + '</div>' : '') +
        (k.boleh ? '<div class="kartu"><div class="kartu-judul"><h3 class="h-sm baris" style="gap:8px">' + ik('edit_note', 'hl') + 'Catatan pribadi</h3><span class="mut sangat-kecil" id="statusCatatan">' + (cat.t ? 'Tersimpan ' + tgl(cat.t) : 'Hanya Anda yang bisa melihat') + '</span></div><textarea class="textarea" id="isiCatatan" placeholder="Tulis poin penting, potongan kode, atau pertanyaan…" style="min-height:140px">' + esc(cat.isi || '') + '</textarea><div class="baris" style="justify-content:flex-end;margin-top:10px"><button class="btn sm" data-aksi="catatan">' + ik('save') + 'Simpan</button></div></div>' : '') +
        '</div><div class="samping kartu"><h3 class="h-sm" style="margin-bottom:8px">Materi (' + selesai + '/' + k.materi.length + ')</h3>' + daftar + '</div></div>';
      var simpanCatatan = function (btn) {
        var isi = $('#isiCatatan', ctx.el).value; tombolMuat(btn, true);
        T('catatan.simpan', { lesson_id: m.id, isi: isi }, { diam: true, hanya: ['kelas.buka'] }).then(function (r) { tombolMuat(btn, false); $('#statusCatatan', ctx.el).textContent = 'Tersimpan ' + tgl(r.t); var e = Data.intip('kelas.buka', { product_id: pid }); if (e) e.catatan[m.id] = { isi: isi, t: r.t }; Toast('Catatan tersimpan'); })
          .catch(function (er) { tombolMuat(btn, false); Toast(er.message, 'err'); });
      };
      ctx.aksi({
        catatan: function (b) { simpanCatatan(b); },
        selesai: function (b) {
          var jadi = !pr.selesai, pos = Pemutar.posisi();
          tombolMuat(b, true);
          T('progres.simpan', { lesson_id: m.id, persen: jadi ? 100 : (pr.persen || 0), last_sec: pos ? Math.round(pos.c) : (pr.last_sec || 0), selesai: jadi, manual: true }, { hanya: ['kelas.', 'auth.boot'] })
            .then(function () { Toast(jadi ? 'Materi ditandai selesai ✓' : 'Tanda selesai dibatalkan'); if (jadi && sesudah) location.hash = '#/belajar/' + pid + '/' + sesudah.id; else Router.muatUlang(); })
            .catch(function (er) { tombolMuat(b, false); Toast(er.message, 'err'); });
        }
      });
      ctx.on('keydown', '#isiCatatan', function (t, e) { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); simpanCatatan($('[data-aksi=catatan]', ctx.el)); } });
      ctx._info = bisaPutar && m.youtube_id ? { youtube_id: m.youtube_id, mulai: mulai, durasi: m.durasi, lesson_id: m.id, selesai: !!pr.selesai, boleh: k.boleh } : null;
      Data.prefetch(sesudah ? [] : []);
    });
  },
  setelah: function (ctx) {
    if (ctx._info) {
      var sama = Pemutar.info && Pemutar.info.lesson_id === ctx._info.lesson_id;
      if (sama && Pemutar.posisiTersimpan > 0) ctx._info.mulai = Pemutar.posisiTersimpan;   // render ulang: lanjut dari posisi terakhir
      Pemutar.pasang('yt', ctx._info);
    } else Pemutar.lepas();
    var a = $('.materi-item.aktif'); if (a && window.innerWidth > 1100) a.scrollIntoView({ block: 'nearest' });
  }
});

/* ================= REDEEM ================= */
function hitungMundur(el, sampai) {
  var f = function () { var s = Math.max(0, Math.round((sampai - Date.now()) / 1000)); if (!document.body.contains(el)) return; el.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); if (s > 0) setTimeout(f, 1000); else Router.muatUlang(); };
  f();
}
hal('redeem', {
  akses: 'member', judul: 'Redeem Token', kerangka: 'kartu',
  muat: function () { return [['redeem.info', {}]]; },
  render: function (ctx) {
    return Q('redeem.info').then(function (d) {
      if (ctx.basi()) return;
      var s = Shell.set(), kunci = d.terkunci_sampai && d.terkunci_sampai > Date.now();
      ctx.el.innerHTML = '<div class="kol-utama"><div class="kartu"><div class="ilus-ubin" style="margin:4px 0 16px">' + ik('confirmation_number') + '</div><h2 class="h-md">Tukarkan token akses</h2><p class="mut" style="margin:6px 0 20px">Masukkan token dari pesan WhatsApp Lynk untuk membuka kelas, bootcamp, atau dokumen.</p>' +
        (kunci ? '<div class="info-kuning" style="margin-bottom:16px">' + ik('lock_clock') + '<div class="grow"><b>Redeem dikunci sementara</b><div>Coba lagi dalam <b id="mundur">--:--</b> karena 5 kali salah.</div></div>' + (s.cs_wa ? '<a class="btn sm" href="' + waLink(s.cs_wa, 'Halo admin, redeem saya terkunci. Email: ' + d.email) + '" target="_blank" rel="noopener">Hubungi Admin</a>' : '') + '</div>' : '') +
        '<form class="kol" id="fRedeem" novalidate><div class="field"><label>Email akun</label><div class="input-ikon">' + ik('lock') + '<input class="input" name="email" value="' + esc(d.email) + '" readonly></div></div>' +
        '<div class="field"><label for="rToken">Token</label><input class="input mono" id="rToken" name="token" placeholder="BOOT-XXXXXX" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase;font-size:17px;letter-spacing:.06em" ' + (kunci ? 'disabled' : '') + '>' + (!kunci && d.sisa < 5 ? '<span class="bantu">Sisa ' + d.sisa + ' dari 5 percobaan.</span>' : '') + '</div>' +
        '<button class="btn blok" type="submit" style="min-height:50px" ' + (kunci ? 'disabled' : '') + '>' + ik('redeem') + 'Redeem Sekarang</button></form>' +
        '<div class="info-biru" style="margin-top:16px">' + ik('chat') + '<span>Token ada di pesan WhatsApp dari Lynk. Tidak menerima pesan? <a href="' + (s.cs_wa ? waLink(s.cs_wa, 'Halo admin, saya belum menerima token. Email: ' + d.email) : '#/panduan') + '" target="_blank" rel="noopener" class="tebal">Minta kirim ulang</a>.</span></div></div>' +
        '<div class="kol" style="gap:20px">' + (d.gratis.length ? '<div class="kartu"><h3 class="h-sm" style="margin-bottom:12px">Klaim Akses Gratis</h3><div class="daftar-item">' + d.gratis.map(function (p) { return '<div class="item"><span class="ikon-ubin sm">' + ik(String(p.ikon || IKON_TIPE[p.type]).split(',')[0]) + '</span><div class="grow"><div class="tebal kecil">' + esc(p.judul) + '</div><div class="mut sangat-kecil">' + esc(TIPE[p.type]) + '</div></div><button class="btn sm soft" data-klaim="' + esc(p.id) + '">Klaim</button></div>'; }).join('') + '</div></div>' : '') +
        '<div class="kartu"><h3 class="h-sm" style="margin-bottom:12px">Riwayat Redeem</h3>' + (d.riwayat.length ? '<div class="daftar-item">' + d.riwayat.map(function (r) { return '<div class="item"><span class="ikon-ubin sm hijau">' + ik('check') + '</span><div class="grow"><div class="tebal kecil">' + esc(r.judul) + '</div><div class="mut sangat-kecil">' + tgl(r.waktu) + '</div></div></div>'; }).join('') + '</div>' : '<p class="mut kecil">Belum ada token yang diredeem.</p>') + '</div></div></div>';
      if (kunci) setTimeout(function () { var m = $('#mundur'); if (m) hitungMundur(m, d.terkunci_sampai); }, 0);
      ctx.on('submit', '#fRedeem', function (f, e) {
        e.preventDefault(); var dd = dataForm(f), b = $('button[type=submit]', f);
        if (!dd.token.trim()) return tampilGalat(f, { fields: { token: 'Masukkan token.' } });
        tombolMuat(b, true);
        T('redeem.tukar', { email: dd.email, token: dd.token.trim().toUpperCase() }).then(function (h) {
          Modal.buka({ judul: false, isi: '<div style="text-align:center;padding:10px 4px"><div style="font-size:52px">🎉</div><h2 class="h-md" style="margin:8px 0 6px">Akses terbuka!</h2><p class="mut">Produk berikut sekarang ada di akun Anda.</p></div><div class="daftar-item" style="margin:16px 0">' +
            h.produk.map(function (p) { return '<div class="item"><span class="ikon-ubin sm">' + ik(p.type === 'bootcamp' ? 'rocket_launch' : p.type === 'dokumen' ? 'description' : p.type === 'bundle' ? 'inventory_2' : 'play_circle') + '</span><div class="grow tebal kecil">' + esc(p.judul) + '</div>' + ik('check_circle', 'hl fill') + '</div>'; }).join('') +
            h.batch.map(function (b) { return '<div class="info-biru">' + ik('event') + '<span>' + (b.status === 'aktif' ? 'Terdaftar di <b>' + esc(b.nama) + '</b>. Jadwal dikirim lewat WhatsApp.' : '<b>' + esc(b.nama) + '</b> penuh — Anda di <b>antrean #' + b.nomor + '</b>.') + '</span></div>'; }).join('') +
            '</div><a href="' + (h.produk.some(function (p) { return p.type === 'kelas'; }) ? '#/kelas' : h.batch.length ? '#/bootcamp' : '#/beranda') + '" class="btn blok" data-tutup>Mulai Belajar</a>' });
          Router.muatUlang();
        }).catch(function (er) {
          tombolMuat(b, false); tampilGalat(f, er);
          if (er.code === 'LOCKED') Router.muatUlang();
        });
      });
    });
  }
});

/* ================= BOOTCAMP ================= */
function kompresGambar(file) {
  return new Promise(function (ok, gagal) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var max = 1600, w = img.width, h = img.height, r = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
      c.width = Math.round(w * r); c.height = Math.round(h * r); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      var data = c.toDataURL('image/jpeg', .84);
      ok({ nama: file.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data: data.split(',')[1], ukuran: file.size, pratinjau: data });
    };
    img.onerror = function () { gagal(new Error('Gambar tidak dapat dibaca: ' + file.name)); };
    img.src = url;
  });
}
function bukaSubmitKarya(b) {
  var foto = [];
  var m = Modal.buka({ judul: 'Submit Karya — ' + b.nama, isi: '<form class="kol" id="fKarya" novalidate>' +
    '<div class="field"><label>Judul karya *</label><input class="input" name="judul" required value="' + esc(b.karya ? b.karya.judul : '') + '" placeholder="Sistem Absensi QR Otomatis"></div>' +
    '<div class="field"><label>Deskripsi</label><textarea class="textarea" name="deskripsi" placeholder="Masalah yang diselesaikan, fitur utama, siapa penggunanya…"></textarea></div>' +
    '<div class="field"><label>Link webapp</label><input class="input" name="link_webapp" type="url" placeholder="https://script.google.com/macros/s/…/exec"></div>' +
    '<div class="field"><label>Foto / screenshot (maks 5, masing-masing ≤ 5 MB)</label><label class="item klik" style="justify-content:center;border-style:dashed;min-height:64px">' + ik('add_photo_alternate', 'hl') + '<span class="tebal kecil hl">Pilih foto</span><input type="file" accept="image/*" multiple hidden id="inFoto"></label><div class="galeri" id="pratinjauFoto"></div></div>' +
    '<div class="field"><label>Testimoni</label><textarea class="textarea" name="testimoni" style="min-height:80px" placeholder="Ceritakan pengalaman belajarmu di bootcamp…"></textarea></div>' +
    '<div class="info-biru">' + ik('workspace_premium') + '<span>Sertifikat langsung terbit setelah karya tersimpan. Admin akan memoderasi sebelum karya tampil di Pameran.</span></div></form>',
    kaki: '<button class="btn outline" data-tutup>Batal</button><button class="btn" id="btnKirimKarya">' + ik('send') + 'Kirim Karya</button>' });
  var gambarPratinjau = function () { $('#pratinjauFoto', m.el).innerHTML = foto.map(function (f, i) { return '<div style="position:relative"><img src="' + f.pratinjau + '" alt=""><button type="button" class="btn xs bahaya" style="position:absolute;top:4px;right:4px;min-height:24px;padding:2px 6px" data-hapus-foto="' + i + '">' + ik('close') + '</button></div>'; }).join(''); };
  $('#inFoto', m.el).addEventListener('change', function (e) {
    var files = Array.prototype.slice.call(e.target.files || []); e.target.value = '';
    if (foto.length + files.length > 5) { Toast('Maksimal 5 foto.', 'warn'); files = files.slice(0, 5 - foto.length); }
    var besar = files.filter(function (f) { return f.size > 5 * 1024 * 1024; });
    if (besar.length) Toast(besar.length + ' foto lebih dari 5 MB dilewati.', 'warn');
    Promise.all(files.filter(function (f) { return f.size <= 5 * 1024 * 1024; }).map(kompresGambar)).then(function (h) { foto = foto.concat(h); gambarPratinjau(); }).catch(function (er) { Toast(er.message, 'err'); });
  });
  m.el.addEventListener('click', function (e) { var h = e.target.closest('[data-hapus-foto]'); if (h) { foto.splice(+h.getAttribute('data-hapus-foto'), 1); gambarPratinjau(); } });
  $('#btnKirimKarya', m.el).onclick = function () {
    var f = $('#fKarya', m.el), d = dataForm(f), btn = this, fl = {};
    if (!d.judul.trim()) fl.judul = 'Judul wajib diisi.';
    if (d.link_webapp && !/^https?:\/\//i.test(d.link_webapp)) fl.link_webapp = 'Link harus diawali https://';
    if (Object.keys(fl).length) return tampilGalat(f, { fields: fl });
    d.batch_id = b.batch_id; d.gambar = foto.map(function (x) { return { nama: x.nama, mime: x.mime, data: x.data, ukuran: x.ukuran }; });
    tombolMuat(btn, true);
    T('karya.kirim', d, { batasMs: 120000 }).then(function (r) { m.tutup(); popupSertifikat(r.sertifikat); Router.muatUlang(); })
      .catch(function (er) { tombolMuat(btn, false); tampilGalat(f, er); });
  };
}
function htmlSertifikat(c, cetak) {
  return '<div class="sert-wadah"><div class="sertifikat ' + (cetak ? 'cetak' : '') + '"><div class="baris antara" style="position:relative;z-index:1"><div class="baris" style="gap:.8em"><span class="logo-ikon" style="width:3em;height:3em;border-radius:.8em">' + LOGO_SVG + '</span><div><b style="font-size:1.4em;color:#1D4ED8">EdGas</b><div class="s-kecil" style="font-size:.85em">by yipsstudio</div></div></div><div class="s-kecil" style="text-align:right">No. ' + esc(c.nomor) + '</div></div>' +
    '<div style="position:relative;z-index:1"><div class="s-kecil" style="letter-spacing:.2em;text-transform:uppercase;font-weight:700">Sertifikat Penyelesaian</div><div class="s-judul" style="margin:.2em 0 .6em">Certificate of Completion</div><div class="s-kecil">Diberikan kepada</div><div class="s-nama" style="margin:.2em 0 .5em">' + esc(c.nama) + '</div>' +
    '<div style="font-size:1.15em;max-width:80%">telah menyelesaikan <b>' + esc(c.program || 'Bootcamp') + '</b> — ' + esc(c.batch) + ' dan mengirimkan karya akhir berupa aplikasi Google Apps Script.</div></div>' +
    '<div class="baris antara" style="align-items:flex-end;position:relative;z-index:1"><div><div class="s-kecil">Diterbitkan</div><b style="font-size:1.1em">' + tgl(c.terbit, false) + '</b></div><div class="s-segel">' + ik('workspace_premium', 'fill') + '</div><div style="text-align:center"><div class="s-ttd">' + esc(c.penandatangan) + '</div><div style="border-top:1px solid #CBD5E1;padding-top:.3em" class="s-kecil">' + esc(c.jabatan) + '</div></div></div></div></div>';
}
function popupSertifikat(c) {
  Modal.buka({ judul: false, lebar: true, isi: '<div style="text-align:center;margin-bottom:16px"><div style="font-size:44px">🎉</div><h2 class="h-md">Karya terkirim, sertifikat terbit!</h2><p class="mut">Selamat, ' + esc(c.nama.split(' ')[0]) + '. Karya Anda menunggu moderasi untuk tampil di Pameran.</p></div>' + htmlSertifikat(c) +
    '<div class="baris" style="justify-content:center;margin-top:18px"><a class="btn" href="#/sertifikat/' + esc(c.id) + '?cetak=1" data-tutup>' + ik('download') + 'Unduh PDF</a><button class="btn outline" data-tutup>Tutup</button></div>' });
}
hal('bootcamp', {
  akses: 'member', judul: 'Bootcamp', kerangka: 'kartu',
  muat: function () { return [['bootcamp.data', {}]]; },
  render: function (ctx) {
    return Q('bootcamp.data', {}, { ttl: 15000 }).then(function (d) {
      if (ctx.basi()) return;
      var aktif = d.batch.filter(function (b) { return b.batch_status !== 'selesai'; }), lalu = d.batch.filter(function (b) { return b.batch_status === 'selesai'; });
      var html = '';
      aktif.concat(lalu).forEach(function (b) {
        var sesiBuka = b.sesi.filter(function (s) { return s.buka; })[0];
        html += '<div class="kol-utama" style="margin-bottom:20px"><div class="kol" style="gap:20px"><div class="kartu"><div class="baris antara atas"><div class="grow"><span class="badge b-' + esc(b.status) + '">' + (b.status === 'aktif' ? (b.batch_status === 'selesai' ? 'Batch selesai' : '● Batch aktif') : 'Antrean #' + b.antre) + '</span><h2 class="h-md" style="margin:10px 0 6px">' + esc(b.nama) + '</h2>' +
          (b.berikut ? '<div class="mut kecil baris" style="gap:6px">' + ik('event') + 'Pertemuan ' + b.berikut.pertemuan + ' · ' + esc(b.berikut.label) + '</div>' : '<div class="mut kecil">Semua pertemuan selesai.</div>') + '</div><div style="text-align:center">' + cincin(b.persen, true) + '<div class="mut kecil" style="margin-top:4px">Hadir ' + b.hadir + '/' + b.total + '</div></div></div>' +
          (b.status === 'aktif' ? '<div class="g2 grid tetap" style="margin-top:18px">' + (sesiBuka ? (sesiBuka.hadir ? '<button class="btn soft" disabled>' + ik('check_circle', 'fill') + 'Sudah hadir</button>' : '<button class="btn" data-aksi="hadir" data-sesi="' + esc(sesiBuka.id) + '">' + ik('how_to_reg') + 'Hadir ✓</button>') : '<button class="btn" disabled title="Tombol aktif 15 menit sebelum sesi">' + ik('schedule') + 'Hadir</button>') +
          (b.link_ruang ? '<a class="btn outline" href="' + esc(b.link_ruang) + '" target="_blank" rel="noopener">' + ik('videocam') + 'Masuk Ruang Belajar</a>' : '<button class="btn outline" disabled>Ruang belum tersedia</button>') + '</div>' : '<div class="info-biru" style="margin-top:16px">' + ik('hourglass_top') + '<span>Batch ini penuh. Anda akan dipindahkan ke batch berikutnya sesuai urutan antrean dan diberi tahu lewat WhatsApp.</span></div>') + '</div>' +
          (b.status === 'aktif' ? '<div class="kartu baris atas" style="gap:14px"><span class="ikon-ubin lav">' + ik('workspace_premium') + '</span><div class="grow"><h3 class="h-sm">Karya & Sertifikat</h3><p class="mut kecil">' + (b.karya ? 'Karya: <b>' + esc(b.karya.judul) + '</b> <span class="badge b-' + esc(b.karya.status) + '">' + esc(b.karya.status) + '</span>' + (b.karya.catatan_admin ? '<br>Catatan admin: ' + esc(b.karya.catatan_admin) : '') : 'Kirim proyek akhir untuk klaim sertifikat.') + '</p>' +
            '<div class="baris bungkus" style="margin-top:12px"><button class="btn sm" data-aksi="karya" data-batch="' + esc(b.batch_id) + '">' + ik(b.karya ? 'edit' : 'upload_file') + (b.karya ? 'Perbarui Karya' : 'Submit Karya') + '</button>' + (b.sertifikat ? '<a class="btn sm outline" href="#/sertifikat/' + esc(b.sertifikat.id) + '">' + ik('verified') + 'Lihat Sertifikat</a>' : '') + '</div></div></div>' : '') +
          '</div><div class="kartu"><div class="kartu-judul"><h3 class="h-sm">Jadwal Pertemuan</h3><span class="mut kecil">' + b.sesi.length + ' sesi</span></div><div class="stepper">' +
          b.sesi.map(function (s) { var berikut = b.berikut && b.berikut.id === s.id; return '<div class="langkah ' + (s.hadir ? 'selesai' : '') + (berikut ? ' berikut' : '') + '"><span class="bulat">' + (s.hadir ? ik('check') : s.lewat ? ik('remove') : berikut ? ik('schedule') : s.pertemuan) + '</span><div class="grow"><div class="tebal kecil ' + (berikut ? 'hl' : '') + '">Pertemuan ' + s.pertemuan + (s.topik ? ' — ' + esc(s.topik) : '') + '</div><div class="mut sangat-kecil">' + esc(s.label) + '</div></div>' + (s.link_rekaman ? '<a class="tautan" href="' + esc(s.link_rekaman) + '" target="_blank" rel="noopener" style="font-size:13px">' + ik('play_circle') + 'Rekaman</a>' : berikut ? '<span class="badge">Berikutnya</span>' : '') + '</div>'; }).join('') + '</div></div></div>';
      });
      if (!d.batch.length) html += kosong('rocket_launch', 'Belum ikut bootcamp', 'Beli bootcamp atau Bundle Full Akses, redeem tokennya, lalu Anda otomatis terdaftar di batch yang sedang dibuka.') ;
      html += '<div class="grid g2" style="margin-top:4px;align-items:start"><div class="kartu"><h3 class="h-sm">Gabung Batch</h3><p class="mut kecil" style="margin:4px 0 12px">Punya kode batch dari admin? Masukkan di sini.</p><form class="baris atas" id="fGabung" novalidate><div class="field grow"><input class="input mono" name="kode_batch" placeholder="BATCH-JAN27" style="text-transform:uppercase" aria-label="Kode batch"></div><button class="btn" type="submit">Daftar</button></form></div>' +
        '<div class="kartu"><h3 class="h-sm" style="margin-bottom:12px">Program Tersedia</h3><div class="daftar-item">' + (d.program.length ? d.program.map(function (p) { return '<div class="item klik" data-aksi="kurikulum" data-id="' + esc(p.id) + '"><span class="ikon-ubin sm">' + ik(String(p.ikon || 'videocam').split(',')[0]) + '</span><div class="grow"><div class="tebal kecil">' + esc(p.judul) + '</div><div class="mut sangat-kecil">' + (p.batch ? esc(p.batch.nama) + ' · ' + p.batch.terisi + '/' + p.batch.kuota + ' peserta' : 'Batch berikutnya segera dibuka') + '</div></div>' + (p.akses === 'dimiliki' ? '<span class="badge b-dimiliki">Dimiliki</span>' : '<span class="badge b-beli">' + rp(p.harga) + '</span>') + '</div>'; }).join('') : '<p class="mut kecil">Belum ada program.</p>') + '</div></div></div>';
      ctx.el.innerHTML = html;
      ctx.aksi({
        hadir: function (b) { tombolMuat(b, true); T('bootcamp.hadir', { session_id: b.getAttribute('data-sesi') }).then(function () { Toast('Kehadiran tercatat ✓'); Router.muatUlang(); }).catch(function (er) { tombolMuat(b, false); Toast(er.message, 'err'); }); },
        karya: function (b) { var bt = d.batch.filter(function (x) { return x.batch_id === b.getAttribute('data-batch'); })[0]; bukaSubmitKarya(bt); },
        kurikulum: function (b) {
          var p = d.program.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0];
          Modal.buka({ judul: p.judul, isi: '<p class="mut" style="margin-bottom:14px">' + esc(p.deskripsi || '') + '</p>' + (p.kurikulum.length ? '<div class="stepper">' + p.kurikulum.map(function (s) { return '<div class="langkah"><span class="bulat">' + s.pertemuan + '</span><div><div class="tebal kecil">' + esc(s.topik || 'Pertemuan ' + s.pertemuan) + '</div><div class="mut sangat-kecil">' + esc(s.label) + '</div></div></div>'; }).join('') + '</div>' : '<p class="mut">Jadwal akan diumumkan.</p>'),
            kaki: p.akses === 'dimiliki' ? '<button class="btn" data-tutup>Tutup</button>' : '<a class="btn" href="#/produk/' + esc(p.id) + '" data-tutup>Lihat Detail</a>' });
        }
      });
      ctx.on('submit', '#fGabung', function (f, e) {
        e.preventDefault(); var dd = dataForm(f), b = $('button', f); if (!dd.kode_batch.trim()) return;
        tombolMuat(b, true);
        T('bootcamp.gabung', { kode_batch: dd.kode_batch.trim() }).then(function (r) { Toast(r.status === 'aktif' ? 'Berhasil terdaftar sebagai peserta aktif 🎉' : 'Batch penuh — Anda di antrean #' + r.posisi, r.status === 'aktif' ? 'ok' : 'warn', 4500); Router.muatUlang(); })
          .catch(function (er) { tombolMuat(b, false); tampilGalat(f, er); });
      });
      if (ctx.q.karya) { var bt = d.batch.filter(function (x) { return x.status === 'aktif'; })[0]; if (bt) setTimeout(function () { bukaSubmitKarya(bt); }, 50); else Toast('Submit karya tersedia untuk peserta aktif bootcamp.', 'warn'); history.replaceState(null, '', '#/bootcamp'); }
    });
  }
});

/* ================= SERTIFIKAT ================= */
hal('sertifikat', {
  akses: 'member', judul: 'Sertifikat', kerangka: 'kartu',
  muat: function (q, params) { return params && params[0] ? [['sertifikat.lihat', { id: params[0] }]] : []; },
  render: function (ctx) {
    return Q('sertifikat.lihat', { id: ctx.params[0] }).then(function (c) {
      if (ctx.basi()) return;
      ctx.el.innerHTML = '<div class="baris antara bungkus" style="margin-bottom:16px"><a href="#/bootcamp" class="tautan">' + ik('arrow_back') + 'Bootcamp</a><div class="baris"><button class="btn outline sm" data-aksi="salin">' + ik('link') + 'Salin nomor</button><button class="btn sm" data-aksi="cetak">' + ik('download') + 'Unduh PDF</button></div></div>' + htmlSertifikat(c, true) +
        '<p class="mut kecil" style="margin-top:12px;text-align:center">Pilih "Simpan sebagai PDF" di jendela cetak. Orientasi lanskap A4 sudah diatur otomatis.</p>';
      ctx.aksi({ cetak: function () { window.print(); }, salin: function () { try { navigator.clipboard.writeText(c.nomor); Toast('Nomor sertifikat disalin'); } catch (e) { } } });
    });
  },
  setelah: function (ctx) { if (ctx.q.cetak) setTimeout(function () { window.print(); }, 400); }
});

/* ================= LAINNYA (hub HP) ================= */
hal('lainnya', {
  akses: 'member', judul: 'Lainnya', kerangka: 'kartu',
  render: function (ctx) {
    var me = Sesi.me || {}, grup = function (judul, item) { return '<div class="kartu" style="padding:8px 8px"><div class="side-grup" style="padding:10px 12px 4px">' + judul + '</div><div class="side-nav" style="padding:0">' + item.map(function (i) { return '<a href="' + i[0] + '"' + (i[3] ? ' data-pf="' + i[3] + '"' : '') + '>' + ik(i[1]) + '<span class="grow">' + i[2] + '</span>' + ik('chevron_right', 'mut') + '</a>'; }).join('') + '</div></div>'; };
    var html = '<a href="#/profil" class="kartu klik baris" style="color:inherit;margin-bottom:16px">' + avatar(me, 'besar') + '<div class="grow"><div class="h-sm">' + esc(me.nama) + '</div><div class="mut kecil">' + esc(me.email) + '</div><span class="badge b-' + esc(me.role) + '" style="margin-top:6px">' + labelPeran(me.role) + '</span></div>' + ik('chevron_right', 'mut') + '</a><div class="kol" style="gap:16px">' +
      grup('Sumber Daya', [['#/skill', 'auto_awesome', 'Skill AI', 'skill'], ['#/template', 'description', 'Template & PRD', 'template'], ['#/panduan', 'menu_book', 'Panduan & Helpdesk', 'panduan'], ['#/katalog', 'storefront', 'Katalog', 'katalog'], ['#/pameran', 'collections', 'Pameran Karya', 'pameran']]);
    if (Sesi.admin()) html += grup('Panel Admin', MENU[3].item.filter(function (i) { return !(i[3] === 'hanyaAdmin' && Sesi.sup()); }).map(function (i) { return ['#/' + i[0], i[1], i[2], i[0]]; }));
    if (Sesi.sup()) html += grup('Operasional', MENU[4].item.map(function (i) { return ['#/' + i[0], i[1], i[2], i[0]]; }));
    html += '<div class="kartu" style="padding:8px"><div class="side-nav" style="padding:0"><a href="#install">' + ik('install_mobile') + '<span class="grow">Install Aplikasi</span></a><a href="#" data-aksi="tema">' + ik('dark_mode') + '<span class="grow">Mode gelap</span></a><a href="#" data-aksi="keluar" style="color:var(--err)">' + ik('logout') + '<span class="grow">Keluar</span></a></div></div></div>';
    ctx.el.innerHTML = html;
    ctx.aksi({ tema: function () { Tema.tukar(); }, keluar: function () { Modal.konfirmasi('Keluar dari akun Anda?', { ya: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); }); } });
  }
});

/* ================= SKILL AI / TEMPLATE / PANDUAN ================= */
hal('skill', {
  akses: 'member', judul: 'Skill AI', kerangka: 'kartu',
  muat: function () { return [['sumber.data', {}]]; },
  render: function (ctx) {
    return Q('sumber.data').then(function (d) {
      if (ctx.basi()) return;
      ctx.el.innerHTML = '<p class="mut" style="margin-bottom:18px">Paket skill AI siap pakai untuk mempercepat pembuatan aplikasi Apps Script. Unduhan langsung dimulai saat tombol ditekan.</p>' +
        (d.skill.length ? '<div class="grid g3">' + d.skill.map(function (s) { return '<div class="kartu kol"><div class="baris antara"><span class="ikon-ubin lav">' + ik('auto_awesome') + '</span><span class="badge b-aktif">Aktif</span></div><div><h3 class="h-sm">' + esc(s.judul) + '</h3><div class="mut sangat-kecil">Versi ' + esc(s.versi || '1.0') + '</div></div><p class="mut kecil grow">' + esc(s.deskripsi || '') + '</p><a class="btn blok" href="' + esc(s.url) + '" download rel="noopener">' + ik('download') + 'Unduh</a></div>'; }).join('') + '</div>' : kosong('auto_awesome', 'Belum ada file Skill AI', 'Admin akan segera mengunggah paket skill.'));
    });
  }
});
hal('template', {
  akses: 'member', judul: 'Template & PRD', kerangka: 'kartu',
  muat: function () { return [['sumber.data', {}]]; },
  render: function (ctx) {
    return Q('sumber.data').then(function (d) {
      if (ctx.basi()) return;
      ctx.el.innerHTML = d.dokumen.length ? '<div class="grid g3">' + d.dokumen.map(function (p) {
        return '<article class="kartu produk">' + thumb(p) + '<div class="isi"><h3>' + esc(p.judul) + '</h3><p class="mut kecil dua-baris">' + esc(p.deskripsi || '') + '</p><div class="bawah">' + (p.file_url ? '<a class="btn blok sm" href="' + esc(p.file_url) + '" target="_blank" rel="noopener">' + ik('open_in_new') + 'Buka</a>' : tombolProduk(p, 'sm blok')) + '</div></div></article>';
      }).join('') + '</div>' : kosong('description', 'Belum ada dokumen', 'Template & PRD akan tampil di sini.');
    });
  }
});
hal('panduan', {
  akses: 'member', judul: 'Panduan & Helpdesk', kerangka: 'kartu',
  muat: function () { return [['sumber.data', {}]]; },
  render: function (ctx) {
    return Q('sumber.data').then(function (d) {
      if (ctx.basi()) return;
      var st = HST.pd = HST.pd || {};
      var semua = d.panduan.map(function (g) { return { q: g.judul, a: g.isi, k: 'panduan' }; }).concat(d.faq.map(function (f) { return { q: f.q, a: f.a, k: f.kategori || 'panduan' }; }));
      var gambar = function () { var c = (st.c || '').toLowerCase(), h = semua.filter(function (x) { return !c || (x.q + ' ' + x.a).toLowerCase().indexOf(c) > -1; }); return h.length ? akordion(h) : '<p class="mut">Tidak ditemukan. Hubungi CS di samping.</p>'; };
      ctx.el.innerHTML = '<div class="kol-utama"><div><div class="input-ikon" style="margin-bottom:16px">' + ik('search') + '<input class="input" type="search" id="cariPd" placeholder="Cari panduan, misalnya: redeem, absen, sertifikat" value="' + esc(st.c || '') + '"></div><div id="listPd">' + gambar() + '</div></div>' +
        '<div class="kartu" id="cs" style="position:sticky;top:calc(var(--top) + 16px)"><div class="ilus-ubin" style="margin:0 0 14px">' + ik('support_agent') + '</div><h3 class="h-sm">Helpdesk & CS</h3><p class="mut kecil" style="margin:6px 0 16px">Token tidak masuk, redeem terkunci, atau kendala lain? Tim kami siap membantu.</p>' +
        (d.cs_wa ? '<a class="btn blok" href="' + waLink(d.cs_wa, 'Halo admin EdGas, saya ' + (Sesi.me || {}).nama + ' (' + (Sesi.me || {}).email + '). Saya butuh bantuan: ') + '" target="_blank" rel="noopener">' + ik('chat') + 'Chat CS WhatsApp</a>' : '') + (d.grup_wa ? '<a class="btn blok outline" style="margin-top:10px" href="' + esc(d.grup_wa) + '" target="_blank" rel="noopener">' + ik('forum') + 'Grup Komunitas</a>' : '') + '</div></div>';
      ctx.on('input', '#cariPd', debounce(function (t) { st.c = t.value; $('#listPd', ctx.el).innerHTML = gambar(); }, 120));
    });
  },
  setelah: function (ctx) { if (ctx.q.cs) { var c = $('#cs'); if (c) c.scrollIntoView({ behavior: 'smooth' }); } }
});

/* ================= PROFIL ================= */
hal('profil', {
  akses: 'member', judul: 'Profil', kerangka: 'kartu',
  muat: function () { return [['auth.boot', {}]]; },
  render: function (ctx) {
    return Q('auth.boot').then(function (b) {
      if (ctx.basi()) return;
      var me = b.me, cek = [['Nama', !!me.nama], ['Nomor HP', !!me.nomor_hp], ['Email', !!me.email], ['Foto profil', !!me.foto_url]];
      var fotoBaru = null;
      ctx.el.innerHTML = '<div class="kol-utama"><div class="kol" style="gap:20px"><div class="kartu"><form class="kol" id="fProfil" novalidate><div class="baris" style="gap:16px"><label style="cursor:pointer;position:relative" aria-label="Ganti foto">' + '<span id="fotoPf">' + avatar(me, 'besar') + '</span><span class="btn xs" style="position:absolute;right:-4px;bottom:-4px;border-radius:50%;width:28px;padding:0">' + ik('photo_camera') + '</span><input type="file" accept="image/*" hidden id="inFotoPf"></label><div><div class="h-sm">' + esc(me.nama) + '</div><span class="badge b-' + esc(me.role) + '">' + labelPeran(me.role) + '</span></div></div>' +
        '<div class="field"><label>Nama</label><input class="input" name="nama" value="' + esc(me.nama) + '"></div>' +
        '<div class="field"><label>Email</label><div class="input-ikon">' + ik('lock') + '<input class="input" value="' + esc(me.email) + '" readonly></div><span class="bantu">Email tidak dapat diubah karena terhubung dengan pembelian.</span></div>' +
        '<div class="field"><label>Nomor HP (WhatsApp)</label><input class="input" name="nomor_hp" type="tel" value="' + esc(me.nomor_hp || '') + '"></div><div class="baris" style="justify-content:flex-end"><button class="btn" type="submit">' + ik('save') + 'Simpan</button></div></form></div>' +
        '<div class="kartu"><h3 class="h-sm" style="margin-bottom:14px">' + (me.punya_pin ? 'Ubah PIN' : 'Buat PIN') + '</h3><form class="kol" id="fPin" novalidate>' + (me.punya_pin ? '<div class="field"><label>PIN lama</label><input class="input pin" name="pin_lama" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password"></div>' : '') + '<div class="field"><label>PIN baru (6 digit)</label><input class="input pin" name="pin_baru" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div><div class="baris" style="justify-content:flex-end"><button class="btn outline" type="submit">Simpan PIN</button></div></form></div></div>' +
        '<div class="kol" style="gap:20px"><div class="kartu"><h3 class="h-sm">Profil Lengkap</h3><p class="mut kecil" style="margin:4px 0 14px">Lengkapi 4 poin ini untuk badge Profil Lengkap.</p><div class="kol checklist" style="gap:10px">' + cek.map(function (c) { return '<div class="baris">' + ik(c[1] ? 'check_circle' : 'radio_button_unchecked', c[1] ? 'ok fill' : 'no') + '<span>' + c[0] + '</span></div>'; }).join('') + '</div></div>' +
        '<div class="kartu"><h3 class="h-sm" style="margin-bottom:12px">Akun Google</h3>' + (me.google ? '<div class="baris">' + ik('check_circle', 'ok fill') + '<span>Terhubung dengan Google</span></div>' : '<p class="mut kecil" style="margin-bottom:12px">Hubungkan agar bisa masuk dengan satu klik.</p><div id="gsiPf"></div>') + '</div>' +
        '<div class="kartu" style="padding:8px"><div class="side-nav" style="padding:0"><a href="#install">' + ik('install_mobile') + '<span class="grow">Install Aplikasi</span></a><a href="#" data-aksi="keluar" style="color:var(--err)">' + ik('logout') + '<span class="grow">Keluar</span></a></div></div></div></div>';
      ctx.aksi({ keluar: function () { Modal.konfirmasi('Keluar dari akun Anda?', { ya: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); }); } });
      ctx.on('change', '#inFotoPf', function (t) {
        var f = t.files && t.files[0]; if (!f) return; if (f.size > 5 * 1024 * 1024) return Toast('Foto maksimal 5 MB.', 'warn');
        kompresGambar(f).then(function (x) { fotoBaru = x; $('#fotoPf', ctx.el).innerHTML = '<span class="avatar besar"><img src="' + x.pratinjau + '" alt=""></span>'; Toast('Tekan Simpan untuk memakai foto ini.'); });
      });
      ctx.on('submit', '#fProfil', function (f, e) {
        e.preventDefault(); var d = dataForm(f), btn = $('button[type=submit]', f); if (fotoBaru) d.foto = { nama: 'profil.jpg', mime: 'image/jpeg', data: fotoBaru.data };
        tombolMuat(btn, true);
        T('profil.simpan', d, { sesudah: [['auth.boot', {}]] }).then(function () { Toast('Profil tersimpan'); Shell.tipe = ''; Router.tampilkan(); }).catch(function (er) { tombolMuat(btn, false); tampilGalat(f, er); });
      });
      ctx.on('submit', '#fPin', function (f, e) {
        e.preventDefault(); var d = dataForm(f), btn = $('button[type=submit]', f);
        if (!/^\d{6}$/.test(d.pin_baru)) return tampilGalat(f, { fields: { pin_baru: 'PIN harus 6 digit angka.' } });
        tombolMuat(btn, true);
        T('profil.pin', d).then(function (r) { tombolMuat(btn, false); f.reset(); Toast(r.pesan); }).catch(function (er) { tombolMuat(btn, false); tampilGalat(f, er); });
      });
    });
  },
  setelah: function () {
    var el = $('#gsiPf'); if (!el) return;
    var cid = (Data.intip('pub.boot', {}) || {}).google_client_id;
    if (!cid || DEMO) { el.innerHTML = '<p class="mut sangat-kecil">Login Google belum diaktifkan admin.</p>'; return; }
    GSI.muat().then(function () {
      google.accounts.id.initialize({ client_id: cid, callback: function (r) { T('profil.google', { credential: r.credential }, { sesudah: [['auth.boot', {}]] }).then(function () { Toast('Akun Google terhubung'); Router.muatUlang(); }).catch(function (er) { Toast(er.message, 'err'); }); } });
      google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', locale: 'id' });
    });
  }
});
