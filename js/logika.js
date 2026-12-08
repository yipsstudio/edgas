/**
 * ============================================================
 *  EdGas by yipsstudio — LOGIKA BISNIS (murni, tanpa Sheets)
 * ============================================================
 *  Berkas ini SAMA PERSIS dengan frontend/js/logika.js.
 *  - Di server (GAS)  : dipakai oleh Kode.gs (adaptor Google Sheets).
 *  - Di peramban      : dipakai oleh demo.js (mode demo, data contoh).
 *  Logika hanya memakai CC.env (db, waktu, hmac, lock, file, notifikasi),
 *  jadi aturan bisnis cukup ditulis satu kali.
 * ============================================================
 */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = {};          // registry aksi: { roles, tulis, publik, praLock, fn }
CC.env = CC.env || null;

/* ------------------------------------------------------------
 * 1. SKEMA DATA (3 file spreadsheet: utama, progres, absensi)
 *    Kolom umum id, dibuat_pada, diubah_pada, dibuat_oleh
 *    ditambahkan otomatis.
 * ------------------------------------------------------------ */
CC.SKEMA = {
  users:             { f: 'utama',   k: ['email', 'nomor_hp', 'nama', 'role', 'pin_hash', 'google_id', 'foto_url', 'status'] },
  products:          { f: 'utama',   k: ['type', 'level', 'judul', 'harga', 'lynk_product_id', 'kode_produk', 'link_beli', 'deskripsi', 'thumbnail_url', 'ikon', 'file_url', 'status', 'featured', 'urutan', 'label_akses'] },
  bundle_items:      { f: 'utama',   k: ['bundle_id', 'product_id'] },
  orders:            { f: 'utama',   k: ['order_id', 'email', 'nomor_hp', 'product_id', 'token', 'status', 'paid_at', 'sumber', 'catatan'] },
  redemptions:       { f: 'utama',   k: ['email', 'product_id', 'user_id', 'redeemed_at'] },
  entitlements:      { f: 'utama',   k: ['user_id', 'product_id', 'sumber', 'granted_at'] },
  lessons:           { f: 'utama',   k: ['product_id', 'urutan', 'bab', 'judul', 'youtube_id', 'durasi_detik', 'pratinjau'] },
  batches:           { f: 'utama',   k: ['product_id', 'nama', 'kode_batch', 'kuota', 'status', 'link_ruang', 'mulai'] },
  batch_members:     { f: 'utama',   k: ['batch_id', 'user_id', 'status', 'didaftarkan_pada', 'nomor'] },
  bootcamp_sessions: { f: 'utama',   k: ['batch_id', 'pertemuan', 'topik', 'jadwal', 'durasi_menit', 'link_rekaman'] },
  showcase:          { f: 'utama',   k: ['user_id', 'batch_id', 'nama_member', 'judul', 'deskripsi', 'link_webapp', 'gambar_urls', 'testimoni', 'status', 'catatan_admin'] },
  certificates:      { f: 'utama',   k: ['user_id', 'batch_id', 'nama', 'nomor', 'file_url', 'terbit_pada'] },
  skill_files:       { f: 'utama',   k: ['judul', 'deskripsi', 'url_zip', 'versi', 'aktif', 'urutan'] },
  guides:            { f: 'utama',   k: ['judul', 'isi', 'urutan', 'aktif'] },
  site_settings:     { f: 'utama',   k: ['key', 'value'] },
  landing_sections:  { f: 'utama',   k: ['tipe', 'judul', 'subjudul', 'urutan', 'aktif'] },
  announcements:     { f: 'utama',   k: ['judul', 'isi', 'link', 'tampil_untuk', 'aktif', 'mulai', 'selesai', 'bisa_ditutup'] },
  quick_links:       { f: 'utama',   k: ['label', 'ikon', 'url', 'urutan', 'aktif'] },
  faq:               { f: 'utama',   k: ['pertanyaan', 'jawaban', 'kategori', 'urutan', 'aktif'] },
  testimonials:      { f: 'utama',   k: ['nama', 'peran', 'isi', 'rating', 'foto_url', 'urutan', 'aktif'] },
  audit_log:         { f: 'utama',   k: ['waktu', 'aktor', 'aksi', 'detail'] },
  notif_queue:       { f: 'utama',   k: ['kanal', 'tujuan', 'email', 'subjek', 'pesan', 'status', 'percobaan', 'error'] },
  progress:          { f: 'progres', k: ['user_id', 'lesson_id', 'product_id', 'persen', 'last_sec', 'selesai', 'manual', 'updated_at'] },
  notes:             { f: 'progres', k: ['user_id', 'lesson_id', 'isi'] },
  login_sessions:    { f: 'progres', k: ['user_id', 'last_active', 'perangkat'] },
  attendance:        { f: 'absensi', k: ['session_id', 'batch_id', 'user_id', 'waktu'] }
};
CC.KOLOM_UMUM = ['id', 'dibuat_pada', 'diubah_pada', 'dibuat_oleh'];
CC.kolom = function (t) { var s = CC.SKEMA[t]; return ['id'].concat(s.k, ['dibuat_pada', 'diubah_pada', 'dibuat_oleh']); };

/* Pengaturan yang boleh dikirim ke peramban (allowlist, kelas C) */
CC.SETTING_PUBLIK = ['brand_nama', 'brand_tagline', 'logo_url', 'warna_utama', 'cs_wa', 'grup_wa', 'link_lynk', 'portal_url',
  'hero_label', 'teks_cta', 'stat_peserta', 'stat_kelas', 'stat_batch', 'stat_rating', 'footer_teks', 'komunitas_judul', 'komunitas_sub', 'instagram', 'tiktok', 'youtube'];

CC.KUOTA_DEFAULT = 50;
CC.SESI_MENIT = 30;          // sesi berakhir setelah 30 menit tidak aktif
CC.REDEEM_MAKS = 5;          // 5x salah → terkunci 15 menit
CC.KUNCI_MENIT = 15;

/* ------------------------------------------------------------
 * 2. UTILITAS MURNI
 * ------------------------------------------------------------ */
CC.tolak = function (e) { return { __tolak: e }; };   // dipakai di dalam aksi tulis bila catatan gagal harus tetap tersimpan
CC.err = function (code, message, fields) { var e = new Error(message); e.code = code; e.fields = fields || null; return e; };
CC.bool = function (v) { return v === true || v === 1 || v === '1' || String(v).toUpperCase() === 'TRUE' || v === 'ya'; };
CC.num = function (v, d) { var n = Number(String(v === undefined || v === null ? '' : v).replace(',', '.')); return isFinite(n) && String(v) !== '' ? n : (d === undefined ? 0 : d); };
CC.low = function (v) { return String(v || '').trim().toLowerCase(); };
CC.up = function (v) { return String(v || '').trim().toUpperCase(); };
CC.pad = function (n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; };
/* waktu WIB sebagai teks "yyyy-MM-dd HH:mm:ss" (stabil di Sheets & JSON) */
CC.wib = function (ms) { var d = new Date((ms === undefined ? CC.env.nowMs() : ms) + 7 * 3600e3); return d.toISOString().slice(0, 19).replace('T', ' '); };
CC.ms = function (s) {
  if (!s) return 0; if (typeof s === 'number') return s;
  var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!m) { var t = Date.parse(s); return isNaN(t) ? 0 : t; }
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) - 7 * 3600e3;
};
CC.normHp = function (v) {
  var s = String(v || '').replace(/[^\d+]/g, '');
  if (s.indexOf('+62') === 0) s = '0' + s.slice(3); else if (s.indexOf('62') === 0) s = '0' + s.slice(2); else if (s.indexOf('8') === 0) s = '0' + s;
  return s;
};
CC.emailValid = function (e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '')); };
CC.teks = function (v, maks) { v = String(v === undefined || v === null ? '' : v).trim(); return maks ? v.slice(0, maks) : v; };
CC.urut = function (a) { return a.slice().sort(function (x, y) { return CC.num(x.urutan, 999) - CC.num(y.urutan, 999); }); };
CC.driveId = function (u) { var m = String(u || '').match(/(?:\/d\/|id=)([A-Za-z0-9_-]{20,})/); return m ? m[1] : ''; };
CC.gambar = function (u) { var id = CC.driveId(u); return id && /drive\.google/.test(u) ? 'https://drive.google.com/thumbnail?id=' + id + '&sz=w1200' : String(u || ''); };
CC.unduhan = function (u) { var id = CC.driveId(u); return id && /drive\.google/.test(u) && !/docs\.google/.test(u) ? 'https://drive.google.com/uc?export=download&id=' + id : String(u || ''); };

/* ------------------------------------------------------------
 * 3. REGISTRASI AKSI & PENANGANAN PERMINTAAN
 * ------------------------------------------------------------ */
var PERAN_MEMBER = ['peserta', 'admin', 'super_admin'];
var PERAN_ADMIN = ['admin', 'super_admin'];
var PERAN_SUPER = ['super_admin'];
CC.def = function (nama, opsi, fn) { opsi.fn = fn; CC.A[nama] = opsi; };

CC.handle = function (req) {
  var a = CC.A[req.action], p = req.payload || {}, sesi = {};
  CC._SET = null;
  try {
    if (!a) throw CC.err('NOT_FOUND', 'Aksi "' + req.action + '" tidak dikenal.');
    var u = null;
    if (!a.publik || req.token) {
      u = CC.verifikasiToken(req.token, sesi);
      if (!u && !a.publik) throw CC.err('AUTH_REQUIRED', 'Sesi Anda sudah berakhir. Silakan masuk lagi.');
    }
    if (a.roles && (!u || a.roles.indexOf(u.role) === -1)) throw CC.err('FORBIDDEN', 'Anda tidak punya akses ke fitur ini.');
    var ctx = { u: u, env: CC.env, db: CC.env.db, req: req };
    if (a.praLock) a.praLock(ctx, p);                       // kerja lambat (unggah berkas) di luar kunci
    var data = a.tulis ? CC.env.lock(function () { return a.fn(ctx, p); }) : a.fn(ctx, p);
    if (data && data.__tolak) throw data.__tolak;            // galat yang tetap menyimpan (mis. hitungan salah)
    var res = { ok: true, data: data === undefined ? null : data };
    if (sesi.tokenBaru) res.tokenBaru = sesi.tokenBaru;
    return res;
  } catch (e) {
    if (!e.code) { try { CC.env.log && CC.env.log('ERROR ' + req.action + ': ' + (e.stack || e.message)); } catch (x) { } }
    return { ok: false, error: { code: e.code || 'SERVER', message: e.code ? e.message : 'Terjadi kesalahan di server: ' + e.message, fields: e.fields || null } };
  }
};

