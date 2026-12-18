/**
 * ══════════════════════════════════════════════════════════════════════════
 *  EduClev — CODE WEBSITE UTAMA (Apps Script) · v6
 *  Dipasang di spreadsheet "Data Website EduClev":
 *  Extensions ▸ Apps Script ▸ timpa semua kode dengan file ini ▸ simpan.
 *
 *  TUGASNYA CUMA SATU: menampung hasil formulir pendaftaran dari website
 *  utama (index.html) ke tab "Pendaftaran" — kelas, konsultasi, maupun
 *  daftar akun tryout — lengkap dengan bukti transfer (gambar otomatis
 *  disimpan ke Google Drive).
 *
 *  Konten website (berita, kelas, struktur, form, pengaturan) TIDAK lewat
 *  script ini lagi — sekarang diambil langsung dari fitur "Publikasikan ke
 *  web" (CSV) Google Sheets. Itu sebabnya website utama nggak lagi jeda
 *  5-10 detik saat muat berita acara dan struktur pengurus.
 *
 *  Web tryout juga punya script sendiri (Code_Tryout.gs) yang nempel di
 *  spreadsheet "Tryout EduClev". Dua-duanya mandiri.
 *
 *  CARA DEPLOY:
 *  1. Buka spreadsheet "Data Website EduClev" ▸ Extensions ▸ Apps Script.
 *  2. Timpa semua kode di editor dengan file ini. Simpan (Ctrl+S).
 *  3. Jalankan fungsi setup() satu kali (izin akun di-approve, data lama aman).
 *  4. Deploy ▸ New deployment ▸ Web app ▸ Execute as: Me ▸ Who has access:
 *     Anyone ▸ Deploy.
 *  5. Salin URL yang berakhiran /exec, paste ke KONFIG.apiDaftar di index.html.
 *
 *  YANG DITULIS KE TAB "Pendaftaran":
 *  Timestamp | Jenis_Daftar | Item | Nama_Lengkap | Email | NIM_NISN | No_WA |
 *  Asal_Institusi | Jawaban_Tambahan | Link_Bukti_Transfer | Status | Catatan
 *
 *  Peserta yang daftar AKUN TRYOUT belum otomatis bisa login — salin manual
 *  barisnya ke spreadsheet Tryout (tab Pendaftaran/Pengguna) sesuai PANDUAN.
 * ══════════════════════════════════════════════════════════════════════════
 */

const CFG = {
  TZ               : 'Asia/Jakarta',
  NAMA_FOLDER_BUKTI: 'Bukti Transfer EduClev',
  MAX_FILE         : 3,          // maksimal gambar bukti per pendaftaran
  MAX_FILE_BYTES   : 2000000,    // batas tiap gambar setelah dikompres browser (~2 MB)
  MAX_TAMBAHAN     : 15          // maksimal field tambahan
};

const TAB = {
  PENDAFTARAN: 'Pendaftaran',
  PENGATURAN : 'Pengaturan',
  FORM       : 'Form'
};

const HEADER_PENDAFTARAN = ['Timestamp', 'Jenis_Daftar', 'Item', 'Nama_Lengkap', 'Email',
                            'NIM_NISN', 'No_WA', 'Asal_Institusi', 'Jawaban_Tambahan',
                            'Link_Bukti_Transfer', 'Status', 'Catatan'];

