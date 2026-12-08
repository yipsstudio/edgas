/* =========================================================
   EdGas — core.js
   Klien API + lapisan data (SWR, batch, prefetch) + sesi +
   router instan + kerangka (shell) + utilitas UI.
   Standar gas-scale-turbo2: 1 klik ≤ 1 perjalanan jaringan,
   kembali ke menu = 0 perjalanan.
   ========================================================= */
'use strict';
var CFG = window.CONFIG || {};
var DEMO = !CFG.GAS_API_URL;
var VERSI = '1.0.0';

/* ---------------- Utilitas ---------------- */
var $ = function (s, el) { return (el || document).querySelector(s); };
var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ik(n, c) { return '<span class="ms ' + (c || '') + '" aria-hidden="true">' + esc(n) + '</span>'; }
function rp(n) { n = Number(n) || 0; return n === 0 ? 'Gratis' : 'Rp ' + n.toLocaleString('id-ID'); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function tgl(s, jam) { if (!s) return '-'; var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/); if (!m) return esc(s); return +m[3] + ' ' + BULAN[+m[2] - 1] + ' ' + m[1] + (jam !== false && m[4] ? ' · ' + m[4] + '.' + m[5] : ''); }
function durasi(d) { d = Math.round(Number(d) || 0); var m = Math.floor(d / 60), s = d % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
function inisial(n) { return esc(String(n || '?').trim().charAt(0).toUpperCase()); }
function avatar(me, cls) { return '<span class="avatar ' + (cls || '') + '">' + (me && me.foto_url ? '<img src="' + esc(me.foto_url) + '" alt="" referrerpolicy="no-referrer" loading="lazy">' : inisial(me && me.nama)) + '</span>'; }
function judulHL(t) { return esc(t).replace(/\*(.+?)\*/g, '<span class="hl">$1</span>'); }
function cincin(persen, besar) {
  var r = besar ? 40 : 25, sz = besar ? 92 : 58, k = 2 * Math.PI * r, p = Math.max(0, Math.min(100, Number(persen) || 0));
  return '<div class="cincin ' + (besar ? 'besar' : '') + '"><svg width="' + sz + '" height="' + sz + '" viewBox="0 0 ' + sz + ' ' + sz + '"><circle cx="' + sz / 2 + '" cy="' + sz / 2 + '" r="' + r + '" fill="none" stroke="var(--pri-s)" stroke-width="' + (besar ? 9 : 6) + '"/><circle cx="' + sz / 2 + '" cy="' + sz / 2 + '" r="' + r + '" fill="none" stroke="var(--pri)" stroke-width="' + (besar ? 9 : 6) + '" stroke-linecap="round" stroke-dasharray="' + k + '" stroke-dashoffset="' + (k * (1 - p / 100)) + '"/></svg><b>' + p + '%</b></div>';
}
var LOGO_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 7l-5 5 5 5"/><path d="M16 7l5 5-5 5"/><path d="M13.5 4l-3 16"/></svg>';
function logoHTML(admin) { return '<a href="#/" class="logo" aria-label="Beranda EdGas"><span class="logo-ikon">' + LOGO_SVG + '</span><span><b>EdGas' + (admin ? ' Admin' : '') + '</b><small>by yipsstudio</small></span></a>'; }
function waLink(no, teks) { no = String(no || '').replace(/\D/g, '').replace(/^0/, '62'); return 'https://wa.me/' + no + (teks ? '?text=' + encodeURIComponent(teks) : ''); }
function qs(o) { var k = Object.keys(o || {}).filter(function (x) { return o[x] !== '' && o[x] !== undefined && o[x] !== null; }); return k.length ? '?' + k.map(function (x) { return encodeURIComponent(x) + '=' + encodeURIComponent(o[x]); }).join('&') : ''; }
var simpanLokal = { get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }, del: function (k) { try { localStorage.removeItem(k); } catch (e) { } } };