/* ---------- Token sesi HMAC (stateless, sliding 30 menit) ---------- */
CC.b64 = function (s) { return CC.env.b64url(s); };
CC.buatToken = function (u) {
  var now = CC.env.nowMs();
  var body = CC.env.b64url(JSON.stringify({ u: u.id, i: now, x: now + CC.SESI_MENIT * 60e3 }));
  return body + '.' + CC.env.hmac(body);
};
CC.verifikasiToken = function (t, sesi) {
  try {
    var parts = String(t || '').split('.');
    if (parts.length !== 2 || !CC.samaAman(CC.env.hmac(parts[0]), parts[1])) return null;
    var p = JSON.parse(CC.env.unb64url(parts[0])), now = CC.env.nowMs();
    if (!p.x || p.x < now) return null;
    var u = CC.env.db.get('users', p.u);
    if (!u || u.status === 'nonaktif') return null;
    if (now - p.i > 5 * 60e3 && sesi) sesi.tokenBaru = CC.buatToken(u);   // perpanjang diam-diam
    return u;
  } catch (e) { return null; }
};
CC.samaAman = function (a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
CC.hashPin = function (pin, salt) { var h = String(pin); for (var i = 0; i < 300; i++) h = CC.env.hmacKey(h + salt, salt); return h; };
CC.cekPin = function (pin, simpan) { var s = String(simpan || '').split('$'); return s.length === 2 && CC.samaAman(CC.hashPin(pin, s[0]), s[1]); };
CC.buatPin = function (pin) { var salt = CC.env.uuid().slice(0, 12); return salt + '$' + CC.hashPin(pin, salt); };

/* ---------- Pembatas percobaan (Script Properties, kelas D) ---------- */
CC.batas = {
  status: function (kunci) {
    var raw = CC.env.prop(kunci); if (!raw) return { n: 0, sampai: 0 };
    try { var o = JSON.parse(raw); if (o.sampai && o.sampai < CC.env.nowMs()) return { n: 0, sampai: 0 }; return o; } catch (e) { return { n: 0, sampai: 0 }; }
  },
  terkunci: function (kunci) { var s = this.status(kunci); return s.sampai && s.sampai > CC.env.nowMs() ? s.sampai : 0; },
  gagal: function (kunci) {
    var s = this.status(kunci); s.n = (s.n || 0) + 1;
    if (s.n >= CC.REDEEM_MAKS) s.sampai = CC.env.nowMs() + CC.KUNCI_MENIT * 60e3;
    CC.env.setProp(kunci, JSON.stringify(s)); return s;
  },
  reset: function (kunci) { CC.env.delProp(kunci); }
};

/* ---------- Bantu umum ---------- */
CC.cap = function (row, u) { var w = CC.wib(); row.dibuat_pada = row.dibuat_pada || w; row.diubah_pada = w; row.dibuat_oleh = row.dibuat_oleh || (u ? u.email : 'sistem'); return row; };
CC.tambah = function (t, row, u) { row.id = row.id || CC.env.uuid(); CC.env.db.insert(t, [CC.cap(row, u)]); return row; };
CC.ubah = function (t, id, patch, u) { patch.diubah_pada = CC.wib(); CC.env.db.update(t, id, patch); return CC.env.db.get(t, id); };
CC.log = function (aktor, aksi, detail) {
  CC.tambah('audit_log', { waktu: CC.wib(), aktor: aktor || 'sistem', aksi: aksi, detail: typeof detail === 'string' ? detail.slice(0, 2000) : JSON.stringify(CC.redaksi(detail || {})).slice(0, 2000) });
};
CC.POLA_RAHASIA = /(token|password|sandi|secret|rahasia|api[_-]?key|hash|salt|pin|credential)/i;
CC.redaksi = function (o, d) {
  d = d || 0; if (o === null || typeof o !== 'object' || d > 4) return o;
  if (Array.isArray(o)) return o.map(function (x) { return CC.redaksi(x, d + 1); });
  var r = {}; Object.keys(o).forEach(function (k) { r[k] = CC.POLA_RAHASIA.test(k) && k !== 'kode_produk' ? '[DISAMARKAN]' : CC.redaksi(o[k], d + 1); }); return r;
};
CC.semua = function (t) { return CC.env.db.all(t); };
CC.cari = function (t, fn) { var a = CC.env.db.all(t); for (var i = 0; i < a.length; i++) if (fn(a[i])) return a[i]; return null; };
CC.saring = function (t, fn) { return CC.env.db.all(t).filter(fn); };
CC.setelan = function () {
  if (CC._SET) return CC._SET;
  var o = {}; CC.semua('site_settings').forEach(function (r) { if (r.key) o[r.key] = r.value; });
  CC._SET = o; return o;
};
CC.setelanPublik = function () { var s = CC.setelan(), o = {}; CC.SETTING_PUBLIK.forEach(function (k) { if (s[k] !== undefined) o[k] = s[k]; }); return o; };
CC.userByEmail = function (email) { email = CC.low(email); return CC.cari('users', function (r) { return CC.low(r.email) === email; }); };
CC.me = function (u) {
  var lengkap = !!(u.nama && u.nomor_hp && u.email && u.foto_url);
  return { id: u.id, email: u.email, nama: u.nama, nomor_hp: u.nomor_hp, role: u.role, foto_url: CC.gambar(u.foto_url), punya_pin: !!u.pin_hash, google: !!u.google_id, profil_lengkap: lengkap };
};
CC.hak = function (uid) { var o = {}; CC.saring('entitlements', function (e) { return e.user_id === uid; }).forEach(function (e) { o[e.product_id] = e.sumber || 'redeem'; }); return o; };
CC.isiBundle = function (bid) { return CC.saring('bundle_items', function (b) { return b.bundle_id === bid; }).map(function (b) { return b.product_id; }); };

/* Ringkasan produk (kartu katalog) */
CC.jumlahMateri = function () {
  var n = {}; CC.semua('lessons').forEach(function (l) { n[l.product_id] = (n[l.product_id] || 0) + 1; });
  var b = {}; CC.semua('batches').forEach(function (x) { b[x.id] = x.product_id; });
  var s = {}; CC.semua('bootcamp_sessions').forEach(function (x) { var pid = b[x.batch_id]; if (pid) s[pid + '|' + x.batch_id] = (s[pid + '|' + x.batch_id] || 0) + 1; });
  Object.keys(s).forEach(function (k) { var pid = k.split('|')[0]; n[pid] = Math.max(n[pid] || 0, s[k]); });
  CC.semua('bundle_items').forEach(function (x) { n[x.bundle_id] = (n[x.bundle_id] || 0) + 1; });
  return n;
};
CC.kartuProduk = function (p, hak, jm) {
  var gratis = p.label_akses === 'gratis' || CC.num(p.harga) === 0;
  var akses = hak && hak[p.id] ? 'dimiliki' : (gratis ? 'gratis' : 'beli');
  return {
    id: p.id, type: p.type, level: p.level || 'pemula', judul: p.judul, harga: CC.num(p.harga), deskripsi: p.deskripsi,
    thumbnail_url: CC.gambar(p.thumbnail_url), ikon: p.ikon || '', featured: CC.bool(p.featured), urutan: CC.num(p.urutan, 999),
    link_beli: p.link_beli || '', akses: akses, gratis: gratis, jumlah: (jm && jm[p.id]) || 0,
    file_url: akses === 'dimiliki' && p.type === 'dokumen' ? p.file_url : ''
  };
};
CC.katalog = function (hak) {
  var jm = CC.jumlahMateri();
  return CC.urut(CC.saring('products', function (p) { return p.status !== 'nonaktif'; })).map(function (p) { return CC.kartuProduk(p, hak, jm); });
};
CC.pengumuman = function (target) {
  var now = CC.env.nowMs();
  return CC.saring('announcements', function (a) {
    if (!CC.bool(a.aktif)) return false;
    if (a.tampil_untuk && a.tampil_untuk !== 'semua' && a.tampil_untuk !== target) return false;
    if (a.mulai && CC.ms(a.mulai) > now) return false;
    if (a.selesai && CC.ms(a.selesai) < now) return false;
    return true;
  }).map(function (a) { return { id: a.id, judul: a.judul, isi: a.isi, link: a.link, bisa_ditutup: a.bisa_ditutup === '' ? true : CC.bool(a.bisa_ditutup) }; });
};
CC.pameran = function (batas) {
  var b = {}; CC.semua('batches').forEach(function (x) { b[x.id] = x.nama; });
  var list = CC.saring('showcase', function (s) { return s.status === 'tayang'; }).sort(function (x, y) { return String(y.dibuat_pada).localeCompare(String(x.dibuat_pada)); });
  if (batas) list = list.slice(0, batas);
  return list.map(function (s) { return { id: s.id, judul: s.judul, deskripsi: s.deskripsi, link_webapp: s.link_webapp, gambar: String(s.gambar_urls || '').split(/\s*\n\s*|\s*,\s*/).filter(Boolean).map(CC.gambar), testimoni: s.testimoni, nama: s.nama_member, batch: b[s.batch_id] || '', batch_id: s.batch_id }; });
};

/* ============================================================
 * 4. AKSI PUBLIK
 * ============================================================ */
CC.def('pub.boot', { publik: true }, function (ctx) {
  var hak = ctx.u ? CC.hak(ctx.u.id) : null;
  return {
    setelan: CC.setelanPublik(),
    google_client_id: CC.env.prop('GOOGLE_CLIENT_ID'),
    bagian: CC.urut(CC.saring('landing_sections', function (s) { return CC.bool(s.aktif); })).map(function (s) { return { id: s.id, tipe: s.tipe, judul: s.judul, subjudul: s.subjudul }; }),
    pengumuman: CC.pengumuman(ctx.u ? 'member' : 'guest'),
    produk: CC.katalog(hak),
    pameran: CC.pameran(6),
    testimoni: CC.urut(CC.saring('testimonials', function (t) { return CC.bool(t.aktif); })).map(function (t) { return { id: t.id, nama: t.nama, peran: t.peran, isi: t.isi, rating: CC.num(t.rating, 5), foto_url: CC.gambar(t.foto_url) }; }),
    faq: CC.urut(CC.saring('faq', function (f) { return CC.bool(f.aktif); })).map(function (f) { return { id: f.id, q: f.pertanyaan, a: f.jawaban, kategori: f.kategori }; })
  };
});

CC.def('pub.produk', { publik: true }, function (ctx, p) {
  var pr = CC.env.db.get('products', p.id);
  if (!pr || pr.status === 'nonaktif') throw CC.err('NOT_FOUND', 'Produk tidak ditemukan.');
  var hak = ctx.u ? CC.hak(ctx.u.id) : null, jm = CC.jumlahMateri();
  var out = CC.kartuProduk(pr, hak, jm);
  out.materi = CC.urut(CC.saring('lessons', function (l) { return l.product_id === pr.id; })).map(function (l) { return { id: l.id, judul: l.judul, bab: l.bab, durasi: CC.num(l.durasi_detik), pratinjau: CC.bool(l.pratinjau) }; });
  out.isi_bundle = pr.type === 'bundle' ? CC.isiBundle(pr.id).map(function (id) { var x = CC.env.db.get('products', id); return x ? CC.kartuProduk(x, hak, jm) : null; }).filter(Boolean) : [];
  if (pr.type === 'bootcamp') {
    var batch = CC.batchTerbuka(pr.id) || CC.cari('batches', function (b) { return b.product_id === pr.id; });
    out.batch = batch ? { nama: batch.nama, status: batch.status, kuota: CC.num(batch.kuota, CC.KUOTA_DEFAULT), terisi: CC.hitungAktif(batch.id) } : null;
    out.sesi = batch ? CC.sesiBatch(batch.id).map(function (s) { return { pertemuan: s.pertemuan, topik: s.topik, jadwal: s.jadwal }; }) : [];
  }
  return out;
});

CC.def('pub.pameran', { publik: true }, function () { return CC.pameran(0); });

/* ============================================================
 * 5. AUTENTIKASI
 * ============================================================ */
CC.validasiDaftar = function (p, perluPin) {
  var f = {};
  if (!CC.teks(p.nama)) f.nama = 'Nama wajib diisi.';
  if (!CC.emailValid(p.email)) f.email = 'Email tidak valid.';
  var hp = CC.normHp(p.nomor_hp); if (!/^08\d{7,12}$/.test(hp)) f.nomor_hp = 'Nomor HP tidak valid (contoh 081234567890).';
  if (perluPin && !/^\d{6}$/.test(String(p.pin || ''))) f.pin = 'PIN harus 6 digit angka.';
  if (Object.keys(f).length) throw CC.err('VALIDATION', 'Periksa kembali isian Anda.', f);
};
CC.hasilMasuk = function (u, perangkat) {
  CC.tambah('login_sessions', { user_id: u.id, last_active: CC.wib(), perangkat: CC.teks(perangkat, 120) }, u);
  return { token: CC.buatToken(u), me: CC.me(u) };
};

CC.def('auth.daftar', { publik: true, tulis: true }, function (ctx, p) {
  CC.validasiDaftar(p, true);
  if (CC.userByEmail(p.email)) throw CC.err('VALIDATION', 'Email sudah terdaftar. Silakan masuk.', { email: 'Email sudah terdaftar.' });
  var jumlah = CC.semua('users').length;
  var u = CC.tambah('users', { email: CC.low(p.email), nomor_hp: CC.normHp(p.nomor_hp), nama: CC.teks(p.nama, 80), role: jumlah === 0 ? 'super_admin' : 'peserta', pin_hash: CC.buatPin(p.pin), status: 'aktif' });
  CC.log(u.email, 'daftar', 'Akun baru' + (jumlah === 0 ? ' (super admin pertama)' : ''));
  return CC.hasilMasuk(u, p.perangkat);
});

CC.def('auth.login', { publik: true, tulis: true }, function (ctx, p) {
  var email = CC.low(p.email), kunci = 'LG_' + email;
  var sampai = CC.batas.terkunci(kunci);
  if (sampai) throw CC.err('LOCKED', 'Terlalu banyak percobaan. Coba lagi pukul ' + CC.wib(sampai).slice(11, 16) + ' WIB.', { sampai: sampai });
  var u = CC.userByEmail(email);
  if (!u || !u.pin_hash || !CC.cekPin(String(p.pin || ''), u.pin_hash)) {
    var s = CC.batas.gagal(kunci);
    return CC.tolak(CC.err('VALIDATION', u && !u.pin_hash ? 'Akun ini dibuat dengan Google. Gunakan tombol "Lanjut dengan Google".' : 'Email atau PIN salah. Sisa ' + Math.max(0, CC.REDEEM_MAKS - s.n) + ' percobaan.', { pin: 'Email atau PIN salah.' }));
  }
  if (u.status === 'nonaktif') throw CC.err('FORBIDDEN', 'Akun dinonaktifkan. Hubungi admin.');
  CC.batas.reset(kunci);
  return CC.hasilMasuk(u, p.perangkat);
});

CC.def('auth.google', { publik: true, tulis: true, praLock: function (ctx, p) {
  var g = CC.env.verifikasiGoogle(p.credential);
  if (!g || !g.email) throw CC.err('AUTH_REQUIRED', 'Login Google gagal diverifikasi. Coba lagi.');
  p._g = g;
} }, function (ctx, p) {
  var g = p._g, u = CC.userByEmail(g.email);
  if (!u) {
    if (p.mode !== 'daftar') throw CC.err('NOT_FOUND', 'Email ' + g.email + ' belum terdaftar. Silakan daftar terlebih dahulu.');
    var hp = CC.normHp(p.nomor_hp);
    if (!/^08\d{7,12}$/.test(hp)) throw CC.err('VALIDATION', 'Isi nomor HP yang valid sebelum daftar dengan Google.', { nomor_hp: 'Nomor HP wajib diisi.' });
    var jumlah = CC.semua('users').length;
    u = CC.tambah('users', { email: CC.low(g.email), nomor_hp: hp, nama: CC.teks(g.name || g.email.split('@')[0], 80), role: jumlah === 0 ? 'super_admin' : 'peserta', google_id: g.sub, foto_url: g.picture || '', status: 'aktif' });
    CC.log(u.email, 'daftar', 'Akun baru via Google');
  } else {
    if (u.status === 'nonaktif') throw CC.err('FORBIDDEN', 'Akun dinonaktifkan. Hubungi admin.');
    var patch = {}; if (!u.google_id) patch.google_id = g.sub; if (!u.foto_url && g.picture) patch.foto_url = g.picture;
    if (Object.keys(patch).length) u = CC.ubah('users', u.id, patch, u);
  }
  return CC.hasilMasuk(u, p.perangkat);
});

CC.def('auth.ping', { roles: PERAN_MEMBER }, function () { return { ok: 1 }; });

/* Boot member: semua kebutuhan kerangka + kartu Beranda dalam 1 panggilan */
CC.def('auth.boot', { roles: PERAN_MEMBER }, function (ctx) {
  var u = ctx.u, hak = CC.hak(u.id), ids = Object.keys(hak);
  var produk = {}; CC.semua('products').forEach(function (p) { produk[p.id] = p; });
  var fullAkses = ids.some(function (id) { return produk[id] && produk[id].type === 'bundle'; });
  // bootcamp aktif + persentase kehadiran
  var bc = CC.bootcampSaya(u.id).filter(function (m) { return m.status === 'aktif' && m.batch_status !== 'selesai'; })[0] || null;
  var pesanan = CC.saring('orders', function (o) { return CC.low(o.email) === CC.low(u.email) && o.status === 'pending'; }).length;
  var paidBelum = CC.saring('orders', function (o) {
    return CC.low(o.email) === CC.low(u.email) && o.status === 'paid' && !CC.cari('redemptions', function (r) { return CC.low(r.email) === CC.low(u.email) && r.product_id === o.product_id; });
  }).length;
  // lanjutkan belajar
  var prog = CC.saring('progress', function (r) { return r.user_id === u.id; }).sort(function (a, b) { return String(b.updated_at).localeCompare(String(a.updated_at)); })[0];
  var lanjut = null;
  if (prog) {
    var l = CC.env.db.get('lessons', prog.lesson_id), pr = l && produk[l.product_id];
    if (l && pr) {
      var total = CC.saring('lessons', function (x) { return x.product_id === pr.id; }).length;
      var selesai = CC.saring('progress', function (x) { return x.user_id === u.id && x.product_id === pr.id && CC.bool(x.selesai); }).length;
      lanjut = { product_id: pr.id, produk: pr.judul, lesson_id: l.id, judul: l.judul, urutan: CC.num(l.urutan), last_sec: CC.num(prog.last_sec), persen_kelas: total ? Math.round(selesai * 100 / total) : 0 };
    }
  }
  return {
    me: CC.me(u),
    badge: { full_akses: fullAkses, profil_lengkap: CC.me(u).profil_lengkap },
    stat: {
      produk_aktif: ids.filter(function (id) { return produk[id] && produk[id].type !== 'bundle'; }).length,
      bootcamp: bc ? { nama: bc.nama, persen: bc.persen, hadir: bc.hadir, total: bc.total } : null,
      pesanan_menunggu: pesanan, belum_redeem: paidBelum
    },
    lanjut: lanjut,
    pengumuman: CC.pengumuman('member'),
    akses_cepat: CC.urut(CC.saring('quick_links', function (q) { return CC.bool(q.aktif); })).map(function (q) { return { id: q.id, label: q.label, ikon: q.ikon, url: q.url }; }),
    hak: hak
  };
});

/* ============================================================
 * 6. PROFIL
 * ============================================================ */
CC.def('profil.simpan', { roles: PERAN_MEMBER, tulis: true, praLock: function (ctx, p) {
  if (p.foto && p.foto.data) { var f = CC.env.simpanFile(p.foto, 'profil'); p.foto_url = f.url; }
  delete p.foto;
} }, function (ctx, p) {
  var f = {};
  if (!CC.teks(p.nama)) f.nama = 'Nama wajib diisi.';
  var hp = CC.normHp(p.nomor_hp); if (!/^08\d{7,12}$/.test(hp)) f.nomor_hp = 'Nomor HP tidak valid.';
  if (Object.keys(f).length) throw CC.err('VALIDATION', 'Periksa kembali isian Anda.', f);
  var patch = { nama: CC.teks(p.nama, 80), nomor_hp: hp };
  if (p.foto_url) patch.foto_url = p.foto_url;
  return CC.me(CC.ubah('users', ctx.u.id, patch, ctx.u));
});
CC.def('profil.pin', { roles: PERAN_MEMBER, tulis: true }, function (ctx, p) {
  var u = ctx.u;
  if (u.pin_hash && !CC.cekPin(String(p.pin_lama || ''), u.pin_hash)) throw CC.err('VALIDATION', 'PIN lama salah.', { pin_lama: 'PIN lama salah.' });
  if (!/^\d{6}$/.test(String(p.pin_baru || ''))) throw CC.err('VALIDATION', 'PIN baru harus 6 digit angka.', { pin_baru: 'PIN harus 6 digit.' });
  CC.ubah('users', u.id, { pin_hash: CC.buatPin(p.pin_baru) }, u);
  return { pesan: 'PIN berhasil diubah.' };
});
CC.def('profil.google', { roles: PERAN_MEMBER, tulis: true, praLock: function (ctx, p) {
  var g = CC.env.verifikasiGoogle(p.credential); if (!g) throw CC.err('VALIDATION', 'Verifikasi Google gagal.'); p._g = g;
} }, function (ctx, p) {
  if (CC.low(p._g.email) !== CC.low(ctx.u.email)) throw CC.err('VALIDATION', 'Akun Google harus memakai email yang sama (' + ctx.u.email + ').');
  return CC.me(CC.ubah('users', ctx.u.id, { google_id: p._g.sub, foto_url: ctx.u.foto_url || p._g.picture || '' }, ctx.u));
});

/* ============================================================
 * 7. REDEEM TOKEN & PRODUK GRATIS
 * ============================================================ */
CC.beriHak = function (u, productId, sumber) {
  var sudah = CC.cari('entitlements', function (e) { return e.user_id === u.id && e.product_id === productId; });
  if (sudah) return false;
  CC.tambah('entitlements', { user_id: u.id, product_id: productId, sumber: sumber, granted_at: CC.wib() }, u);
  return true;
};
CC.bukaProduk = function (u, pr, sumber) {
  var dibuka = [pr.id], hasil = { produk: [], batch: [] };
  CC.beriHak(u, pr.id, sumber);
  if (pr.type === 'bundle') CC.isiBundle(pr.id).forEach(function (id) { if (CC.beriHak(u, id, 'bundle')) dibuka.push(id); else if (dibuka.indexOf(id) === -1) dibuka.push(id); });
  dibuka.forEach(function (id) {
    var x = CC.env.db.get('products', id); if (!x) return;
    hasil.produk.push({ id: x.id, judul: x.judul, type: x.type });
    if (x.type === 'bootcamp') { var b = CC.batchTerbuka(x.id) || CC.batchPenuh(x.id); if (b) { var m = CC.daftarBatch(u, b); hasil.batch.push({ nama: b.nama, status: m.status, nomor: m.posisi }); } }
  });
  return hasil;
};

CC.def('redeem.info', { roles: PERAN_MEMBER }, function (ctx) {
  var u = ctx.u, hak = CC.hak(u.id), produk = {}; CC.semua('products').forEach(function (p) { produk[p.id] = p; });
  var kunci = 'RL_' + CC.low(u.email), st = CC.batas.status(kunci);
  return {
    email: u.email,
    terkunci_sampai: CC.batas.terkunci(kunci),
    sisa: Math.max(0, CC.REDEEM_MAKS - (st.n || 0)),
    riwayat: CC.saring('redemptions', function (r) { return CC.low(r.email) === CC.low(u.email); }).sort(function (a, b) { return String(b.redeemed_at).localeCompare(String(a.redeemed_at)); })
      .map(function (r) { var p = produk[r.product_id]; return { judul: p ? p.judul : '(produk dihapus)', type: p ? p.type : '', waktu: r.redeemed_at }; }),
    gratis: CC.katalog(hak).filter(function (p) { return p.gratis && p.akses !== 'dimiliki'; })
  };
});

CC.def('redeem.tukar', { roles: PERAN_MEMBER, tulis: true }, function (ctx, p) {
  var u = ctx.u, email = CC.low(u.email), token = CC.up(p.token), kunci = 'RL_' + email;
  if (p.email && CC.low(p.email) !== email) throw CC.err('VALIDATION', 'Email harus sama dengan email akun yang sedang masuk.', { email: 'Email tidak cocok.' });
  var sampai = CC.batas.terkunci(kunci);
  if (sampai) throw CC.err('LOCKED', 'Redeem dikunci sementara karena 5 kali salah.', { sampai: sampai });
  if (!token) throw CC.err('VALIDATION', 'Masukkan token.', { token: 'Token wajib diisi.' });
  var pr = CC.cari('products', function (x) { return CC.up(x.kode_produk) === token; });
  var order = CC.cari('orders', function (o) {
    if (CC.low(o.email) !== email || o.status !== 'paid') return false;
    return pr ? o.product_id === pr.id : (o.token && CC.up(o.token) === token);
  });
  if (!pr && order) pr = CC.env.db.get('products', order.product_id);
  if (!pr || !order) {
    var s = CC.batas.gagal(kunci), sisa = Math.max(0, CC.REDEEM_MAKS - s.n);
    CC.log(email, 'redeem_gagal', { token_awal: token.slice(0, 5), alasan: !pr ? 'token tidak dikenal' : 'tidak ada order paid' });
    if (s.sampai) return CC.tolak(CC.err('LOCKED', 'Redeem dikunci 15 menit karena 5 kali salah.', { sampai: s.sampai }));
    return CC.tolak(CC.err('VALIDATION', !pr ? 'Token tidak dikenali.' : 'Belum ada pembelian lunas untuk email ' + email + ' pada produk ini.', { token: (!pr ? 'Token salah' : 'Order tidak ditemukan') + ' · sisa ' + sisa + ' dari ' + CC.REDEEM_MAKS + ' percobaan', sisa: sisa }));
  }
  if (CC.cari('redemptions', function (r) { return CC.low(r.email) === email && r.product_id === pr.id; })) throw CC.err('VALIDATION', 'Token ini sudah pernah Anda redeem. Produknya sudah ada di akun Anda.', { token: 'Sudah pernah diredeem.' });
  CC.batas.reset(kunci);
  CC.tambah('redemptions', { email: email, product_id: pr.id, user_id: u.id, redeemed_at: CC.wib() }, u);
  var hasil = CC.bukaProduk(u, pr, 'redeem');
  CC.log(email, 'redeem', pr.judul);
  return hasil;
});

CC.def('gratis.klaim', { roles: PERAN_MEMBER, tulis: true }, function (ctx, p) {
  var pr = CC.env.db.get('products', p.product_id);
  if (!pr || pr.status === 'nonaktif') throw CC.err('NOT_FOUND', 'Produk tidak ditemukan.');
  if (!(pr.label_akses === 'gratis' || CC.num(pr.harga) === 0)) throw CC.err('FORBIDDEN', 'Produk ini berbayar. Silakan beli lalu redeem token.');
  return CC.bukaProduk(ctx.u, pr, 'gratis');
});

/* ============================================================
 * 8. KELAS VIDEO, PROGRES, CATATAN
 * ============================================================ */
CC.def('kelas.saya', { roles: PERAN_MEMBER }, function (ctx) {
  var u = ctx.u, hak = CC.hak(u.id), adm = PERAN_ADMIN.indexOf(u.role) > -1;
  var hitung = {}; CC.semua('lessons').forEach(function (l) { hitung[l.product_id] = (hitung[l.product_id] || 0) + 1; });
  var selesai = {}, terakhir = {};
  CC.saring('progress', function (r) { return r.user_id === u.id; }).forEach(function (r) {
    if (CC.bool(r.selesai)) selesai[r.product_id] = (selesai[r.product_id] || 0) + 1;
    if (!terakhir[r.product_id] || String(r.updated_at) > terakhir[r.product_id]) terakhir[r.product_id] = String(r.updated_at);
  });
  return CC.urut(CC.saring('products', function (p) { return p.type === 'kelas' && p.status !== 'nonaktif' && (hak[p.id] || adm); })).map(function (p) {
    var t = hitung[p.id] || 0, s = selesai[p.id] || 0;
    return { id: p.id, judul: p.judul, level: p.level || 'pemula', ikon: p.ikon, thumbnail_url: CC.gambar(p.thumbnail_url), total: t, selesai: s, persen: t ? Math.round(s * 100 / t) : 0, terakhir: terakhir[p.id] || '' };
  }).sort(function (a, b) { return b.terakhir.localeCompare(a.terakhir); });
});

CC.def('kelas.buka', { roles: PERAN_MEMBER }, function (ctx, p) {
  var u = ctx.u, pr = CC.env.db.get('products', p.product_id);
  if (!pr) throw CC.err('NOT_FOUND', 'Kelas tidak ditemukan.');
  var boleh = CC.hak(u.id)[pr.id] || PERAN_ADMIN.indexOf(u.role) > -1;
  var materi = CC.urut(CC.saring('lessons', function (l) { return l.product_id === pr.id; }));
  var prog = {}; CC.saring('progress', function (r) { return r.user_id === u.id && r.product_id === pr.id; }).forEach(function (r) { prog[r.lesson_id] = { persen: CC.num(r.persen), last_sec: CC.num(r.last_sec), selesai: CC.bool(r.selesai), t: r.updated_at }; });
  var cat = {}; if (boleh) CC.saring('notes', function (n) { return n.user_id === u.id; }).forEach(function (n) { cat[n.lesson_id] = { isi: n.isi, t: n.diubah_pada }; });
  var akhir = null; Object.keys(prog).forEach(function (k) { if (!akhir || String(prog[k].t) > String(prog[akhir].t)) akhir = k; });
  return {
    id: pr.id, judul: pr.judul, level: pr.level, boleh: !!boleh, link_beli: pr.link_beli,
    materi: materi.map(function (l) { return { id: l.id, judul: l.judul, bab: l.bab, urutan: CC.num(l.urutan), durasi: CC.num(l.durasi_detik), youtube_id: (boleh || CC.bool(l.pratinjau)) ? l.youtube_id : '', pratinjau: CC.bool(l.pratinjau) }; }),
    progres: prog, catatan: cat, terakhir: akhir
  };
});

CC.def('progres.simpan', { roles: PERAN_MEMBER, tulis: true }, function (ctx, p) {
  var u = ctx.u, l = CC.env.db.get('lessons', p.lesson_id);
  if (!l) throw CC.err('NOT_FOUND', 'Materi tidak ditemukan.');
  if (!CC.hak(u.id)[l.product_id] && PERAN_ADMIN.indexOf(u.role) === -1) throw CC.err('FORBIDDEN', 'Anda belum memiliki kelas ini.');
  var persen = Math.max(0, Math.min(100, Math.round(CC.num(p.persen)))), lama = CC.cari('progress', function (r) { return r.user_id === u.id && r.lesson_id === l.id; });
  var sudahSelesai = !!(lama && CC.bool(lama.selesai));
  var selesai = (lama && CC.bool(lama.selesai)) || persen >= 90 || p.selesai === true;
  if (p.selesai === false && p.manual) selesai = false;
  var baru = { persen: Math.max(persen, lama ? CC.num(lama.persen) : 0), last_sec: Math.round(CC.num(p.last_sec)), selesai: selesai, manual: !!p.manual || (lama ? CC.bool(lama.manual) : false), updated_at: CC.wib() };
  if (lama) CC.ubah('progress', lama.id, baru, u); else CC.tambah('progress', Object.assign({ user_id: u.id, lesson_id: l.id, product_id: l.product_id }, baru), u);
  return { lesson_id: l.id, selesai: selesai, baru_selesai: selesai && !sudahSelesai, persen: baru.persen };
});

CC.def('catatan.simpan', { roles: PERAN_MEMBER, tulis: true }, function (ctx, p) {
  var u = ctx.u, isi = CC.teks(p.isi, 20000), lama = CC.cari('notes', function (n) { return n.user_id === u.id && n.lesson_id === p.lesson_id; });
  if (!CC.env.db.get('lessons', p.lesson_id)) throw CC.err('NOT_FOUND', 'Materi tidak ditemukan.');
  if (lama) CC.ubah('notes', lama.id, { isi: isi }, u); else CC.tambah('notes', { user_id: u.id, lesson_id: p.lesson_id, isi: isi }, u);
  return { t: CC.wib() };
});

/* ============================================================
 * 9. BOOTCAMP, ABSENSI, KARYA, SERTIFIKAT
 * ============================================================ */
CC.sesiBatch = function (bid) { return CC.saring('bootcamp_sessions', function (s) { return s.batch_id === bid; }).sort(function (a, b) { return CC.num(a.pertemuan) - CC.num(b.pertemuan); }); };
CC.hitungAktif = function (bid) { return CC.saring('batch_members', function (m) { return m.batch_id === bid && m.status === 'aktif'; }).length; };
CC.batchTerbuka = function (pid) {
  return CC.saring('batches', function (b) { return b.product_id === pid && b.status === 'dibuka'; }).sort(function (a, b) { return String(a.mulai || a.dibuat_pada).localeCompare(String(b.mulai || b.dibuat_pada)); })[0] || null;
};
CC.batchPenuh = function (pid) {   // batch penuh terbaru → pendaftar masuk antrean
  return CC.saring('batches', function (b) { return b.product_id === pid && b.status === 'penuh'; }).sort(function (a, b) { return String(b.mulai || b.dibuat_pada).localeCompare(String(a.mulai || a.dibuat_pada)); })[0] || null;
};
CC.daftarBatch = function (u, b) {
  var ada = CC.cari('batch_members', function (m) { return m.batch_id === b.id && m.user_id === u.id; });
  if (ada) return { status: ada.status, posisi: CC.num(ada.nomor), baru: false };
  // peserta yang sudah aktif/antre di batch lain untuk produk yang sama tidak didaftarkan ganda
  var lain = CC.cari('batch_members', function (m) { var x = CC.env.db.get('batches', m.batch_id); return m.user_id === u.id && x && x.product_id === b.product_id && x.status !== 'selesai'; });
  if (lain) return { status: lain.status, posisi: CC.num(lain.nomor), baru: false };
  var kuota = CC.num(b.kuota, CC.KUOTA_DEFAULT), aktif = CC.hitungAktif(b.id);
  var target = b;
  if (aktif >= kuota) {           // penuh → cari batch berikutnya yang masih dibuka & ada tempat
    var lainBuka = CC.saring('batches', function (x) { return x.id !== b.id && x.product_id === b.product_id && x.status === 'dibuka' && CC.hitungAktif(x.id) < CC.num(x.kuota, CC.KUOTA_DEFAULT); })[0];
    if (lainBuka) { target = lainBuka; kuota = CC.num(lainBuka.kuota, CC.KUOTA_DEFAULT); aktif = CC.hitungAktif(lainBuka.id); }
  }
  var status = aktif < kuota ? 'aktif' : 'antrean';
  var nomor = status === 'aktif' ? aktif + 1 : CC.saring('batch_members', function (m) { return m.batch_id === target.id && m.status === 'antrean'; }).length + 1;
  CC.tambah('batch_members', { batch_id: target.id, user_id: u.id, status: status, didaftarkan_pada: CC.wib(), nomor: nomor }, u);
  if (status === 'aktif' && aktif + 1 >= kuota) CC.ubah('batches', target.id, { status: 'penuh' }, u);
  CC.antreNotifBatch(u, target, status, nomor);
  return { status: status, posisi: nomor, baru: true, batch: target.nama };
};
CC.fmtJadwal = function (s) {
  var ms = CC.ms(s); if (!ms) return String(s || '-');
  var d = new Date(ms + 7 * 3600e3), hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][d.getUTCDay()];
  var bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][d.getUTCMonth()];
  return hari + ', ' + d.getUTCDate() + ' ' + bln + ' ' + d.getUTCFullYear() + ' · ' + CC.pad(d.getUTCHours(), 2) + '.' + CC.pad(d.getUTCMinutes(), 2) + ' WIB';
};
CC.antreNotif = function (u, pesan, subjek) {
  if (!u.nomor_hp && !u.email) return;
  CC.tambah('notif_queue', { kanal: u.nomor_hp ? 'wa' : 'email', tujuan: u.nomor_hp || '', email: u.email || '', subjek: subjek || 'Info EdGas', pesan: pesan, status: 'antri', percobaan: 0 });
  CC.env.nq && CC.env.nq();
};
CC.antreNotifBatch = function (u, b, status, nomor) {
  var set = CC.setelan(), portal = set.portal_url || '';
  var hak = CC.hak(u.id), kelas = CC.saring('products', function (p) { return hak[p.id] && p.type === 'kelas'; }).map(function (p) { return '• ' + p.judul; });
  var jadwal = CC.sesiBatch(b.id).map(function (s) { return 'Pertemuan ' + s.pertemuan + ': ' + CC.fmtJadwal(s.jadwal) + (s.topik ? ' — ' + s.topik : ''); });
  var pesan = 'Halo ' + (u.nama || '') + ' 👋\n\n' + (status === 'aktif'
    ? 'Pendaftaran *' + b.nama + '* berhasil. Anda peserta aktif nomor ' + nomor + '.'
    : '*' + b.nama + '* sudah penuh. Anda masuk *antrean #' + nomor + '* dan akan diberi tahu saat batch berikutnya dibuka.') +
    (jadwal.length ? '\n\n*Jadwal pertemuan:*\n' + jadwal.join('\n') : '') +
    (kelas.length ? '\n\n*Akses kelas aktif:*\n' + kelas.join('\n') : '') +
    '\n\nMasuk ke portal' + (portal ? ' ' + portal : '') + ' dengan email ' + u.email + ', lalu buka menu *Bootcamp* untuk absensi dan materi.\n\n— ' + (set.brand_nama || 'EdGas by yipsstudio');
  CC.antreNotif(u, pesan, 'Pendaftaran ' + b.nama);
};
CC.bootcampSaya = function (uid) {
  var now = CC.env.nowMs();
  return CC.saring('batch_members', function (m) { return m.user_id === uid; }).map(function (m) {
    var b = CC.env.db.get('batches', m.batch_id); if (!b) return null;
    var sesi = CC.sesiBatch(b.id), hadirIds = {};
    CC.saring('attendance', function (a) { return a.user_id === uid && a.batch_id === b.id; }).forEach(function (a) { hadirIds[a.session_id] = a.waktu; });
    var hadir = Object.keys(hadirIds).length, total = sesi.length;
    var berikut = sesi.filter(function (s) { return CC.ms(s.jadwal) + CC.num(s.durasi_menit, 120) * 60e3 > now; })[0] || null;
    var antre = m.status === 'antrean' ? CC.saring('batch_members', function (x) { return x.batch_id === b.id && x.status === 'antrean' && String(x.didaftarkan_pada) < String(m.didaftarkan_pada); }).length + 1 : 0;
    var pr = CC.env.db.get('products', b.product_id);
    return {
      batch_id: b.id, nama: b.nama, produk: pr ? pr.judul : '', status: m.status, batch_status: b.status, antre: antre, link_ruang: m.status === 'aktif' ? b.link_ruang : '',
      hadir: hadir, total: total, persen: total ? Math.round(hadir * 100 / total) : 0,
      sesi: sesi.map(function (s) {
        var mulai = CC.ms(s.jadwal), akhir = mulai + CC.num(s.durasi_menit, 120) * 60e3;
        return { id: s.id, pertemuan: CC.num(s.pertemuan), topik: s.topik, jadwal: s.jadwal, label: CC.fmtJadwal(s.jadwal), link_rekaman: m.status === 'aktif' ? s.link_rekaman : '', hadir: !!hadirIds[s.id], buka: now >= mulai - 15 * 60e3 && now <= akhir, lewat: now > akhir };
      }),
      berikut: berikut ? { id: berikut.id, label: CC.fmtJadwal(berikut.jadwal), pertemuan: CC.num(berikut.pertemuan) } : null
    };
  }).filter(Boolean);
};