/* ════════════════════════════ ROUTER ════════════════════════════ */

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (String(p.action || '') === 'ping') {
    return json_({ ok: true, layanan: 'EduClev Website API (v6) aktif',
                   waktu: Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm:ss') });
  }
  return json_({ ok: false, error: 'Action tidak dikenal: ' + p.action });
}

function doPost(e) {
  let b = {};
  try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (_) { b = {}; }
  if (typeof b !== 'object' || b === null) b = {};
  try {
    if (String(b.action || '') === 'daftar') return json_(daftarBaru_(b));
    return json_({ ok: false, error: 'Action tidak dikenal: ' + b.action });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  }
}

/* ════════════════════════════ PENDAFTARAN ════════════════════════════ */
/**
 * Terima satu pendaftaran dari form website utama.
 * Payload dari index.html:
 *   { action:'daftar', jenis:'Kelas'|'Konsultasi'|'Tryout', item:'...',
 *     nama, email, nimnis, wa, asal,
 *     tambahan: { 'Label field': 'jawaban', ... },
 *     files: [ { field:'Label field', nama:'bukti.jpg', data:'data:image/jpeg;base64,...' } ] }
 */
function daftarBaru_(b) {
  const jenis = String(b.jenis || '').trim();
  let   item  = String(b.item  || '').trim().slice(0, 120);
  const nama  = String(b.nama  || '').trim().slice(0, 100);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 120);
  const nimnis= String(b.nimnis|| '').trim().slice(0, 30);
  const wa    = String(b.wa    || '').trim().slice(0, 25);
  const asal  = String(b.asal  || '').trim().slice(0, 120);

  if (['Kelas', 'Konsultasi', 'Tryout'].indexOf(jenis) === -1) {
    return { ok: false, error: 'Jenis pendaftaran tidak dikenal.' };
  }
  if (nama.length < 2)  return { ok: false, error: 'Nama lengkap wajib diisi.' };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Format email masih salah. Periksa lagi ya.' };
  }
  if (!nimnis) return { ok: false, error: 'NIM atau NISN wajib diisi.' };
  if (!item)   item = jenis === 'Tryout' ? 'Akun Tryout' : jenis;

  /* Field tambahan dari tab Form: rapikan jadi daftar {label, nilai} */
  const tambahan = [];
  if (b.tambahan && typeof b.tambahan === 'object') {
    Object.keys(b.tambahan).forEach(function (k) {
      if (tambahan.length >= CFG.MAX_TAMBAHAN) return;
      const label = String(k || '').trim().slice(0, 120);
      const nilai = String(b.tambahan[k] === undefined || b.tambahan[k] === null ? '' : b.tambahan[k]).trim().slice(0, 500);
      if (label && nilai) tambahan.push({ label: label, nilai: nilai });
    });
  }

  const sh = wajibPendaftaran_();

  /* Cegah dobel untuk pendaftaran akun tryout: email + NIM/NISN sama = sudah terdaftar */
  if (jenis === 'Tryout') {
    const sudah = bacaPendaftaran_().some(function (r) {
      return String(r.Email || '').trim().toLowerCase() === email &&
             String(r.NIM_NISN || '').trim().toUpperCase() === nimnis.toUpperCase();
    });
    if (sudah) {
      return { ok: true, sudahTerdaftar: true,
               pesan: 'Email dan NIM atau NISN ini sudah pernah didaftarkan. Tunggu konfirmasi admin via WhatsApp ya, lalu coba login lagi di web tryout.' };
    }
  }

  /* Simpan bukti transfer (gambar terkompres dari browser) ke Drive */
  const linkBukti = simpanBukti_(b.files, jenis, nimnis, nama);

  const baris = [
    Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm:ss'),
    jenis,
    item,
    nama,
    email,
    nimnis,
    wa,
    asal,
    JSON.stringify(tambahan),
    linkBukti,
    'BARU',
    ''
  ];

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    sh.appendRow(baris);
  } finally {
    lock.releaseLock();
  }

  return {
    ok: true,
    sudahTerdaftar: false,
    pesan: 'Pendaftaran berhasil dan udah masuk ke database EduClev. '
         + 'Admin bakal cek dan hubungi kamu via WhatsApp untuk konfirmasi jadwal dan pembayaran.'
  };
}

/* Folder bukti transfer: dari kunci FOLDER_BUKTI di tab Pengaturan,
 * kalau kosong pakai/buat folder "Bukti Transfer EduClev" di My Drive. */
function folderBukti_() {
  const id = String(bacaPengaturan_()['FOLDER_BUKTI'] || '').trim();
  try {
    if (id) return DriveApp.getFolderById(id);
  } catch (e) { /* ID salah → buat/cari folder default */ }
  const it = DriveApp.getFoldersByName(CFG.NAMA_FOLDER_BUKTI);
  return it.hasNext() ? it.next() : DriveApp.createFolder(CFG.NAMA_FOLDER_BUKTI);
}