/* ---------------- Bilah muat, toast, modal ---------------- */
var Muat = {
  n: 0, el: null,
  mulai: function () { if (!this.el) this.el = $('#bilahMuat'); this.n++; if (this.n === 1 && this.el) { this.el.style.transition = 'none'; this.el.style.width = '0'; void this.el.offsetWidth; this.el.style.transition = ''; this.el.classList.add('jalan'); } },
  selesai: function () { var el = this.el; this.n = Math.max(0, this.n - 1); if (!this.n && el) { el.classList.remove('jalan'); el.style.width = '100%'; setTimeout(function () { if (!Muat.n) { el.style.opacity = '0'; setTimeout(function () { el.style.width = '0'; el.style.opacity = ''; }, 300); } }, 160); } }
};
var Toast = function (pesan, jenis, ms) {
  var w = $('#toasts'); if (!w) return;
  var el = document.createElement('div'); el.className = 'toast ' + (jenis || 'ok'); el.setAttribute('role', 'status');
  el.innerHTML = ik(jenis === 'err' ? 'error' : jenis === 'warn' ? 'warning' : 'check_circle', 'fill') + '<span>' + esc(pesan) + '</span>';
  w.appendChild(el); setTimeout(function () { el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(function () { el.remove(); }, 300); }, ms || 3200);
};
var Modal = {
  buka: function (o) {
    var lapis = document.createElement('div'); lapis.className = 'lapis' + (o.kanan ? ' kanan' : '');
    lapis.innerHTML = '<div class="modal ' + (o.lebar ? 'lebar' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul || '') + '">' +
      (o.judul !== false ? '<div class="modal-kepala"><h3>' + (o.judulHTML || esc(o.judul || '')) + '</h3><button class="btn ghost sm ikon" data-tutup aria-label="Tutup">' + ik('close') + '</button></div>' : '') +
      '<div class="modal-isi">' + (o.isi || '') + '</div>' + (o.kaki ? '<div class="modal-kaki">' + o.kaki + '</div>' : '') + '</div>';
    document.body.appendChild(lapis); document.body.style.overflow = 'hidden';
    var m = { el: lapis, isi: $('.modal-isi', lapis), tutup: function () { if (!lapis.parentNode) return; lapis.remove(); if (!$('.lapis')) document.body.style.overflow = ''; document.removeEventListener('keydown', esc_); if (o.saatTutup) o.saatTutup(); } };
    var esc_ = function (e) { if (e.key === 'Escape') m.tutup(); };
    document.addEventListener('keydown', esc_);
    lapis.addEventListener('click', function (e) { if (e.target === lapis || e.target.closest('[data-tutup]')) m.tutup(); });
    if (o.saatBuka) o.saatBuka(m);
    var f = $('input:not([readonly]),textarea,select', lapis); if (f && window.innerWidth > 700) setTimeout(function () { f.focus(); }, 60);
    return m;
  },
  konfirmasi: function (pesan, opsi) {
    opsi = opsi || {};
    return new Promise(function (ok) {
      var selesai = false;
      var m = Modal.buka({ judul: opsi.judul || 'Konfirmasi', isi: '<p>' + pesan + '</p>', kaki: '<button class="btn outline" data-tutup>Batal</button><button class="btn ' + (opsi.bahaya ? 'bahaya' : '') + '" data-ya>' + esc(opsi.ya || 'Ya, lanjutkan') + '</button>', saatTutup: function () { if (!selesai) ok(false); } });
      $('[data-ya]', m.el).onclick = function () { selesai = true; m.tutup(); ok(true); };
    });
  }
};
function tombolMuat(btn, aktif) { if (!btn) return; btn.classList.toggle('memuat', !!aktif); btn.disabled = !!aktif; }
function tampilGalat(form, err) {
  $$('.field', form).forEach(function (f) { f.classList.remove('galat'); var s = $('.salah', f); if (s) s.remove(); });
  var f = err && err.fields, ada = false;
  if (f) Object.keys(f).forEach(function (k) {
    var inp = form.querySelector('[name="' + k + '"]'); if (!inp || typeof f[k] !== 'string') return;
    var fld = inp.closest('.field'); if (!fld) return; ada = true;
    fld.classList.add('galat'); var s = document.createElement('div'); s.className = 'salah'; s.textContent = f[k]; fld.appendChild(s);
  });
  if (!ada) Toast((err && err.message) || 'Terjadi kesalahan.', 'err');
}
function dataForm(form) { var o = {}; $$('[name]', form).forEach(function (el) { if (el.type === 'checkbox') o[el.name] = el.checked; else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; } else if (el.type !== 'file') o[el.name] = el.value; }); return o; }

/* ---------------- Klien API ---------------- */
var BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('pub.boot pub.produk pub.pameran auth.boot auth.ping kelas.saya kelas.buka redeem.info bootcamp.data sertifikat.lihat sumber.data admin.list admin.ringkas order.list batch.ringkas batch.absensi user.hak log.list rahasia.status notif.kuras');
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);