CC.def('bootcamp.data', { roles: PERAN_MEMBER }, function (ctx) {
  var u = ctx.u, hak = CC.hak(u.id), saya = CC.bootcampSaya(u.id);
  var karya = {}; CC.saring('showcase', function (s) { return s.user_id === u.id; }).forEach(function (s) { karya[s.batch_id] = { id: s.id, judul: s.judul, status: s.status, catatan_admin: s.catatan_admin }; });
  var sert = {}; CC.saring('certificates', function (c) { return c.user_id === u.id; }).forEach(function (c) { sert[c.batch_id] = { id: c.id, nomor: c.nomor }; });
  saya.forEach(function (b) { b.karya = karya[b.batch_id] || null; b.sertifikat = sert[b.batch_id] || null; });
  var jm = CC.jumlahMateri();
  var program = CC.urut(CC.saring('products', function (p) { return p.type === 'bootcamp' && p.status !== 'nonaktif'; })).map(function (p) {
    var k = CC.kartuProduk(p, hak, jm), b = CC.batchTerbuka(p.id);
    k.batch = b ? { nama: b.nama, terisi: CC.hitungAktif(b.id), kuota: CC.num(b.kuota, CC.KUOTA_DEFAULT) } : null;
    k.kurikulum = b ? CC.sesiBatch(b.id).map(function (s) { return { pertemuan: s.pertemuan, topik: s.topik, label: CC.fmtJadwal(s.jadwal) }; }) : [];
    return k;
  });
  return { batch: saya, program: program };
});