/* Simpan daftar file bukti → kumpulan link Drive (dipisah baris baru). */
function simpanBukti_(files, jenis, nimnis, nama) {
  if (!Array.isArray(files) || !files.length) return '';
  const folder = folderBukti_();
  const links = [];
  const tag = Utilities.formatDate(new Date(), CFG.TZ, 'yyyyMMdd-HHmmss');
  for (let i = 0; i < files.length && i < CFG.MAX_FILE; i++) {
    const f = files[i] || {};
    const data = String(f.data || '');
    const m = data.match(/^data:(image\/(?:png|jpe?g|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!m) continue;
    const bytes = Utilities.base64Decode(m[2]);
    if (bytes.length > CFG.MAX_FILE_BYTES) continue;   // buang yang gede banget
    const ext = m[1] === 'image/png' ? 'png' : (m[1] === 'image/webp' ? 'webp' : 'jpg');
    const namaFile = ('bukti-' + jenis + '-' + String(nimnis || 'tanpa-nim').replace(/[^\w-]+/g, '') + '-' + tag + '-' + (i + 1) + '.' + ext).slice(0, 120);
    const blob = Utilities.newBlob(bytes, m[1], namaFile);
    blob.setContentTypeFromString(m[1]);
    const file = folder.createFile(blob);
    file.setDescription('Bukti transfer ' + jenis + ' — ' + nama + ' (' + nimnis + ')');
    links.push(file.getUrl());
  }
  return links.join('\n');
}

/* ════════════════════════════ HELPER ════════════════════════════ */

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function wajibPendaftaran_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(TAB.PENDAFTARAN);
  if (!sh) {
    sh = ss.insertSheet(TAB.PENDAFTARAN);
  }
  const kini = sh.getLastColumn()
    ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); })
    : [];
  HEADER_PENDAFTARAN.forEach(function (h, i) {
    if (kini[i] !== h) sh.getRange(1, i + 1).setValue(h).setFontWeight('bold');
  });
  return sh;
}

/* Baca tab Pendaftaran jadi array objek (nama kolom dari baris 1). */
function bacaPendaftaran_() {
  const sh = wajibPendaftaran_();
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const header = values[0].map(function (h) { return String(h).trim(); });
  return values.slice(1)
    .filter(function (row) { return row.join('') !== ''; })
    .map(function (row) {
      const o = {};
      header.forEach(function (h, i) { o[h] = row[i]; });
      return o;
    });
}

/* Baca tab Pengaturan (Kunci | Nilai) jadi objek sederhana. */
function bacaPengaturan_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(TAB.PENGATURAN);
  if (!sh) return {};
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return {};
  const o = {};
  values.slice(1).forEach(function (row) {
    const k = String(row[0] || '').trim();
    if (k) o[k] = String(row[1] === undefined || row[1] === null ? '' : row[1]).trim();
  });
  return o;
}