var API = {
  token: '', putus: false, lastMs: 0, kontak: 0,
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      self.kontak = Date.now();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action.indexOf('auth.') !== 0 && Sesi.token) Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah, o.hanya);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, bolehUlang = BACA[req.action] || req.action === 'batch';
    var p = DEMO ? window.DemoServer.post(req) : (function () {
      var ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Anyone".'); } },
          function (e) { clearTimeout(batas); throw e; });
    })();
    return p.then(function (res) {
      self.putus = false;
      if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
      return res;
    }, function (err) {
      if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
      self.putus = true;
      throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
    });
  },
  hangatkan: function (l) {
    if (DEMO) return;
    try { var k = 'warm_' + l, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + l, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
var kurasNotif = debounce(function () { if (Sesi.token) API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);

/* ---------------- Lapisan data: SWR + dedupe + batch + prefetch ---------------- */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false);
  },
  intip: function (a, p) { var e = this.c[this.kunci(a, p)]; return e ? e.d : null; },
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (a === 'auth.boot') Sesi.terapkanBoot(d);
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED' && Sesi.token) Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  /* hanya: daftar awalan aksi yang terdampak (mis. progres video) agar cache lain tetap instan */
  setelahTulis: function (minta, hasil, hanya) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { if (hanya && !hanya.some(function (h) { return k.indexOf(h) === 0; })) return; c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) {
      var q = minta && minta[i];
      if (r && r.ok && q) { self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; if (q[0] === 'auth.boot') Sesi.terapkanBoot(r.data); }
    });
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + (Sesi.uid || 'tamu')); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + (Sesi.uid || 'tamu'), JSON.stringify(o)); } catch (e) { } }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + (Sesi.uid || 'tamu')) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; o[k].tulis = false; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ---------------- Sesi ---------------- */
var Sesi = {
  token: '', me: null, boot: null, uid: '',
  muat: function () {
    var s = simpanLokal.get('edg_sesi', null);
    if (!s || !s.token) return false;
    if (Date.now() - (simpanLokal.get('edg_akt', 0) || 0) > 30 * 60e3) { this.hapus(); return false; }   // 30 menit tidak aktif
    this.token = s.token; this.me = s.me; this.uid = s.me && s.me.id; API.token = s.token;
    return true;
  },
  simpan: function (token, me) { this.token = token; this.me = me; this.uid = me.id; API.token = token; simpanLokal.set('edg_sesi', { token: token, me: me }); simpanLokal.set('edg_akt', Date.now()); },
  simpanToken: function (t) { this.token = t; var s = simpanLokal.get('edg_sesi', null); if (s) { s.token = t; simpanLokal.set('edg_sesi', s); } },
  terapkanBoot: function (b) {
    if (!b || !b.me) return; this.boot = b; this.me = b.me; this.uid = b.me.id;
    var s = simpanLokal.get('edg_sesi', null); if (s) { s.me = b.me; simpanLokal.set('edg_sesi', s); }
    try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { }
    Shell.perbaruiPengguna();
  },
  bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  hapus: function () {
    try { sessionStorage.removeItem('boot_' + this.uid); } catch (e) { }
    Data.hapusSemua();
    this.token = ''; this.me = null; this.boot = null; this.uid = ''; API.token = '';
    simpanLokal.del('edg_sesi');
  },
  berakhir: function (pesan) {
    if (!this.token) return;
    try { if (window.Pemutar) Pemutar.simpanSekarang(); } catch (e) { }
    this.hapus(); Toast(pesan || 'Sesi berakhir. Silakan masuk lagi.', 'warn', 4500);
    location.hash = '#/login';
  },
  keluar: function () { this.hapus(); Toast('Anda sudah keluar.'); location.hash = '#/explore'; Shell.tipe = ''; Router.tampilkan(); },
  masuk: function (aksi, payload) {
    Data.hapusSemua();
    payload.perangkat = navigator.userAgent.slice(0, 110);
    return T(aksi, payload, { lengkap: true, sesudah: [['auth.boot', {}], ['pub.boot', {}]] }).then(function (res) {
      Sesi.simpan(res.data.token, res.data.me);
      var boot = res.sesudah && res.sesudah[0];
      if (boot && boot.ok) Sesi.terapkanBoot(boot.data);
      if (res.sesudah) Data.setelahTulis([['auth.boot', {}], ['pub.boot', {}]], res.sesudah);
      Object.keys(Data.c).forEach(function (k) { Data.c[k].tulis = false; Data.c[k].basi = false; });
      return res.data;
    });
  },
  peran: function () { return this.me ? this.me.role : 'tamu'; },
  admin: function () { return ['admin', 'super_admin'].indexOf(this.peran()) > -1; },
  sup: function () { return this.peran() === 'super_admin'; }
};

