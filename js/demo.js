/* =========================================================
   EdGas — demo.js : backend tiruan di peramban (mode demo)
   Dipakai hanya bila GAS_API_URL di config.js kosong.
   Menjalankan logika.js yang SAMA dengan server, dengan data
   tersimpan di localStorage peramban ini. Latensi buatan
   84–140 ms agar terasa seperti server sungguhan.
   ========================================================= */
(function () {
  'use strict';
  /* ---- SHA-256 & HMAC sinkron (ringkas) ---- */
  function sha256(bytes) {
    var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var l = bytes.length, m = bytes.slice(); m.push(0x80); while (m.length % 64 !== 56) m.push(0);
    var bl = l * 8; for (var i = 7; i >= 0; i--) m.push(i > 3 ? 0 : (bl >>> (i * 8)) & 255);
    var w = new Array(64);
    for (var o = 0; o < m.length; o += 64) {
      for (var t = 0; t < 16; t++) w[t] = (m[o + t * 4] << 24) | (m[o + t * 4 + 1] << 16) | (m[o + t * 4 + 2] << 8) | m[o + t * 4 + 3];
      for (t = 16; t < 64; t++) { var a0 = w[t - 15], a1 = w[t - 2]; var s0 = ((a0 >>> 7) | (a0 << 25)) ^ ((a0 >>> 18) | (a0 << 14)) ^ (a0 >>> 3); var s1 = ((a1 >>> 17) | (a1 << 15)) ^ ((a1 >>> 19) | (a1 << 13)) ^ (a1 >>> 10); w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0; }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7)), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[t] + w[t]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10)), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = []; H.forEach(function (x) { out.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255); }); return out;
  }
  var enc = new TextEncoder();
  function utf8(s) { return Array.from(enc.encode(String(s))); }
  function hmac(msg, key) {
    var k = utf8(key); if (k.length > 64) k = sha256(k); while (k.length < 64) k.push(0);
    var ip = k.map(function (x) { return x ^ 0x36; }), op = k.map(function (x) { return x ^ 0x5c; });
    return sha256(op.concat(sha256(ip.concat(utf8(msg)))));
  }
  function b64(bytes) { var s = ''; bytes.forEach(function (b) { s += String.fromCharCode(b); }); return btoa(s); }
  function b64url(s) { return b64(utf8(s)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64url(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var bin = atob(s), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return new TextDecoder().decode(arr); }
  function uuid() { return (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); })); }

  /* ---- Penyimpanan demo ---- */
  var KUNCI = 'edgas_demo_v1', st = null;
  try { st = JSON.parse(localStorage.getItem(KUNCI) || 'null'); } catch (e) { st = null; }
  var simpan = function () { try { localStorage.setItem(KUNCI, JSON.stringify(st)); } catch (e) { console.warn('Penyimpanan demo penuh', e); } };
  var t0;
  var DB = {
    all: function (t) { return (st.db[t] = st.db[t] || []); },
    get: function (t, id) { return this.all(t).filter(function (r) { return r.id === id; })[0] || null; },
    insert: function (t, rows) { var a = this.all(t); rows.forEach(function (r) { a.push(r); }); },
    update: function (t, id, patch) { var r = this.get(t, id); if (!r) throw new Error('Baris ' + id + ' tidak ada di ' + t); Object.keys(patch).forEach(function (k) { r[k] = patch[k]; }); },
    remove: function (t, id) { st.db[t] = this.all(t).filter(function (r) { return r.id !== id; }); }
  };
  CC.env = {
    db: DB, nowMs: function () { return Date.now(); }, uuid: uuid, b64url: b64url, unb64url: unb64url,
    hmac: function (s) { return b64(hmac(s, st.props.SESSION_SECRET)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    hmacKey: function (s, k) { return b64(hmac(s, k)); },
    acakAngka: function () { return Math.random(); },
    prop: function (k) { return st.props[k] || ''; }, setProp: function (k, v) { st.props[k] = String(v); }, delProp: function (k) { delete st.props[k]; },
    lock: function (fn) { var cadangan = JSON.stringify(st); try { var r = fn(); simpan(); return r; } catch (e) { st = JSON.parse(cadangan); throw e; } },
    nq: function () { }, log: function (m) { console.warn(m); },
    simpanFile: function (f) { return { id: uuid(), url: 'data:' + (f.mime || 'image/jpeg') + ';base64,' + f.data }; },
    verifikasiGoogle: function () { return null; },
    kurasAntrean: function () { var n = 0; DB.all('notif_queue').forEach(function (q) { if (q.status === 'antri') { q.status = 'terkirim_wa'; q.error = 'mode demo (tidak benar-benar dikirim)'; n++; } }); simpan(); return n; },
    urlWebhook: function () { return '(mode demo — deploy backend GAS untuk mendapatkan URL webhook)'; }
  };

  /* ---- Data awal demo ---- */
  if (!st || !st.db) {
    st = { db: {}, props: { SESSION_SECRET: uuid() + uuid(), LYNK_WEBHOOK_SECRET: uuid().replace(/-/g, '') } };
    var c = CC.dataContoh(); Object.keys(c).forEach(function (t) { st.db[t] = c[t]; });
    var w = CC.wib(), cap = function (r) { r.dibuat_pada = r.dibuat_pada || w; r.diubah_pada = w; r.dibuat_oleh = 'demo'; return r; };
    var P = {}; st.db.products.forEach(function (p) { P[p.kode_produk] = p; });
    var adm = cap({ id: uuid(), email: 'admin@demo.id', nomor_hp: '081200000001', nama: 'Yips Admin', role: 'super_admin', pin_hash: CC.buatPin('123456'), status: 'aktif' });
    var rina = cap({ id: uuid(), email: 'rina@demo.id', nomor_hp: '081200000002', nama: 'Rina Pratiwi', role: 'peserta', pin_hash: CC.buatPin('123456'), status: 'aktif' });
    var konten = cap({ id: uuid(), email: 'konten@demo.id', nomor_hp: '081200000003', nama: 'Dimas Konten', role: 'admin', pin_hash: CC.buatPin('123456'), status: 'aktif' });
    st.db.users = [adm, rina, konten];
    var orders = [['LYNK-1001', 'rina@demo.id', 'FULL-AKSES'], ['LYNK-1002', 'baru@demo.id', 'GAS-DASAR-01'], ['LYNK-1003', 'baru@demo.id', 'BOOT-H5KVRF']].map(function (o) { return cap({ id: uuid(), order_id: o[0], email: o[1], nomor_hp: '0812', product_id: P[o[2]].id, token: '', status: 'paid', paid_at: w, sumber: 'webhook', catatan: '' }); });
    orders.push(cap({ id: uuid(), order_id: 'LYNK-1004', email: 'ayu@contoh.com', nomor_hp: '0813', product_id: P['EKSPRES-AUTO'].id, token: '', status: 'pending', paid_at: '', sumber: 'webhook', catatan: '' }));
    st.db.orders = orders;
    // Rina sudah redeem Full Akses (dengan logika asli) + progres + karya contoh
    CC.env.lock(function () {
      CC.tambah('redemptions', { email: 'rina@demo.id', product_id: P['FULL-AKSES'].id, user_id: rina.id, redeemed_at: w });
      CC.bukaProduk(rina, P['FULL-AKSES'], 'redeem');
      var les = st.db.lessons.filter(function (l) { return l.product_id === P['GAS-DASAR-01'].id; });
      les.slice(0, 4).forEach(function (l, i) { CC.tambah('progress', { user_id: rina.id, lesson_id: l.id, product_id: l.product_id, persen: 100, last_sec: l.durasi_detik, selesai: true, manual: false, updated_at: CC.wib(Date.now() - (6 - i) * 3600e3) }); });
      CC.tambah('progress', { user_id: rina.id, lesson_id: les[4].id, product_id: les[4].product_id, persen: 45, last_sec: 190, selesai: false, manual: false, updated_at: CC.wib() });
      var b = st.db.batches[0];
      [['Sistem Absensi QR Otomatis', 'Dimas P.'], ['Rekap Invoice WhatsApp', 'Sari W.'], ['Dashboard Stok Toko', 'Ayu L.']].forEach(function (k) { CC.tambah('showcase', { user_id: uuid(), batch_id: b.id, nama_member: k[1], judul: k[0], deskripsi: 'Web app Google Apps Script dengan database Google Sheets, dibuat saat bootcamp.', link_webapp: 'https://script.google.com/', gambar_urls: '', testimoni: 'Bootcamp-nya seru dan praktis, langsung bisa dipakai di kantor.', status: 'tayang', catatan_admin: '' }); });
      st.db.notif_queue = [];
    });
    simpan();
  }

  /* ---- Pintu masuk tiruan (sama seperti doPost di Kode.gs) ---- */
  function jalankan(req) { return CC.handle(req); }
  window.DemoServer = {
    akun: [['admin@demo.id', 'Super Admin'], ['konten@demo.id', 'Admin konten'], ['rina@demo.id', 'Peserta (Full Akses)']],
    post: function (req) {
      req = JSON.parse(JSON.stringify(req));
      return new Promise(function (ok) {
        setTimeout(function () {
          var t = Date.now(), res;
          if (req.action === 'batch') {
            res = { ok: true, data: ((req.payload || {}).calls || []).slice(0, 10).map(function (c) { var a = CC.A[c.action]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } }; return jalankan({ action: c.action, token: req.token, payload: c.payload || {} }); }) };
            res.data.forEach(function (r) { if (r.tokenBaru) { res.tokenBaru = r.tokenBaru; delete r.tokenBaru; } });
          } else {
            var sesudah = req.payload && req.payload._sesudah; if (sesudah) delete req.payload._sesudah;
            res = jalankan(req);
            if (res.ok && sesudah) { var tok = res.tokenBaru || (res.data && res.data.token) || req.token; res.sesudah = sesudah.slice(0, 6).map(function (c) { return jalankan({ action: c[0], token: tok, payload: c[1] || {} }); }); }
          }
          res.ms = Date.now() - t; res.v = 'demo';
          ok(JSON.parse(JSON.stringify(res)));
        }, 84 + Math.random() * 56);
      });
    },
    reset: function () { localStorage.removeItem(KUNCI); localStorage.removeItem('edg_sesi'); sessionStorage.clear(); location.reload(); }
  };
})();