/* ════════════════════════════ SETUP SEKALI JALAN ════════════════════════════ */
/**
 * Menyiapkan / melengkapi tab yang dibutuhkan — aman dijalankan berkali-kali,
 * nggak nyentuh data yang sudah ada:
 *   • Pendaftaran → header 12 kolom (kolom lama ikut kebaca apa adanya).
 *   • Pengaturan  → kunci yang belum ada ditambahkan di bawah.
 *   • Form        → contoh field tambahan (hanya kalau tabnya masih kosong).
 */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const laporan = [];

  // Pendaftaran
  const shD = wajibPendaftaran_();
  laporan.push('✅ Pendaftaran: header siap (' + HEADER_PENDAFTARAN.join(', ') + ').');

  // Pengaturan
  let shP = ss.getSheetByName(TAB.PENGATURAN);
  if (!shP) {
    shP = ss.insertSheet(TAB.PENGATURAN);
    shP.getRange(1, 1, 1, 3).setValues([['Kunci', 'Nilai', 'Keterangan']]).setFontWeight('bold');
  }
  const ada = {};
  if (shP.getLastRow() >= 2) {
    shP.getRange(2, 1, shP.getLastRow() - 1, 1).getValues().forEach(function (r) {
      ada[String(r[0]).trim().toUpperCase()] = true;
    });
  }
  const seedP = [
    ['URL_WEB_TRYOUT', '', 'Link web tryout terpisah (hasil deploy Vercel / GitHub Pages). Kosong = tombol Masuk Tryout membuka tryout.html di folder yang sama.'],
    ['QRIS_URL', '', 'Link gambar QRIS dari Drive (anyone with the link) kalau mau ganti QRIS. Kosong = QRIS bawaan di index.html.'],
    ['FOLDER_BUKTI', '', 'ID folder Google Drive untuk bukti transfer. Kosong = folder "Bukti Transfer EduClev" dibuat otomatis.'],
    ['WA_KONFIRMASI', '6287830448269', 'Nomor WA yang disebut di pesan sukses form pendaftaran.']
  ];
  const baruP = seedP.filter(function (r) { return !ada[r[0].toUpperCase()]; });
  if (baruP.length) {
    shP.getRange(shP.getLastRow() + 1, 1, baruP.length, baruP[0].length).setValues(baruP);
    laporan.push('🆕 Pengaturan: ' + baruP.length + ' kunci ditambahkan.');
  } else {
    laporan.push('✅ Pengaturan: kunci sudah lengkap.');
  }

  // Form
  let shF = ss.getSheetByName(TAB.FORM);
  if (!shF) {
    shF = ss.insertSheet(TAB.FORM);
    shF.getRange(1, 1, 1, 8).setValues([['Urutan', 'Untuk', 'Label', 'Tipe', 'Pilihan', 'Wajib', 'Jika_Berbayar', 'Aktif']]).setFontWeight('bold');
    shF.getRange(2, 1, 6, 8).setValues([
      [1, 'Semua',      'Sudah follow Instagram @educationclever?',              'Ya-Tidak', '',                                        'YA',    'TIDAK', 'YA'],
      [2, 'Semua',      'Tahu EduClev dari mana?',                               'Pilihan',  'Instagram;TikTok;Teman/Kuliah;YouTube;Lainnya', 'TIDAK', 'TIDAK', 'YA'],
      [3, 'Kelas',      'Bukti transfer kelas',                                  'File',     '',                                        'YA',    'YA',    'YA'],
      [4, 'Kelas',      'Nama mata kuliah / materi yang mau diambil',            'Teks',     '',                                        'TIDAK', 'TIDAK', 'YA'],
      [5, 'Konsultasi', 'Topik / masalah yang mau dibahas',                      'Teks',     '',                                        'YA',    'TIDAK', 'YA'],
      [6, 'Konsultasi', 'Bukti transfer (kalau biaya udah disepakati)',          'File',     '',                                        'TIDAK', 'YA',    'YA']
    ]);
    laporan.push('🆕 Form: contoh field tambahan ditulis — edit langsung di spreadsheet.');
  } else {
    laporan.push('✅ Form: tab sudah ada, isinya dibiarkan apa adanya.');
  }

  Logger.log(laporan.join('\n') + '\nSetup v6 selesai. Deploy ▸ New deployment ▸ Web app ▸ Execute as Me ▸ Anyone ▸ salin URL /exec ke KONFIG.apiDaftar di index.html.');
}

/* (Opsional) lihat 10 pendaftaran terakhir tanpa buka spreadsheet. */
function lihatPendaftaranTerakhir() {
  const rows = bacaPendaftaran_().slice(-10);
  Logger.log(rows.map(function (r) {
    return [r.Timestamp, r.Jenis_Daftar, r.Item, r.Nama_Lengkap, r.Email, r.NIM_NISN,
            (r.Link_Bukti_Transfer || '').split('\n').length + ' bukti'].join(' | ');
  }).join('\n') || '(masih kosong)');
}