/* ---------------- Aktivitas & batas 30 menit ---------------- */
var Idle = {
  terakhir: Date.now(),
  aktif: function () {
    var now = Date.now(); if (now - this.terakhir < 5000) return;
    this.terakhir = now; simpanLokal.set('edg_akt', now);
    if (Sesi.token && now - API.kontak > 10 * 60e3) { API.kontak = now; API.panggil('auth.ping', {}, { diam: true }).catch(function () { }); }
  },
  pasang: function () {
    var f = function () { Idle.aktif(); };
    ['click', 'keydown', 'touchstart', 'scroll', 'mousemove'].forEach(function (ev) { document.addEventListener(ev, f, { passive: true }); });
    setInterval(function () {
      if (!Sesi.token) return;
      var akt = Math.max(Idle.terakhir, simpanLokal.get('edg_akt', 0) || 0);
      if (Date.now() - akt > 30 * 60e3) Sesi.berakhir('Sesi berakhir karena 30 menit tidak aktif. Progres Anda sudah tersimpan.');
    }, 30000);
  }
};

/* ---------------- Tema & PWA ---------------- */
var Tema = {
  pasang: function () { var t = simpanLokal.get('edg_tema', null) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang'); this.set(t); },
  set: function (t) { document.documentElement.setAttribute('data-tema', t); simpanLokal.set('edg_tema', t); var m = $('meta[name=theme-color]'); if (m) m.content = t === 'gelap' ? '#0B1220' : '#2563EB'; },
  tukar: function () { this.set(document.documentElement.getAttribute('data-tema') === 'gelap' ? 'terang' : 'gelap'); }
};
var PWA = {
  prompt: null,
  pasang: function () {
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); PWA.prompt = e; });
    if ('serviceWorker' in navigator && location.protocol !== 'file:') window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
  },
  terpasang: function () { return matchMedia('(display-mode: standalone)').matches || navigator.standalone; },
  instal: function () {
    if (this.terpasang()) return Toast('Aplikasi sudah terpasang di perangkat ini.');
    if (this.prompt) { this.prompt.prompt(); this.prompt.userChoice.then(function (r) { if (r.outcome === 'accepted') Toast('Aplikasi EdGas dipasang 🎉'); PWA.prompt = null; }); return; }
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    Modal.buka({ judul: 'Pasang Aplikasi EdGas', isi: '<div class="kol">' + (ios
      ? '<p>Di iPhone / iPad (Safari):</p><ol class="mut" style="margin:0;padding-left:20px;line-height:1.9"><li>Tekan tombol <b>Bagikan</b> ' + ik('ios_share') + '</li><li>Pilih <b>Tambah ke Layar Utama</b></li><li>Tekan <b>Tambah</b></li></ol>'
      : '<p>Di Chrome / Edge (HP, tablet, atau laptop):</p><ol class="mut" style="margin:0;padding-left:20px;line-height:1.9"><li>Buka menu ' + ik('more_vert') + ' di pojok kanan atas</li><li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b></li><li>Konfirmasi <b>Instal</b></li></ol>') + '</div>', kaki: '<button class="btn" data-tutup>Mengerti</button>' });
  }
};