CC.def('bootcamp.gabung', { roles: PERAN_MEMBER, tulis: true }, function (ctx, p) {
  var kode = CC.up(p.kode_batch), b = CC.cari('batches', function (x) { return CC.up(x.kode_batch) === kode; });
  if (!b) throw CC.err('VALIDATION', 'Kode batch tidak ditemukan.', { kode_batch: 'Kode batch salah.' });
  if (b.status === 'selesai') throw CC.err('VALIDATION', 'Batch ini sudah selesai.', { kode_batch: 'Batch sudah selesai.' });
  if (!CC.hak(ctx.u.id)[b.product_id] && PERAN_ADMIN.indexOf(ctx.u.role) === -1) throw CC.err('FORBIDDEN', 'Anda belum memiliki akses bootcamp ini. Redeem token pembelian terlebih dahulu.');
  return CC.daftarBatch(ctx.u, b);
});

CC.def('bootcamp.hadir', { roles: PERAN_MEMBER, tulis: true }, function (ctx, p) {
  var u = ctx.u, s = CC.env.db.get('bootcamp_sessions', p.session_id);
  if (!s) throw CC.err('NOT_FOUND', 'Sesi tidak ditemukan.');
  var m = CC.cari('batch_members', function (x) { return x.batch_id === s.batch_id && x.user_id === u.id && x.status === 'aktif'; });
  if (!m) throw CC.err('FORBIDDEN', 'Anda bukan peserta aktif batch ini.');
  var now = CC.env.nowMs(), mulai = CC.ms(s.jadwal), akhir = mulai + CC.num(s.durasi_menit, 120) * 60e3;
  if (now < mulai - 15 * 60e3) throw CC.err('VALIDATION', 'Absensi dibuka 15 menit sebelum sesi dimulai (' + CC.fmtJadwal(s.jadwal) + ').');
  if (now > akhir) throw CC.err('VALIDATION', 'Sesi sudah berakhir. Absensi ditutup.');
  if (CC.cari('attendance', function (a) { return a.session_id === s.id && a.user_id === u.id; })) return { sudah: true };
  CC.tambah('attendance', { session_id: s.id, batch_id: s.batch_id, user_id: u.id, waktu: CC.wib() }, u);
  return { sudah: false, waktu: CC.wib() };
});

