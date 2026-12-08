/* =========================================================
   KONFIGURASI FRONTEND EdGas
   Isi GAS_API_URL dengan URL Web App (berakhiran /exec) dari
   Apps Script: Deploy > Manage deployments > salin URL.
   Biarkan kosong ('') untuk MODE DEMO (data contoh di peramban).
   Hanya URL ini yang boleh ada di frontend — semua rahasia
   (token Fonnte, secret) tersimpan di Script Properties.
   ========================================================= */
window.CONFIG = {
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycbwdGHCdQDEWdFIStfFTTOn6qBgPIrpycwtxibjKjXGOMIeCQp3gVYQLRIlIvDbzyFwoyQ/exec'
};