/* ---------------- Router instan ---------------- */
var Halaman = {};
function hal(id, def) { Halaman[id] = def; }
var HST = {};   // state filter/tab per halaman
var Router = {
  seq: 0, kini: null,
  urai: function () {
    var h = location.hash.replace(/^#\/?/, ''), bagi = h.split('?'), path = bagi[0].split('/').filter(Boolean), q = {};
    (bagi[1] || '').split('&').forEach(function (x) { if (!x) return; var kv = x.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); });
    return { id: path[0] || '', params: path.slice(1).map(decodeURIComponent), q: q };
  },
  tujuanAwal: function () { return Sesi.token ? 'beranda' : 'explore'; },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    var r = this.urai();
    if (!r.id || !Halaman[r.id]) { location.replace('#/' + this.tujuanAwal()); if (!r.id) return; r = this.urai(); }
    var def = Halaman[r.id];
    if (def.akses === 'tamu' && Sesi.token) { location.replace('#/beranda'); return; }
    if (r.id === 'explore' && Sesi.token) { location.replace('#/beranda'); return; }
    if (['member', 'admin', 'super'].indexOf(def.akses) > -1 && !Sesi.token) { simpanLokal.set('edg_lanjut', location.hash); location.replace('#/login'); return; }
    if (def.akses === 'admin' && !Sesi.admin()) { Toast('Halaman khusus admin.', 'warn'); location.replace('#/beranda'); return; }
    if (def.akses === 'super' && !Sesi.sup()) { Toast('Halaman khusus Super Admin.', 'warn'); location.replace('#/beranda'); return; }
    var seq = ++this.seq, self = this;
    if (window.Pemutar && r.id !== 'belajar') Pemutar.lepas();
    var layout = def.layout || (Sesi.token ? 'app' : 'publik');
    Shell.pasang(layout, r, def);
    var isi = $('#isi'), el = document.createElement('div'); el.className = 'isi-hal';
    var lama = isi.firstElementChild, diam = opsi.diam && this.kini && this.kini.id === r.id;
    var ctx = {
      id: r.id, params: r.params, q: r.q, el: el, diam: diam,
      basi: function () { return seq !== self.seq; },
      aksi: function (peta) { el.addEventListener('click', function (e) { var t = e.target.closest('[data-aksi]'); if (!t || !el.contains(t)) return; var f = peta[t.getAttribute('data-aksi')]; if (f) { e.preventDefault(); f(t, e); } }); },
      on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(t, e); }); },
      judul: function (t) { Shell.judul(t); }
    };
    this.kini = r;
    if (!diam) { Shell.judul(def.judul || ''); document.title = (def.judul ? def.judul + ' · ' : '') + 'EdGas by yipsstudio'; }
    var skel = null;
    if (!diam) skel = setTimeout(function () { if (seq === self.seq) { isi.innerHTML = '<div class="isi-hal">' + Kerangka(def.kerangka) + '</div>'; } }, 90);
    else if (lama) lama.classList.add('meredup');
    var posisi = window.scrollY;
    Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      clearTimeout(skel); if (seq !== self.seq) return;
      isi.innerHTML = ''; isi.appendChild(el);
      if (diam) { el.style.animation = 'none'; window.scrollTo(0, posisi); } else window.scrollTo(0, 0);
      if (def.setelah) def.setelah(ctx);
    }).catch(function (err) {
      clearTimeout(skel); if (seq !== self.seq) return;
      console.error(err);
      isi.innerHTML = '<div class="isi-hal"><div class="kartu kosong"><div class="ilus-ubin">' + ik(err.code === 'JARINGAN' ? 'wifi_off' : 'error') + '</div><h3>' + (err.code === 'JARINGAN' ? 'Tidak dapat terhubung' : 'Gagal memuat halaman') + '</h3><p>' + esc(err.message) + '</p><button class="btn" onclick="Router.tampilkan()">' + ik('refresh') + 'Coba lagi</button></div></div>';
    });
  },
  segarkanDiam: debounce(function () { var k = Router.kini && Halaman[Router.kini.id]; if (k && k.tanpaSegarDiam) return; if (!$('.lapis')) Router.tampilkan({ diam: true }); }, 120),
  muatUlang: function () { Router.tampilkan({ diam: true }); }
};
function Kerangka(jenis) {
  var k = function (h, w, r) { return '<div class="skel" style="height:' + h + 'px;width:' + (w || '100%') + ';border-radius:' + (r || 12) + 'px"></div>'; };
  if (jenis === 'tabel') return '<div class="kol">' + k(28, '40%') + '<div class="grid g4">' + k(96) + k(96) + k(96) + k(96) + '</div>' + k(380, '100%', 16) + '</div>';
  if (jenis === 'auth') return '';
  return '<div class="kol" style="gap:16px">' + k(28, '45%') + k(160, '100%', 20) + '<div class="grid g3">' + k(110) + k(110) + k(110) + '</div><div class="grid g3">' + k(240, '100%', 16) + k(240, '100%', 16) + k(240, '100%', 16) + '</div></div>';
}