CC.def('karya.kirim', { roles: PERAN_MEMBER, tulis: true, praLock: function (ctx, p) {
  var f = {};
  if (!CC.teks(p.judul)) f.judul = 'Judul wajib diisi.';
  if (p.link_webapp && !/^https?:\/\//i.test(p.link_webapp)) f.link_webapp = 'Link harus diawali https://';
  var g = (p.gambar || []).filter(function (x) { return x && x.data; });
  if (g.length > 5) f.gambar = 'Maksimal 5 foto.';
  g.forEach(function (x) { if (CC.num(x.ukuran) > 5 * 1024 * 1024) f.gambar = 'Setiap foto maksimal 5 MB.'; });
  if (Object.keys(f).length) throw CC.err('VALIDATION', 'Periksa kembali isian karya.', f);
  p._urls = g.map(function (x) { return CC.env.simpanFile(x, 'showcase').url; });
  delete p.gambar;
} }, function (ctx, p) {
  var u = ctx.u, b = CC.env.db.get('batches', p.batch_id);
  if (!b) throw CC.err('NOT_FOUND', 'Batch tidak ditemukan.');
  if (!CC.cari('batch_members', function (m) { return m.batch_id === b.id && m.user_id === u.id && m.status === 'aktif'; })) throw CC.err('FORBIDDEN', 'Hanya peserta aktif batch ini yang bisa submit karya.');
  var lama = CC.cari('showcase', function (s) { return s.batch_id === b.id && s.user_id === u.id; });
  var urls = (p._urls || []).concat(lama && !p._urls.length ? String(lama.gambar_urls || '').split('\n').filter(Boolean) : []).slice(0, 5);
  var row = { user_id: u.id, batch_id: b.id, nama_member: u.nama, judul: CC.teks(p.judul, 120), deskripsi: CC.teks(p.deskripsi, 3000), link_webapp: CC.teks(p.link_webapp, 500), gambar_urls: urls.join('\n'), testimoni: CC.teks(p.testimoni, 1500), status: 'menunggu', catatan_admin: '' };
  var karya = lama ? CC.ubah('showcase', lama.id, row, u) : CC.tambah('showcase', row, u);
  // sertifikat terbit otomatis saat karya tersimpan (tanpa menunggu moderasi)
  var c = CC.cari('certificates', function (x) { return x.user_id === u.id && x.batch_id === b.id; });
  if (!c) {
    var urutan = CC.saring('certificates', function (x) { return x.batch_id === b.id; }).length + 1;
    c = CC.tambah('certificates', { user_id: u.id, batch_id: b.id, nama: u.nama, nomor: 'EDG/' + CC.wib().slice(0, 4) + '/' + CC.up(b.kode_batch || 'BATCH') + '/' + CC.pad(urutan, 3), file_url: '', terbit_pada: CC.wib() }, u);
    CC.log(u.email, 'sertifikat_terbit', c.nomor);
  }
  return { karya: { id: karya.id, status: 'menunggu' }, sertifikat: CC.dataSertifikat(c) };
});

CC.dataSertifikat = function (c) {
  var b = CC.env.db.get('batches', c.batch_id), pr = b && CC.env.db.get('products', b.product_id), set = CC.setelan();
  return { id: c.id, nama: c.nama, nomor: c.nomor, terbit: c.terbit_pada, batch: b ? b.nama : '', program: pr ? pr.judul : '', brand: set.brand_nama || 'EdGas by yipsstudio', penandatangan: set.sertifikat_ttd || 'Yips', jabatan: set.sertifikat_jabatan || 'Founder, yipsstudio', file_url: c.file_url };
};
CC.def('sertifikat.lihat', { roles: PERAN_MEMBER }, function (ctx, p) {
  var c = CC.env.db.get('certificates', p.id);
  if (!c || (c.user_id !== ctx.u.id && PERAN_ADMIN.indexOf(ctx.u.role) === -1)) throw CC.err('NOT_FOUND', 'Sertifikat tidak ditemukan.');
  return CC.dataSertifikat(c);
});

/* ============================================================
 * 10. SUMBER DAYA (Skill AI, Template & PRD, Panduan)
 * ============================================================ */
CC.def('sumber.data', { roles: PERAN_MEMBER }, function (ctx) {
  var hak = CC.hak(ctx.u.id), adm = PERAN_ADMIN.indexOf(ctx.u.role) > -1, set = CC.setelan();
  return {
    skill: CC.urut(CC.saring('skill_files', function (s) { return CC.bool(s.aktif); })).map(function (s) { return { id: s.id, judul: s.judul, deskripsi: s.deskripsi, versi: s.versi, url: CC.unduhan(s.url_zip) }; }),
    dokumen: CC.katalog(hak).filter(function (p) { return p.type === 'dokumen'; }).map(function (p) {
      if (p.akses === 'dimiliki' || adm) { var raw = CC.env.db.get('products', p.id); p.file_url = raw.file_url; }
      return p;
    }),
    panduan: CC.urut(CC.saring('guides', function (g) { return CC.bool(g.aktif); })).map(function (g) { return { id: g.id, judul: g.judul, isi: g.isi }; }),
    faq: CC.urut(CC.saring('faq', function (f) { return CC.bool(f.aktif); })).map(function (f) { return { id: f.id, q: f.pertanyaan, a: f.jawaban, kategori: f.kategori }; }),
    cs_wa: set.cs_wa || '', grup_wa: set.grup_wa || ''
  };
});

/* ============================================================
 * 11. PANEL ADMIN — CRUD GENERIK DENGAN ALLOWLIST
 * ============================================================ */
CC.ADMIN_TABEL = {
  landing_sections: { admin: true },
  announcements:    { admin: true },
  faq:              { admin: true },
  guides:           { admin: true },
  quick_links:      { admin: true },
  lessons:          { admin: true },
  skill_files:      { admin: true },
  testimonials:     { admin: true },
  showcase:         { admin: true, kolomAdmin: ['status', 'catatan_admin', 'judul', 'deskripsi'], tanpaTambah: true },
  products:         { admin: true, kolomAdmin: ['judul', 'deskripsi', 'thumbnail_url', 'ikon', 'featured', 'urutan', 'level', 'status'], tanpaTambahAdmin: true, unik: ['kode_produk'] },
  bundle_items:     {},
  batches:          { unik: ['kode_batch'] },
  bootcamp_sessions:{},
  site_settings:    { unik: ['key'] },
  users:            { kolom: ['nama', 'nomor_hp', 'role', 'status'], tanpaTambah: true, sembunyi: ['pin_hash', 'google_id'] },
  certificates:     { kolom: ['nama'], tanpaTambah: true },
  orders:           { kolom: ['status', 'catatan', 'product_id', 'email', 'nomor_hp', 'token'], tanpaTambah: true }
};
CC.WAJIB = {
  products: ['type', 'judul', 'kode_produk'], lessons: ['product_id', 'judul', 'youtube_id'], batches: ['product_id', 'nama', 'kode_batch'],
  bootcamp_sessions: ['batch_id', 'jadwal'], announcements: ['judul'], faq: ['pertanyaan', 'jawaban'], guides: ['judul'], quick_links: ['label'],
  skill_files: ['judul', 'url_zip'], testimonials: ['nama', 'isi'], site_settings: ['key'], bundle_items: ['bundle_id', 'product_id'], landing_sections: ['tipe']
};
CC.izinTabel = function (u, t) {
  var c = CC.ADMIN_TABEL[t]; if (!c) throw CC.err('FORBIDDEN', 'Tabel tidak dapat dikelola.');
  if (u.role === 'super_admin') return c;
  if (u.role === 'admin' && c.admin) return c;
  throw CC.err('FORBIDDEN', 'Fitur ini hanya untuk Super Admin.');
};
CC.bersihBaris = function (t, r, c) {
  var o = {}; Object.keys(r).forEach(function (k) { if (k.indexOf('__') !== 0 && (!c.sembunyi || c.sembunyi.indexOf(k) === -1)) o[k] = r[k]; });
  if (t === 'users') { o.punya_pin = !!r.pin_hash; o.google = !!r.google_id; o.redeem_terkunci = CC.batas.terkunci('RL_' + CC.low(r.email)); }
  return o;
};
CC.def('admin.list', { roles: PERAN_ADMIN }, function (ctx, p) {
  var c = CC.izinTabel(ctx.u, p.tabel), rows = CC.semua(p.tabel).map(function (r) { return CC.bersihBaris(p.tabel, r, c); });
  if (CC.SKEMA[p.tabel].k.indexOf('urutan') > -1) rows = CC.urut(rows); else rows.sort(function (a, b) { return String(b.dibuat_pada).localeCompare(String(a.dibuat_pada)); });
  var ref = {};
  if (['lessons', 'batches', 'bundle_items', 'products'].indexOf(p.tabel) > -1) ref.products = CC.urut(CC.semua('products')).map(function (x) { return { id: x.id, judul: x.judul, type: x.type }; });
  if (['bootcamp_sessions', 'showcase', 'certificates'].indexOf(p.tabel) > -1) ref.batches = CC.semua('batches').map(function (x) { return { id: x.id, nama: x.nama }; });
  if (p.tabel === 'products') ref.bundle_items = CC.semua('bundle_items').map(function (b) { return { id: b.id, bundle_id: b.bundle_id, product_id: b.product_id }; });
  return { rows: rows, ref: ref };
});
CC.def('admin.simpan', { roles: PERAN_ADMIN, tulis: true }, function (ctx, p) {
  var t = p.tabel, c = CC.izinTabel(ctx.u, t), row = p.row || {}, kol = CC.SKEMA[t].k, u = ctx.u;
  var boleh = u.role === 'super_admin' ? (c.kolom || kol) : (c.kolomAdmin || c.kolom || kol);
  var data = {}; boleh.forEach(function (k) { if (row[k] !== undefined) data[k] = typeof row[k] === 'boolean' ? row[k] : CC.teks(row[k], 50000); });
  if (t === 'users' && data.role && ['super_admin', 'admin', 'peserta'].indexOf(data.role) === -1) throw CC.err('VALIDATION', 'Peran tidak valid.');
  if (t === 'users' && row.id === u.id && data.role && data.role !== u.role) throw CC.err('VALIDATION', 'Anda tidak dapat mengubah peran akun sendiri.');
  if (t === 'users' && data.nomor_hp) data.nomor_hp = CC.normHp(data.nomor_hp);
  if (t === 'site_settings' && data.key) { data.key = CC.teks(data.key).replace(/\s+/g, '_').toLowerCase(); }
  var lama = row.id ? CC.env.db.get(t, row.id) : null;
  if (!lama && (c.tanpaTambah || (c.tanpaTambahAdmin && u.role !== 'super_admin'))) throw CC.err('FORBIDDEN', 'Data baru tidak dapat ditambahkan di sini.');
  var gabung = Object.assign({}, lama || {}, data), f = {};
  (CC.WAJIB[t] || []).forEach(function (k) { if (!CC.teks(gabung[k])) f[k] = 'Wajib diisi.'; });
  (c.unik || []).forEach(function (k) { var v = CC.up(gabung[k]); if (v && CC.cari(t, function (r) { return r.id !== (lama && lama.id) && CC.up(r[k]) === v; })) f[k] = 'Sudah dipakai, harus unik.'; });
  if (t === 'bundle_items' && gabung.bundle_id === gabung.product_id) f.product_id = 'Bundle tidak boleh berisi dirinya sendiri.';
  if (Object.keys(f).length) throw CC.err('VALIDATION', 'Periksa kembali isian.', f);
  if (t === 'site_settings' && !lama) data.id = data.key;
  if (t === 'batches' && !lama && !data.kuota) data.kuota = CC.KUOTA_DEFAULT;
  if (t === 'batches' && !lama && !data.status) data.status = 'dibuka';
  var hasil = lama ? CC.ubah(t, lama.id, data, u) : CC.tambah(t, data, u);
  CC.log(u.email, (lama ? 'ubah ' : 'tambah ') + t, { id: hasil.id, kolom: Object.keys(data) });
  return CC.bersihBaris(t, hasil, c);
});
CC.def('admin.hapus', { roles: PERAN_ADMIN, tulis: true }, function (ctx, p) {
  var c = CC.izinTabel(ctx.u, p.tabel);
  if (c.tanpaTambah || (c.tanpaTambahAdmin && ctx.u.role !== 'super_admin')) throw CC.err('FORBIDDEN', 'Data ini tidak dapat dihapus dari panel. Ubah statusnya saja.');
  var r = CC.env.db.get(p.tabel, p.id); if (!r) throw CC.err('NOT_FOUND', 'Data tidak ditemukan.');
  CC.env.db.remove(p.tabel, p.id);
  CC.log(ctx.u.email, 'hapus ' + p.tabel, { id: p.id, judul: r.judul || r.nama || r.key || r.pertanyaan || '' });
  return { id: p.id };
});
CC.def('admin.urut', { roles: PERAN_ADMIN, tulis: true }, function (ctx, p) {
  CC.izinTabel(ctx.u, p.tabel);
  if (CC.SKEMA[p.tabel].k.indexOf('urutan') === -1) throw CC.err('VALIDATION', 'Tabel tidak punya kolom urutan.');
  (p.ids || []).forEach(function (id, i) { if (CC.env.db.get(p.tabel, id)) CC.ubah(p.tabel, id, { urutan: i + 1 }, ctx.u); });
  return { n: (p.ids || []).length };
});
CC.def('admin.ringkas', { roles: PERAN_ADMIN }, function (ctx) {
  var o = {
    showcase_menunggu: CC.saring('showcase', function (s) { return s.status === 'menunggu'; }).length,
    produk_aktif: CC.saring('products', function (p) { return p.status !== 'nonaktif'; }).length,
    member: CC.saring('users', function (u) { return u.role === 'peserta'; }).length
  };
  if (ctx.u.role === 'super_admin') {
    o.order_paid = CC.saring('orders', function (x) { return x.status === 'paid'; }).length;
    o.order_pending = CC.saring('orders', function (x) { return x.status === 'pending'; }).length;
    o.webhook_gagal = CC.saring('audit_log', function (x) { return /webhook_gagal/.test(x.aksi); }).length;
  }
  return o;
});

/* ---------- Moderasi showcase ---------- */
CC.def('showcase.moderasi', { roles: PERAN_ADMIN, tulis: true }, function (ctx, p) {
  if (['tayang', 'ditolak', 'menunggu'].indexOf(p.status) === -1) throw CC.err('VALIDATION', 'Status tidak valid.');
  var s = CC.env.db.get('showcase', p.id); if (!s) throw CC.err('NOT_FOUND', 'Karya tidak ditemukan.');
  CC.ubah('showcase', s.id, { status: p.status, catatan_admin: CC.teks(p.catatan, 500) }, ctx.u);
  CC.log(ctx.u.email, 'moderasi showcase', { id: s.id, status: p.status });
  return { id: s.id, status: p.status };
});

/* ---------- Order (Super Admin) ---------- */
CC.def('order.list', { roles: PERAN_SUPER }, function () {
  var produk = {}; CC.semua('products').forEach(function (p) { produk[p.id] = p.judul; });
  var rows = CC.semua('orders').sort(function (a, b) { return String(b.paid_at || b.dibuat_pada).localeCompare(String(a.paid_at || a.dibuat_pada)); });
  var red = {}; CC.semua('redemptions').forEach(function (r) { red[CC.low(r.email) + '|' + r.product_id] = r.redeemed_at; });
  return {
    stat: { paid: rows.filter(function (r) { return r.status === 'paid'; }).length, pending: rows.filter(function (r) { return r.status === 'pending'; }).length, gagal: rows.filter(function (r) { return r.status === 'gagal'; }).length },
    rows: rows.map(function (r) { return Object.assign({}, r, { produk: produk[r.product_id] || '-', diredeem: red[CC.low(r.email) + '|' + r.product_id] || '' }); }),
    produk: CC.urut(CC.semua('products')).map(function (p) { return { id: p.id, judul: p.judul }; })
  };
});
CC.simpanOrder = function (o, aktor) {
  var ada = CC.cari('orders', function (x) { return String(x.order_id) === String(o.order_id); });
  if (ada) {
    if (ada.status !== 'paid' && o.status === 'paid') { CC.ubah('orders', ada.id, { status: 'paid', paid_at: o.paid_at || CC.wib() }); return { id: ada.id, duplikat: false, diperbarui: true }; }
    return { id: ada.id, duplikat: true };
  }
  var r = CC.tambah('orders', o, aktor ? { email: aktor } : null);
  return { id: r.id, duplikat: false };
};
CC.def('order.tambah', { roles: PERAN_SUPER, tulis: true }, function (ctx, p) {
  var f = {};
  if (!CC.emailValid(p.email)) f.email = 'Email tidak valid.';
  if (!CC.env.db.get('products', p.product_id)) f.product_id = 'Pilih produk.';
  if (Object.keys(f).length) throw CC.err('VALIDATION', 'Periksa isian order.', f);
  var oid = CC.teks(p.order_id) || ('MANUAL-' + CC.wib().replace(/\D/g, '').slice(2, 12) + '-' + CC.env.uuid().slice(0, 4).toUpperCase());
  var r = CC.simpanOrder({ order_id: oid, email: CC.low(p.email), nomor_hp: CC.normHp(p.nomor_hp), product_id: p.product_id, token: CC.up(p.token), status: p.status || 'paid', paid_at: CC.wib(), sumber: 'manual', catatan: CC.teks(p.catatan, 500) }, ctx.u.email);
  if (r.duplikat) throw CC.err('VALIDATION', 'Order ID sudah ada.', { order_id: 'Order ID sudah dipakai.' });
  CC.log(ctx.u.email, 'order manual', { order_id: oid, email: p.email });
  if (p.kirim_token) CC.kirimToken(CC.env.db.get('orders', r.id));
  return { id: r.id, order_id: oid };
});
CC.kirimToken = function (o) {
  var pr = CC.env.db.get('products', o.product_id), set = CC.setelan();
  if (!pr) throw CC.err('NOT_FOUND', 'Produk order tidak ditemukan.');
  var token = o.token || pr.kode_produk;
  var pesan = 'Halo 👋\n\nTerima kasih telah membeli *' + pr.judul + '*.\n\nToken akses Anda: *' + token + '*\n\nCara redeem:\n1. Buka ' + (set.portal_url || 'portal EdGas') + '\n2. Daftar/masuk dengan email *' + o.email + '*\n3. Buka menu *Redeem*, masukkan token di atas.' + (set.grup_wa ? '\n\nGabung grup WhatsApp: ' + set.grup_wa : '') + '\n\n— ' + (set.brand_nama || 'EdGas by yipsstudio');
  CC.antreNotif({ nomor_hp: o.nomor_hp, email: o.email }, pesan, 'Token akses ' + pr.judul);
};
CC.def('order.kirimUlang', { roles: PERAN_SUPER, tulis: true }, function (ctx, p) {
  var o = CC.env.db.get('orders', p.id); if (!o) throw CC.err('NOT_FOUND', 'Order tidak ditemukan.');
  if (o.status !== 'paid') throw CC.err('VALIDATION', 'Token hanya dikirim untuk order berstatus paid.');
  CC.kirimToken(o);
  CC.log(ctx.u.email, 'kirim ulang token', { order_id: o.order_id });
  return { pesan: 'Token masuk antrean kirim (WhatsApp, cadangan email).' };
});

/* ---------- Webhook Lynk.id (dipanggil Kode.gs setelah secret cocok) ---------- */
CC.cariKunci = function (o, pola, d) {
  d = d || 0; if (!o || typeof o !== 'object' || d > 5) return '';
  var keys = Object.keys(o);
  for (var i = 0; i < keys.length; i++) { var v = o[keys[i]]; if (pola.test(keys[i]) && (typeof v === 'string' || typeof v === 'number') && String(v) !== '') return String(v); }
  for (var j = 0; j < keys.length; j++) { var r = CC.cariKunci(o[keys[j]], pola, d + 1); if (r) return r; }
  return '';
};
CC.prosesWebhook = function (body) {
  var email = CC.low(CC.cariKunci(body, /^(customer_?)?e-?mail$|^buyer_?email$/i));
  var oid = CC.cariKunci(body, /^(order_?id|ref_?id|reference_?id|invoice_?(id|number|no)?|transaction_?id|trx_?id)$/i) || CC.cariKunci(body, /^id$/i);
  var hp = CC.normHp(CC.cariKunci(body, /^(customer_?)?(phone|phone_?number|nomor_?hp|whatsapp|wa|hp|mobile)$/i));
  var lynkPid = CC.cariKunci(body, /^(product_?id|item_?id|uuid|product_?uuid)$/i);
  var judul = CC.cariKunci(body, /^(product_?(name|title)|item_?(name|title)|title|name)$/i);
  var status = CC.low(CC.cariKunci(body, /^(status|payment_?status|transaction_?status|event)$/i));
  if (!email || !oid) throw new Error('Payload tanpa email/order id');
  var pr = CC.cari('products', function (p) { return p.lynk_product_id && String(p.lynk_product_id) === String(lynkPid); }) ||
           CC.cari('products', function (p) { return judul && CC.low(p.judul) === CC.low(judul); }) ||
           CC.cari('products', function (p) { return p.lynk_product_id && judul && CC.low(judul).indexOf(CC.low(p.lynk_product_id)) > -1; });
  if (!pr) throw new Error('Produk tidak cocok (lynk id: ' + lynkPid + ', judul: ' + judul + ')');
  var st = !status || /paid|success|settle|complete|berhasil|lunas|order\.paid/.test(status) ? 'paid' : (/pending|wait|unpaid/.test(status) ? 'pending' : 'gagal');
  var r = CC.simpanOrder({ order_id: oid, email: email, nomor_hp: hp, product_id: pr.id, token: '', status: st, paid_at: st === 'paid' ? CC.wib() : '', sumber: 'webhook', catatan: '' }, 'webhook');
  if (!r.duplikat) CC.log('webhook', 'webhook_ok', { order_id: oid, email: email, produk: pr.judul, status: st });
  return { order_id: oid, duplikat: r.duplikat, status: st };
};

/* ---------- Batch & absensi (Super Admin) ---------- */
CC.def('batch.ringkas', { roles: PERAN_SUPER }, function () {
  var produk = {}; CC.semua('products').forEach(function (p) { produk[p.id] = p.judul; });
  return CC.semua('batches').sort(function (a, b) { return String(b.mulai || b.dibuat_pada).localeCompare(String(a.mulai || a.dibuat_pada)); }).map(function (b) {
    return Object.assign({}, b, { produk: produk[b.product_id] || '-', terisi: CC.hitungAktif(b.id), antrean: CC.saring('batch_members', function (m) { return m.batch_id === b.id && m.status === 'antrean'; }).length, sesi: CC.sesiBatch(b.id).map(function (s) { return { id: s.id, pertemuan: s.pertemuan, topik: s.topik, jadwal: s.jadwal, label: CC.fmtJadwal(s.jadwal), durasi_menit: s.durasi_menit, link_rekaman: s.link_rekaman }; }) });
  });
});
CC.def('batch.absensi', { roles: PERAN_SUPER }, function (ctx, p) {
  var b = CC.env.db.get('batches', p.batch_id); if (!b) throw CC.err('NOT_FOUND', 'Batch tidak ditemukan.');
  var sesi = CC.sesiBatch(b.id), hadir = {};
  CC.saring('attendance', function (a) { return a.batch_id === b.id; }).forEach(function (a) { hadir[a.user_id + '|' + a.session_id] = a.waktu; });
  var users = {}; CC.semua('users').forEach(function (u) { users[u.id] = u; });
  var peserta = CC.saring('batch_members', function (m) { return m.batch_id === b.id; }).sort(function (x, y) { return (x.status === y.status ? 0 : x.status === 'aktif' ? -1 : 1) || CC.num(x.nomor) - CC.num(y.nomor); }).map(function (m) {
    var u = users[m.user_id] || {}, n = 0;
    var row = sesi.map(function (s) { var w = hadir[m.user_id + '|' + s.id]; if (w) n++; return w || ''; });
    return { member_id: m.id, user_id: m.user_id, nama: u.nama || '(dihapus)', email: u.email || '', status: m.status, nomor: m.nomor, hadir: row, persen: sesi.length ? Math.round(n * 100 / sesi.length) : 0 };
  });
  return { batch: { id: b.id, nama: b.nama, kuota: CC.num(b.kuota, CC.KUOTA_DEFAULT), status: b.status }, sesi: sesi.map(function (s) { return { id: s.id, pertemuan: s.pertemuan, label: CC.fmtJadwal(s.jadwal) }; }), peserta: peserta };
});
CC.def('batch.pindahAntrean', { roles: PERAN_SUPER, tulis: true }, function (ctx, p) {
  var dari = CC.env.db.get('batches', p.dari), ke = CC.env.db.get('batches', p.ke);
  if (!dari || !ke) throw CC.err('NOT_FOUND', 'Batch tidak ditemukan.');
  if (ke.status !== 'dibuka') throw CC.err('VALIDATION', 'Batch tujuan harus berstatus dibuka.');
  var antre = CC.saring('batch_members', function (m) { return m.batch_id === dari.id && m.status === 'antrean'; }).sort(function (a, b) { return String(a.didaftarkan_pada).localeCompare(String(b.didaftarkan_pada)); });
  var pindah = 0;
  antre.forEach(function (m) {
    var u = CC.env.db.get('users', m.user_id); if (!u) return;
    CC.env.db.remove('batch_members', m.id);
    var h = CC.daftarBatch(u, ke); if (h.baru) pindah++;
  });
  CC.log(ctx.u.email, 'pindah antrean', { dari: dari.nama, ke: ke.nama, jumlah: pindah });
  return { pindah: pindah };
});
CC.def('batch.hadirManual', { roles: PERAN_SUPER, tulis: true }, function (ctx, p) {
  var s = CC.env.db.get('bootcamp_sessions', p.session_id); if (!s) throw CC.err('NOT_FOUND', 'Sesi tidak ditemukan.');
  var ada = CC.cari('attendance', function (a) { return a.session_id === s.id && a.user_id === p.user_id; });
  if (ada && !p.hadir) CC.env.db.remove('attendance', ada.id);
  if (!ada && p.hadir) CC.tambah('attendance', { session_id: s.id, batch_id: s.batch_id, user_id: p.user_id, waktu: CC.wib() }, ctx.u);
  return { ok: 1 };
});

/* ---------- Pengguna (Super Admin) ---------- */
CC.def('user.bukaKunci', { roles: PERAN_SUPER, tulis: true }, function (ctx, p) {
  var u = CC.env.db.get('users', p.id); if (!u) throw CC.err('NOT_FOUND', 'Pengguna tidak ditemukan.');
  CC.batas.reset('RL_' + CC.low(u.email)); CC.batas.reset('LG_' + CC.low(u.email));
  CC.log(ctx.u.email, 'buka kunci', u.email);
  return { pesan: 'Kunci redeem & login untuk ' + u.email + ' dibuka.' };
});
CC.def('user.hak', { roles: PERAN_SUPER }, function (ctx, p) {
  var produk = {}; CC.semua('products').forEach(function (x) { produk[x.id] = x.judul; });
  return CC.saring('entitlements', function (e) { return e.user_id === p.id; }).map(function (e) { return { id: e.id, product_id: e.product_id, judul: produk[e.product_id] || '-', sumber: e.sumber, granted_at: e.granted_at }; });
});
CC.def('user.beriHak', { roles: PERAN_SUPER, tulis: true }, function (ctx, p) {
  var u = CC.env.db.get('users', p.id), pr = CC.env.db.get('products', p.product_id);
  if (!u || !pr) throw CC.err('NOT_FOUND', 'Pengguna atau produk tidak ditemukan.');
  var h = CC.bukaProduk(u, pr, 'admin');
  CC.log(ctx.u.email, 'beri akses', { email: u.email, produk: pr.judul });
  return h;
});
CC.def('user.cabutHak', { roles: PERAN_SUPER, tulis: true }, function (ctx, p) {
  var e = CC.env.db.get('entitlements', p.id); if (!e) throw CC.err('NOT_FOUND', 'Hak akses tidak ditemukan.');
  CC.env.db.remove('entitlements', e.id);
  CC.log(ctx.u.email, 'cabut akses', { user_id: e.user_id, product_id: e.product_id });
  return { id: p.id };
});
CC.def('user.resetPin', { roles: PERAN_SUPER, tulis: true }, function (ctx, p) {
  var u = CC.env.db.get('users', p.id); if (!u) throw CC.err('NOT_FOUND', 'Pengguna tidak ditemukan.');
  var pin = CC.pad(Math.floor(CC.env.acakAngka() * 1e6), 6);
  CC.ubah('users', u.id, { pin_hash: CC.buatPin(pin) }, ctx.u);
  CC.antreNotif(u, 'Halo ' + u.nama + ', PIN EdGas Anda direset admin. PIN sementara: *' + pin + '*. Segera ubah PIN di menu Profil.', 'Reset PIN EdGas');
  CC.log(ctx.u.email, 'reset pin', u.email);
  return { pesan: 'PIN sementara dikirim ke WhatsApp/email ' + u.email + '.' };
});

/* ---------- Log & rahasia (Super Admin) ---------- */
CC.def('log.list', { roles: PERAN_SUPER }, function (ctx, p) {
  var rows = CC.semua('audit_log');
  if (p.filter === 'webhook') rows = rows.filter(function (r) { return /webhook/.test(r.aksi); });
  if (p.filter === 'webhook_gagal') rows = rows.filter(function (r) { return /webhook_gagal/.test(r.aksi); });
  if (p.filter === 'notif') rows = rows.filter(function (r) { return /notif/.test(r.aksi); });
  return rows.sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); }).slice(0, 300);
});
CC.RAHASIA_DASHBOARD = ['FONNTE_TOKEN', 'LYNK_WEBHOOK_SECRET', 'GOOGLE_CLIENT_ID'];
CC.def('rahasia.status', { roles: PERAN_SUPER }, function () {
  var o = {}; CC.RAHASIA_DASHBOARD.forEach(function (k) { var v = CC.env.prop(k); o[k] = { ada: !!v, samar: k === 'GOOGLE_CLIENT_ID' ? v : CC.samarkan(v) }; });
  o.webhook_url = CC.env.urlWebhook ? CC.env.urlWebhook() : '';
  o.antrean = CC.saring('notif_queue', function (n) { return n.status === 'antri'; }).length;
  o.notif_gagal = CC.saring('notif_queue', function (n) { return n.status === 'gagal'; }).length;
  return o;
});
CC.samarkan = function (v) { v = String(v || ''); return !v ? '' : v.length <= 8 ? '••••••' : v.slice(0, 4) + '••••••' + v.slice(-3); };
CC.def('rahasia.simpan', { roles: PERAN_SUPER, tulis: true }, function (ctx, p) {
  var diubah = [];
  CC.RAHASIA_DASHBOARD.forEach(function (k) {
    if (p[k] === undefined || p[k] === '') return;
    if (p[k] === '__HAPUS__') CC.env.delProp(k); else CC.env.setProp(k, CC.teks(p[k], 2000));
    diubah.push(k);
  });
  if (p.acak_webhook) { CC.env.setProp('LYNK_WEBHOOK_SECRET', CC.env.uuid().replace(/-/g, '')); diubah.push('LYNK_WEBHOOK_SECRET'); }
  CC.log(ctx.u.email, 'ubah rahasia', diubah.join(', '));
  return { diubah: diubah };
});