/* ---------------- Kerangka tampilan (shell) ---------------- */
var MENU = [
  { g: 'Belajar', item: [['beranda', 'home', 'Beranda'], ['kelas', 'play_circle', 'Kelas Saya'], ['bootcamp', 'rocket_launch', 'Bootcamp'], ['redeem', 'redeem', 'Redeem']] },
  { g: 'Sumber Daya', item: [['katalog', 'storefront', 'Katalog'], ['pameran', 'collections', 'Pameran Karya'], ['skill', 'auto_awesome', 'Skill AI'], ['template', 'description', 'Template & PRD'], ['panduan', 'menu_book', 'Panduan']] },
  { g: 'Akun', item: [['profil', 'person', 'Profil']] },
  { g: 'Konten', peran: 'admin', item: [['admin/produk', 'storefront', 'Tampilan Katalog', 'hanyaAdmin'], ['admin/landing', 'web', 'Landing'], ['admin/pengumuman', 'campaign', 'Pengumuman'], ['admin/faq', 'help', 'FAQ'], ['admin/panduan', 'menu_book', 'Panduan'], ['admin/akses', 'bolt', 'Akses Cepat'], ['admin/materi', 'video_library', 'Materi'], ['admin/skill', 'psychology', 'Skill AI'], ['admin/showcase', 'collections_bookmark', 'Showcase'], ['admin/testimoni', 'reviews', 'Testimoni']] },
  { g: 'Operasional', peran: 'super', item: [['admin/produk', 'inventory_2', 'Produk & Kode'], ['admin/order', 'shopping_cart', 'Order'], ['admin/batch', 'calendar_month', 'Batch'], ['admin/absensi', 'fact_check', 'Absensi'], ['admin/pengguna', 'group', 'Pengguna'], ['admin/pengaturan', 'settings', 'Pengaturan'], ['admin/log', 'history', 'Log']] }
];
var NAV_BAWAH = [['beranda', 'home', 'Beranda'], ['kelas', 'play_circle', 'Kelas'], ['bootcamp', 'rocket_launch', 'Bootcamp'], ['redeem', 'redeem', 'Redeem'], ['lainnya', 'grid_view', 'Lainnya']];
var Shell = {
  tipe: '',
  pub: function () { return Data.intip('pub.boot', {}) || {}; },
  set: function () { return this.pub().setelan || {}; },
  pasang: function (tipe, r, def) {
    var root = $('#app');
    if (this.tipe !== tipe) {
      this.tipe = tipe;
      if (tipe === 'app') root.innerHTML = this.htmlApp();
      else if (tipe === 'publik') root.innerHTML = this.htmlPublik();
      else root.innerHTML = '<main id="isi"></main>';
      this.ikat(root);
    }
    var aktif = r.id + (r.params[0] && r.id === 'admin' ? '/' + r.params[0] : '');
    $$('[data-nav]', root).forEach(function (a) {
      var n = a.getAttribute('data-nav');
      a.classList.toggle('aktif', n === aktif || (n === 'kelas' && r.id === 'belajar') || (n === 'lainnya' && ['skill', 'template', 'panduan', 'profil', 'lainnya', 'katalog', 'pameran', 'produk', 'admin', 'sertifikat'].indexOf(r.id) > -1));
    });
    var tb = $('.topbar', root); if (tb) tb.classList.toggle('dengan-judul', !!def.judulHP);
    var mh = $('.menu-hp'); if (mh) mh.classList.remove('buka');
  },
  judul: function (t) { var h = $('#judulHal'); if (h) h.textContent = t; },
  htmlApp: function () {
    var peran = Sesi.peran(), self = this, me = Sesi.me || {};
    var nav = MENU.filter(function (g) { return !g.peran || (g.peran === 'admin' && Sesi.admin()) || (g.peran === 'super' && Sesi.sup()); }).map(function (g) {
      return '<div class="side-grup">' + g.g + '</div>' + g.item.filter(function (i) { return !(i[3] === 'hanyaAdmin' && Sesi.sup()); }).map(function (i) { return '<a href="#/' + i[0] + '" data-nav="' + i[0] + '" data-pf="' + i[0] + '">' + ik(i[1]) + '<span>' + i[2] + '</span>' + (i[0] === 'admin/showcase' ? '<span class="hitung" id="hitShowcase" hidden></span>' : '') + '</a>'; }).join('');
    }).join('');
    return '<div class="app"><aside class="sidebar">' + logoHTML(peran !== 'peserta') + '<nav class="side-nav" aria-label="Menu utama">' + nav + '</nav>' +
      '<div class="side-kaki"><div class="baris" id="sideUser">' + avatar(me, 'sm') + '<div class="grow"><div class="tebal kecil terpotong">' + esc(me.nama || '') + '</div><span class="badge b-' + esc(peran) + '">' + labelPeran(peran) + '</span></div><button class="btn ghost sm ikon" data-keluar aria-label="Keluar" title="Keluar">' + ik('logout') + '</button></div></div></aside>' +
      '<div class="utama"><header class="topbar"><div class="dalam"><span class="logo-hp">' + logoHTML() + '</span><h1 id="judulHal" class="grow"></h1>' +
      '<button class="bulat-btn" data-ganti-tema aria-label="Ganti tema">' + ik('dark_mode') + '</button>' +
      '<button class="bulat-btn" data-lonceng aria-label="Pengumuman">' + ik('notifications') + '<i class="titik-merah" id="titikLonceng" hidden></i></button>' +
      '<a href="#/profil" class="pil-user" id="pilUser">' + avatar(me, 'sm') + '<span class="terpotong" style="max-width:120px">' + esc((me.nama || '').split(' ')[0]) + '</span></a></div></header>' +
      '<main class="konten" id="isi"></main></div>' +
      '<nav class="navbawah" aria-label="Navigasi bawah">' + NAV_BAWAH.map(function (i) { return '<a href="#/' + i[0] + '" data-nav="' + i[0] + '" data-pf="' + i[0] + '">' + ik(i[1]) + '<span>' + i[2] + '</span></a>'; }).join('') + '</nav></div>';
  },
  htmlPublik: function () {
    var s = this.set(), p = this.pub(), ditutup = simpanLokal.get('edg_tutup', {});
    var umum = (p.pengumuman || []).filter(function (a) { return !ditutup[a.id]; })[0];
    return (umum ? '<div class="pengumuman-bar" data-umum="' + esc(umum.id) + '"><div class="wadah">' + ik('campaign') + '<span>' + esc(umum.judul) + (umum.isi ? ' ' + esc(umum.isi) : '') + (umum.link ? ' <a href="' + esc(umum.link) + '">Lihat detail</a>' : '') + '</span>' + (umum.bisa_ditutup ? '<button data-tutup-umum aria-label="Tutup pengumuman">' + ik('close') + '</button>' : '') + '</div></div>' : '') +
      '<header class="header-pub"><div class="wadah">' + logoHTML() + '<nav class="nav-pub" aria-label="Menu publik"><a href="#/katalog" data-nav="katalog" data-pf="katalog">Katalog</a><a href="#/pameran" data-nav="pameran" data-pf="pameran">Pameran Karya</a><a href="#/explore?faq=1">Panduan</a></nav>' +
      '<div class="aksi-pub"><button class="bulat-btn" data-ganti-tema aria-label="Ganti tema">' + ik('dark_mode') + '</button><a href="#/login" class="btn outline sm">Masuk</a><a href="#/daftar" class="btn sm daftar-btn">Daftar</a><button class="btn ghost sm ikon btn-menu" data-menu aria-label="Menu">' + ik('menu') + '</button></div></div></header>' +
      '<div class="menu-hp"><a href="#/katalog">Katalog</a><a href="#/pameran">Pameran Karya</a><a href="#/explore?faq=1">Panduan & FAQ</a><a href="#/daftar">Daftar Gratis</a></div>' +
      '<main id="isi"></main>' +
      '<footer class="footer-pub"><div class="wadah"><div>' + logoHTML() + '<p class="mut kecil" style="margin-top:12px;max-width:340px">' + esc(s.footer_teks || 'Portal belajar Google Apps Script untuk pemula.') + '</p></div>' +
      '<div><h4>Belajar</h4><a href="#/katalog">Katalog</a><a href="#/pameran">Pameran Karya</a><a href="#/daftar">Daftar</a><a href="#/login">Masuk</a></div>' +
      '<div><h4>Bantuan</h4>' + (s.cs_wa ? '<a href="' + waLink(s.cs_wa, 'Halo admin EdGas, saya butuh bantuan.') + '" target="_blank" rel="noopener">Helpdesk WhatsApp</a>' : '') + (s.grup_wa ? '<a href="' + esc(s.grup_wa) + '" target="_blank" rel="noopener">Komunitas WhatsApp</a>' : '') + (s.instagram ? '<a href="' + esc(s.instagram) + '" target="_blank" rel="noopener">Instagram</a>' : '') + (s.youtube ? '<a href="' + esc(s.youtube) + '" target="_blank" rel="noopener">YouTube</a>' : '') + '</div></div>' +
      '<div class="wadah hak-cipta">© ' + new Date().getFullYear() + ' ' + esc(s.brand_nama || 'EdGas by yipsstudio') + '. Belajar Google Apps Script untuk pemula.</div></footer>';
  },
  ikat: function (root) {
    if (root.__terikat) return; root.__terikat = true;
    root.addEventListener('click', function (e) {
      if (e.target.closest('[data-ganti-tema]')) { Tema.tukar(); return; }
      if (e.target.closest('[data-keluar]')) { Modal.konfirmasi('Keluar dari akun Anda?', { ya: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); }); return; }
      if (e.target.closest('[data-menu]')) { $('.menu-hp').classList.toggle('buka'); return; }
      if (e.target.closest('[data-lonceng]')) { Shell.lonceng(); return; }
      var tu = e.target.closest('[data-tutup-umum]');
      if (tu) { var bar = tu.closest('[data-umum]'), d = simpanLokal.get('edg_tutup', {}); d[bar.getAttribute('data-umum')] = 1; simpanLokal.set('edg_tutup', d); bar.remove(); }
    });
  },
  perbaruiPengguna: function () {
    if (this.tipe !== 'app') return;
    var me = Sesi.me || {}, b = Sesi.boot || {};
    var p = $('#pilUser'); if (p) p.innerHTML = avatar(me, 'sm') + '<span class="terpotong" style="max-width:120px">' + esc((me.nama || '').split(' ')[0]) + '</span>';
    var t = $('#titikLonceng'); if (t) t.hidden = !(b.pengumuman || []).some(function (a) { return !(simpanLokal.get('edg_tutup', {}))[a.id]; });
  },
  lonceng: function () {
    var b = Sesi.boot || {}, list = b.pengumuman || [];
    simpanLokal.set('edg_lonceng', Date.now());
    Modal.buka({ judul: 'Pengumuman', isi: list.length ? '<div class="daftar-item">' + list.map(function (a) { return '<div class="item atas">' + '<span class="ikon-ubin sm">' + ik('campaign') + '</span><div class="grow"><div class="tebal">' + esc(a.judul) + '</div>' + (a.isi ? '<p class="mut kecil">' + esc(a.isi) + '</p>' : '') + (a.link ? '<a class="tautan" href="' + esc(a.link) + '" data-tutup>Lihat detail ' + ik('arrow_forward') + '</a>' : '') + '</div></div>'; }).join('') + '</div>' : '<div class="kosong"><div class="ilus-ubin">' + ik('notifications_off') + '</div><h3>Belum ada pengumuman</h3></div>' });
    var t = $('#titikLonceng'); if (t) t.hidden = true;
  }
};
function labelPeran(p) { return { super_admin: 'Super Admin', admin: 'Admin', peserta: 'Member' }[p] || p; }