/* ---------- Antrean notifikasi (dipanggil diam-diam oleh klien saat nq > 0) ---------- */
CC.def('notif.kuras', { roles: PERAN_MEMBER }, function () { return CC.env.kurasAntrean ? CC.env.kurasAntrean(8) : 0; });

/* ---------- Data contoh awal (dipakai setup GAS & mode demo) ---------- */
CC.dataContoh = function () {
  var w = CC.wib(), id = function () { return CC.env.uuid(); };
  var P = { gas: id(), eks: id(), boot: id(), tpl: id(), skill: id(), full: id(), otomatis: id() };
  var B = id();
  var mulai = CC.env.nowMs() + 3 * 864e5;
  var tgl = function (hari, jam) { var d = new Date(mulai + hari * 864e5 + 7 * 3600e3); return d.toISOString().slice(0, 10) + ' ' + jam + ':00'; };
  var o = {
    site_settings: [
      ['brand_nama', 'EdGas by yipsstudio'], ['brand_tagline', 'Belajar Google Apps Script dari nol'], ['logo_url', ''], ['warna_utama', '#2563EB'],
      ['cs_wa', '6281234567890'], ['grup_wa', 'https://chat.whatsapp.com/contoh'], ['link_lynk', 'https://lynk.id/yipsstudio'], ['portal_url', ''],
      ['hero_label', 'Belajar Google Apps Script'], ['teks_cta', 'Daftar Gratis'], ['stat_peserta', '1.200+'], ['stat_kelas', '15'], ['stat_batch', '6'], ['stat_rating', '4,9/5'],
      ['footer_teks', 'Portal belajar Google Apps Script untuk pemula dan pembelajar mandiri.'], ['komunitas_judul', 'Gabung Komunitas WhatsApp EdGas'],
      ['komunitas_sub', 'Diskusi bareng 1.200+ pembelajar Apps Script, tanya jawab error, dan dapat info template terbaru.'],
      ['sertifikat_ttd', 'Yips'], ['sertifikat_jabatan', 'Founder, yipsstudio']
    ].map(function (x) { return { id: x[0], key: x[0], value: x[1] }; }),
    landing_sections: [
      ['hero', 'Kuasai Google *Apps Script* dari Nol', 'Video terstruktur, bootcamp live, dan sertifikat. Cocok untuk pemula yang ingin mengotomatiskan pekerjaan Google Workspace tanpa ribet.'],
      ['katalog', 'Pilih Jalur Belajarmu', 'Kelas video, bootcamp live, dan dokumen siap pakai.'],
      ['showcase', 'Aplikasi Nyata Buatan Alumni', 'Dibangun memakai Google Apps Script & Google Sheets.'],
      ['komunitas', '', ''],
      ['testimoni', 'Kata Mereka yang Sudah Belajar', ''],
      ['faq', 'Pertanyaan yang Sering Diajukan', ''],
      ['cta', 'Mulai belajar hari ini', 'Akses template gratis, pelajari dasar Google Apps Script, dan otomatiskan pekerjaanmu sekarang.']
    ].map(function (x, i) { return { id: id(), tipe: x[0], judul: x[1], subjudul: x[2], urutan: i + 1, aktif: true }; }),
    announcements: [
      { id: id(), judul: 'Pendaftaran Bootcamp Batch Jan 2027 sudah dibuka!', isi: 'Kuota terbatas 50 peserta.', link: '#/katalog', tampil_untuk: 'semua', aktif: true, mulai: '', selesai: '', bisa_ditutup: true }
    ],
    products: [
      { id: P.gas, type: 'kelas', level: 'pemula', judul: 'Kelas GAS Dasar', harga: 149000, kode_produk: 'GAS-DASAR-01', link_beli: 'https://lynk.id/yipsstudio', deskripsi: 'Belajar Google Apps Script dari nol: editor, variabel, membaca dan menulis Google Sheets, sampai web app pertama.', ikon: 'code,table_chart', status: 'aktif', featured: true, urutan: 1, label_akses: 'beli' },
      { id: P.eks, type: 'kelas', level: 'ekspres', judul: 'Jalur Ekspres Otomatisasi', harga: 99000, kode_produk: 'EKSPRES-AUTO', link_beli: 'https://lynk.id/yipsstudio', deskripsi: 'Untuk yang sudah paham dasar spreadsheet: langsung praktik otomatisasi laporan, email, dan notifikasi.', ikon: 'bolt,rocket_launch', status: 'aktif', featured: true, urutan: 2, label_akses: 'beli' },
      { id: P.boot, type: 'bootcamp', level: 'pemula', judul: 'Bootcamp Apps Script Live', harga: 499000, kode_produk: 'BOOT-H5KVRF', link_beli: 'https://lynk.id/yipsstudio', deskripsi: '6 pertemuan live via Zoom, praktik membuat web app, submit karya, dan sertifikat.', ikon: 'videocam,calendar_month', status: 'aktif', featured: true, urutan: 3, label_akses: 'beli' },
      { id: P.tpl, type: 'dokumen', level: 'pemula', judul: 'Template & PRD Starter', harga: 0, kode_produk: 'TPL-GRATIS', link_beli: '', deskripsi: 'Kumpulan template PRD dan spreadsheet siap pakai untuk memulai proyek Apps Script.', ikon: 'description,checklist', file_url: 'https://docs.google.com/document/d/contoh', status: 'aktif', featured: false, urutan: 4, label_akses: 'gratis' },
      { id: P.full, type: 'bundle', level: 'pemula', judul: 'Bundle Full Akses', harga: 599000, kode_produk: 'FULL-AKSES', link_beli: 'https://lynk.id/yipsstudio', deskripsi: 'Semua kelas video + Bootcamp Live + template. Hemat dan lengkap.', ikon: 'inventory_2,star', status: 'aktif', featured: true, urutan: 5, label_akses: 'beli' },
      { id: P.otomatis, type: 'bundle', level: 'pemula', judul: 'Paket Otomatis', harga: 199000, kode_produk: 'PAKET-OTO', link_beli: 'https://lynk.id/yipsstudio', deskripsi: 'Kelas GAS Dasar + Jalur Ekspres + bonus prompt.', ikon: 'inventory_2,auto_awesome', status: 'aktif', featured: false, urutan: 6, label_akses: 'beli' }
    ],
    bundle_items: [[P.full, P.gas], [P.full, P.eks], [P.full, P.boot], [P.full, P.tpl], [P.otomatis, P.gas], [P.otomatis, P.eks]].map(function (x) { return { id: id(), bundle_id: x[0], product_id: x[1] }; }),
    lessons: [],
    batches: [{ id: B, product_id: P.boot, nama: 'Bootcamp Batch Jan 2027', kode_batch: 'BATCH-JAN27', kuota: 50, status: 'dibuka', link_ruang: 'https://zoom.us/j/contoh', mulai: tgl(0, '19:30').slice(0, 10) }],
    bootcamp_sessions: ['Kenalan dengan Apps Script', 'Membaca & menulis Sheets', 'Form & validasi', 'Web App + HTML Service', 'Notifikasi WA & email', 'Deploy & presentasi karya'].map(function (t, i) { return { id: id(), batch_id: B, pertemuan: i + 1, topik: t, jadwal: tgl(i * 7, '19:30'), durasi_menit: 120, link_rekaman: '' }; }),
    quick_links: [['Ajukan Karya', 'upload_file', '#/bootcamp?karya=1'], ['Panduan', 'menu_book', '#/panduan'], ['Helpdesk & CS', 'support_agent', '#/panduan?cs=1'], ['Redeem Kode', 'redeem', '#/redeem'], ['Install Aplikasi', 'install_mobile', '#install']]
      .map(function (x, i) { return { id: id(), label: x[0], ikon: x[1], url: x[2], urutan: i + 1, aktif: true }; }),
    faq: [
      ['Bagaimana cara redeem token kelas?', 'Setelah membayar di Lynk, token dikirim lewat WhatsApp. Daftar di portal memakai email yang sama dengan pembelian, lalu buka menu Redeem dan masukkan token.', 'panduan'],
      ['Apakah Bootcamp cocok untuk pemula tanpa latar belakang IT?', 'Cocok. Materi dimulai dari dasar dan setiap pertemuan ada praktik langsung.', 'panduan'],
      ['Apakah saya mendapatkan sertifikat?', 'Ya. Sertifikat bootcamp terbit otomatis setelah Anda submit karya.', 'panduan'],
      ['Token saya tidak masuk WhatsApp, bagaimana?', 'Hubungi Helpdesk lewat tombol Chat CS. Admin akan mengirim ulang token ke WhatsApp atau email Anda.', 'helpdesk'],
      ['Redeem terkunci setelah salah 5 kali?', 'Tunggu 15 menit atau tekan "Hubungi Admin" agar kunci dibuka.', 'helpdesk']
    ].map(function (x, i) { return { id: id(), pertanyaan: x[0], jawaban: x[1], kategori: x[2], urutan: i + 1, aktif: true }; }),
    guides: [
      ['Cara daftar dan masuk', 'Pilih Daftar, isi nama, email (sama dengan email pembelian Lynk), nomor HP, dan PIN 6 digit. Setelah itu masuk dengan email dan PIN.'],
      ['Cara redeem token', 'Buka menu Redeem, pastikan email sudah terisi, masukkan token dari WhatsApp (misalnya BOOT-H5KVRF), lalu tekan Redeem Sekarang.'],
      ['Cara absen bootcamp', 'Saat sesi berlangsung, buka menu Bootcamp lalu tekan tombol Hadir. Absensi dibuka 15 menit sebelum sesi dimulai.'],
      ['Cara submit karya & sertifikat', 'Di menu Bootcamp, tekan Submit Karya. Isi judul, link web app, foto (maks 5), dan testimoni. Sertifikat langsung muncul setelah karya tersimpan.']
    ].map(function (x, i) { return { id: id(), judul: x[0], isi: x[1], urutan: i + 1, aktif: true }; }),
    testimonials: [
      ['Rina', 'Alumni Batch 5', 'Awalnya sama sekali nggak ngerti coding. Setelah ikut kelas dasar dan bootcamp, sekarang bisa bikin sistem absensi QR sendiri untuk kantor!'],
      ['Dimas', 'Alumni Batch 4', 'Materinya terstruktur banget. Rekap invoice yang biasanya makan waktu 2 jam tiap sore sekarang selesai otomatis dalam 5 detik.'],
      ['Ayu', 'Alumni Batch 5', 'Mentornya sabar banget jelasin dari nol. Grup WhatsApp-nya juga aktif, jadi kalau ada error langsung dibantu.']
    ].map(function (x, i) { return { id: id(), nama: x[0], peran: x[1], isi: x[2], rating: 5, urutan: i + 1, aktif: true }; }),
    skill_files: [
      { id: id(), judul: 'Skill GAS Web App Builder', deskripsi: 'Paket skill AI untuk membuat web app Apps Script lengkap dari PRD.', url_zip: 'https://drive.google.com/file/d/contohcontohcontohcontoh/view', versi: '1.2', aktif: true, urutan: 1 },
      { id: id(), judul: 'Skill PRD Generator', deskripsi: 'Menyusun PRD aplikasi Google Sheets dengan tanya-jawab singkat.', url_zip: 'https://drive.google.com/file/d/contohcontohcontohcontoh2/view', versi: '1.0', aktif: true, urutan: 2 }
    ]
  };
  var babGas = [['Pengenalan', ['Apa itu Google Apps Script?', 'Membuka editor & proyek pertama', 'Variabel dan tipe data']], ['Google Sheets', ['Membaca data dari Sheets', 'Menulis data ke Sheets', 'Membuat Sheet otomatis']], ['Web App', ['HTML Service dasar', 'Form input ke Sheets', 'Deploy web app']]];
  var n = 0;
  babGas.forEach(function (b) { b[1].forEach(function (j) { n++; o.lessons.push({ id: id(), product_id: P.gas, urutan: n, bab: b[0], judul: j, youtube_id: 'M7lc1UVf-VE', durasi_detik: 420 + n * 37, pratinjau: n === 1 }); }); });
  ['Otomatis kirim email laporan', 'Notifikasi WhatsApp dari Sheets', 'Trigger harian & mingguan', 'Rekap invoice otomatis'].forEach(function (j, i) { o.lessons.push({ id: id(), product_id: P.eks, urutan: i + 1, bab: 'Praktik Langsung', judul: j, youtube_id: 'M7lc1UVf-VE', durasi_detik: 600 + i * 45, pratinjau: i === 0 }); });
  Object.keys(o).forEach(function (t) { o[t].forEach(function (r) { r.dibuat_pada = r.dibuat_pada || w; r.diubah_pada = w; r.dibuat_oleh = 'setup'; }); });
  return o;
};

/* Ekspor untuk Node (uji) — diabaikan oleh GAS & peramban */
if (typeof module !== 'undefined' && module.exports) module.exports = CC;