/* Prefetch berdasarkan niat (kursor/jari mendekati menu) */
var niatTerakhir = {};
['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var a = e.target.closest && e.target.closest('[data-pf]'); if (!a) return;
    var id = a.getAttribute('data-pf').split('/')[0], d = Halaman[id];
    if (!d || !d.muat || Date.now() - (niatTerakhir[id] || 0) < 30000) return;
    if (['member', 'admin', 'super'].indexOf(d.akses) > -1 && !Sesi.token) return;
    niatTerakhir[id] = Date.now();
    var path = a.getAttribute('data-pf').split('/');
    Data.prefetch(d.muat({}, path.slice(1)), true);
  }, { passive: true });
});

/* ---------------- Mulai aplikasi ---------------- */
function muatSkrip(src) { return new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = gagal; document.head.appendChild(s); }); }
function mulaiAplikasi() {
  Tema.pasang(); PWA.pasang(); Idle.pasang();
  window.addEventListener('hashchange', function () { if (location.hash === '#install') { history.back(); PWA.instal(); return; } Router.tampilkan(); });
  var siap = DEMO ? muatSkrip('./js/logika.js?v=' + VERSI).then(function () { return muatSkrip('./js/demo.js?v=' + VERSI); }) : Promise.resolve();
  siap.then(function () {
    API.hangatkan('buka');
    var punya = Sesi.muat();
    Data.pulihkanSesi();
    if (punya) {
      var bootLama = Sesi.bootTersimpan();
      if (bootLama) {                                      // F5: tampil tanpa menunggu server
        Sesi.terapkanBoot(bootLama);
        Router.tampilkan();
        API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
          if (hashData(b) !== hashData(bootLama)) { Data.c[Data.kunci('auth.boot', {})] = { d: b, t: Date.now(), h: hashData(b) }; Sesi.terapkanBoot(b); Router.segarkanDiam(); }
        }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
      } else {
        Promise.all([Q('auth.boot'), Q('pub.boot')]).then(function () { Router.tampilkan(); }, function (er) { if (er.code === 'AUTH_REQUIRED') { Sesi.hapus(); } Router.tampilkan(); });
      }
      setTimeout(function () { Data.prefetch([['kelas.saya', {}], ['bootcamp.data', {}], ['redeem.info', {}]]); }, 1500);
    } else {
      var pb = Data.intip('pub.boot', {});
      if (pb) Router.tampilkan(); else Q('pub.boot').then(function () { Router.tampilkan(); }, function () { Router.tampilkan(); });
    }
    if (DEMO) setTimeout(function () { Toast('Mode demo: data contoh tersimpan di peramban ini.', 'warn', 4500); }, 800);
  });
}
