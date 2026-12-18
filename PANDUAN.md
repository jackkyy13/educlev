# PANDUAN WEBSITE EDUCLEV v6 — dua sistem terpisah, anti delay

## Apa yang berubah dari versi sebelumnya

1. **Berita acara, struktur pengurus, dan kartu kelas nggak lagi nunggu Apps Script.**
   Konten website sekarang diambil langsung dari Google Sheets lewat fitur
   *Publish to web* (CSV). Itu dilayani Google tanpa "mesin" Apps Script yang
   harus nyala dulu — makanya dulu bisa 5-10 detik baru muncul, sekarang
   tampilnya nyaris instan (data sebelumnya juga di-cache di HP/laptop
   pengunjung, jadi kunjungan kedua muncul duluan sebelum data segar datang).
2. **Kode Google Apps Script jadi DUA, masing-masing nempel di spreadsheet sendiri:**
   - `Code_Website.gs` di spreadsheet **Data Website EduClev** → cuma nyimpen
     hasil formulir pendaftaran (kelas, konsultasi, akun tryout) + bukti transfer.
   - `Code_Tryout.gs` di spreadsheet **Tryout EduClev** → login, soal, nilai,
     admin. Sudah tidak membaca spreadsheet website sama sekali, jadi saling
     tidak membebani.
3. **Pendaftaran tanpa Google Form, semua masuk spreadsheet.** Form di website
   (modal + bagian Daftar & Konsultasi + Daftar Akun Tryout) menulis ke tab
   `Pendaftaran` di spreadsheet website. Field formulirnya bisa kamu tambah
   sendiri dari tab `Form` (misal "harus follow IG dulu"), tanpa sentuh HTML.
4. **Kartu kelas & tryout punya jadwal buka-tutup** (tanggal + jam, zona WIB)
   yang ditampilkan di kartu, lengkap dengan status otomatis: Belum Dibuka /
   Dibuka / Ditutup. Edit tanggalnya cukup di tab `Kelas`.
5. **Section Kelas sekarang memuat kartu Try Out juga** (Tipe_Item = Try Out),
   plus kartu item Konsultasi untuk dropdown form (Tipe_Item = Konsultasi).
6. **Bukti transfer langsung upload di form.** Foto dikompres otomatis di
   HP/laptop pendaftar (~ratusan KB), disimpan ke folder Google Drive
   `Bukti Transfer EduClev`, dan linknya nyempul di tab Pendaftaran.
   QRIS kamu sudah tertempel langsung di `index.html` (nol dependensi),
   bisa diganti lewat kunci `QRIS_URL`.
7. **Web tryout siap di-hosting terpisah** (Vercel / GitHub Pages sendiri).
   Tombol Masuk Tryout di website utama mengikuti link yang kamu isi di
   `URL_WEB_TRYOUT`.

Perubahan pesan ke peserta: pendaftar akun tryout **tidak langsung bisa
login** lagi. Alurnya: isi form di website utama → kamu salin manual ke
spreadsheet tryout → peserta bisa login. Ini memang yang kamu minta biar
database tryout tetap kamu pegang penuh.

## Isi paket

| File | Dipasang di mana | Fungsi |
| --- | --- | --- |
| `index.html` | hosting website utama | Website utama (berita, kelas & try out, form pendaftaran, struktur, FAQ, kontak). Semua gambar sudah menempel di file ini — logo, foto founder, QRIS. |
| `tryout.html` | hosting web tryout (boleh terpisah) | Web tryout: login, paket, ujian, hasil, pembahasan, admin. Gambar juga sudah menempel. |
| `Code_Website.gs` | Apps Script milik spreadsheet **Data Website EduClev** | Menerima pendaftaran form + simpan bukti transfer ke Drive. |
| `Code_Tryout.gs` | Apps Script milik spreadsheet **Tryout EduClev** | Backend tryout (login, soal, nilai, koreksi, admin) yang mandiri. |
| `Data_Website_EduClev.xlsx` | Google Drive → jadi Google Sheets | Sumber konten website + tab Pendaftaran/Pengaturan/Form. |
| `Tryout_EduClev_v6.xlsx` | Google Drive → jadi Google Sheets | Database tryout (Pengguna, Bank_Soal, Hasil_TO, Pendaftaran, Jadwal, Rangkuman, Pengaturan). |

---

## BAGIAN 1 — Pasang spreadsheet website

**Kalau mulai dari nol:** import `Data_Website_EduClev.xlsx` ke Drive
(New ▸ File upload), lalu buka dengan Google Sheets dan
File ▸ Save as Google Sheets.

**Kalau sudah ada spreadsheet website yang jalan:** pertahankan isinya, cukup
lengkapi:
1. Tab `Kelas` — tambahkan 3 kolom di kanan (header di baris 1):
   `Tipe_Item`, `Tanggal_Buka`, `Tanggal_Tutup`. Isi `Kelas` / `Try Out` /
   `Konsultasi` di Tipe_Item; tanggal format `2026-12-20 08:00` (WIB).
2. Tab `Pendaftaran` — ganti header baris 1 menjadi:
   `Timestamp | Jenis_Daftar | Item | Nama_Lengkap | Email | NIM_NISN | No_WA |
   Asal_Institusi | Jawaban_Tambahan | Link_Bukti_Transfer | Status | Catatan`.
3. Tab `Pengaturan` dan tab `Form` — biarkan `setup()` (Bagian 3) yang
   membuatnya otomatis.

Struktur tab di spreadsheet website:

| Tab | Isi |
| --- | --- |
| `Berita_Kegiatan` | Urutan, Foto_URL (link Drive *anyone with the link*), Judul, Tanggal, Ringkasan (pisah paragraf dengan baris kosong). |
| `Kelas` | Satu baris satu kartu. `Tipe_Item`: **Kelas**/**Try Out** tampil sebagai kartu di section Kelas, **Konsultasi** jadi pilihan di form. `Jenis` Gratis/Berbayar — berbayar otomatis dapat QRIS + upload bukti di form. `Tanggal_Buka`/`Tanggal_Tutup` mengatur status kartu otomatis; kosong = ikut kolom `Status` (Dibuka/Segera/Selalu Dibuka). |
| `Struktur` | Satu baris satu orang; jabatan yang ada kata *Founder* jadi kartu besar. |
| `Pendaftaran` | **Hasil formulir website.** Jangan ubah header-nya. Kolom `Status` diisi `BARU` oleh sistem — kamu tinggal menggantinya jadi `SELESAI` setelah ditindaklanjuti, dan kolom `Catatan` untuk catatanmu sendiri. |
| `Pengaturan` | `URL_WEB_TRYOUT` (link web tryout hasil deploy), `QRIS_URL` (opsional, ganti QRIS), `FOLDER_BUKTI` (opsional, ID folder Drive), `WA_KONFIRMASI`. |
| `Form` | Field tambahan formulir. Kolom: Urutan, **Untuk** (Semua/Kelas/Konsultasi/Tryout), Label, **Tipe** (Teks/Email/Nomor/Ya-Tidak/Pilihan/File), Pilihan (pisah `;`), Wajib (YA/TIDAK), **Jika_Berbayar** (YA = cuma muncul kalau itemnya berbayar), Aktif (YA/TIDAK). |

## BAGIAN 2 — Publish konten (kunci anti delay)

Konten dibaca pengunjung lewat CSV publik. Yang di-publish **hanya tab
konten** — JANGAN tab `Pendaftaran` (di situ data pribadi pendaftar).

1. Buka spreadsheet website → **File ▸ Share ▸ Publish to web**.
2. Di dropdown pertama pilih tab **Berita_Kegiatan**, dropdown kedua ganti
   dari *Web page* jadi **Comma-separated values (.csv)** → **Publish** →
   OK. Copy URL yang muncul (bentuknya
   `https://docs.google.com/spreadsheets/d/e/2PACX-.../pub?gid=...&single=true&output=csv`).
3. Ulangi untuk tab **Kelas**, **Struktur**, **Pengaturan**, dan **Form**
   (satu-satu, jangan pilih *Entire document*).
4. Buka `index.html`, cari `KONFIG` (ada keterangan besar di atasnya),
   tempel keempat-lima URL ke slotnya:
   ```js
   csv: {
     berita:    'https://docs.google.com/.../pub?gid=...&single=true&output=csv',
     kelas:     '...',
     struktur:  '...',
     pengaturan:'...',
     form:      '...'
   },
   ```
5. Upload ulang `index.html` ke hosting.

Catatan jujur soal kecepatan update: kalau kamu baru menulis baris di
spreadsheet, CSV publik Google biasanya baru memperbarui dalam ±5-15 menit.
Konten marketing seperti berita/kelas memang cocok pola ini. Yang harus
real-time (pendaftaran masuk, login, nilai tryout) tetap lewat Apps Script.

## BAGIAN 3 — Deploy Code_Website.gs (formulir pendaftaran)

1. Di spreadsheet website: **Extensions ▸ Apps Script**. Hapus semua kode,
   tempel seluruh isi `Code_Website.gs`. Simpan.
2. Jalankan fungsi **`setup`** satu kali (pilih `setup` di dropdown lalu
   Run ▸ izinkan akses). Ia membuat/melengkapi tab `Pendaftaran`,
   `Pengaturan`, dan `Form` tanpa menyentuh data lama.
3. **Deploy ▸ New deployment ▸ Web app**: *Execute as* **Me**,
   *Who has access* **Anyone** → Deploy → copy URL berakhiran `/exec`.
4. Buka `index.html`, isi `KONFIG.apiDaftar = 'URL_...'`, upload ulang.
   Sampai langkah ini diisi, form pendaftaran tetap tidak error — pengunjung
   diarahkan ke WhatsApp secara otomatis.

Cek cepat: buka `URL/exec?action=ping` di browser → muncul
`EduClev Website API (v6) aktif`.

## BAGIAN 4 — Deploy Code_Tryout.gs (web tryout mandiri)

1. Di spreadsheet **Tryout EduClev**: **Extensions ▸ Apps Script**, timpa
   semua kode dengan isi `Code_Tryout.gs`, simpan.
2. Jalankan **`setup`** sekali. Untuk spreadsheet lama, ia menyisipkan kolom
   `Nama_Lengkap` di tab `Pendaftaran` (kolom lama geser, data aman) dan
   menambah kunci `DOMAIN_EMAIL` bila belum ada.
3. **Deploy ▸ Manage deployments ▸ Edit ▸ Version: New version** (URL `/exec`
   tetap) — atau **New deployment** kalau project Apps Script-nya baru.
4. Buka `tryout.html`, isi `CONFIG.API_URL` dengan URL `/exec` yang baru.
   Nilai yang sekarang terpasang masih URL backend gabungan yang lama dan
   masih berfungsi, jadi web tryout tidak akan down selama peralihan.
5. Kalau web tryout di-hosting terpisah dari website utama, isi juga
   `CONFIG.URL_WEBSITE` dengan alamat website utama supaya tombol
   "Kembali ke website utama" benar.

Perubahan penting di tab `Pendaftaran` spreadsheet tryout (format baru):

```
Email_IPB | NIM | Nama_Lengkap | Paket_TO | Keterangan
```

Satu baris = satu peserta yang boleh login DAN (kalau paketnya
`WAJIB_DAFTAR_<PAKET>=YA`) berhak mengerjakan `Paket_TO` itu. Nama harus
diisi supaya nilai peserta tampil bernama rapi di admin.

## BAGIAN 5 — Hosting gratis (GitHub Pages / Vercel)

Kedua file HTML sudah mandiri (gambar menempel), jadi cukup file HTML-nya
saja yang diupload — tidak perlu logo/founder/QRIS terpisah.

**Website utama di GitHub Pages:**
1. Buat repo baru, misal `educlev-web` (Public).
2. Upload `index.html` (yang KONFIG-nya sudah kamu isi di Bagian 2 & 3).
3. Repo ▸ Settings ▸ Pages ▸ Source: *Deploy from a branch* ▸ Branch `main`
   / `(root)` ▸ Save.
4. Alamatnya jadi `https://username.github.io/educlev-web/`.

**Web tryout terpisah:**
1. Buat repo lagi, misal `educlev-tryout`, upload `tryout.html`
   (CONFIG sudah diisi Bagian 4).
2. Aktifkan Pages cara yang sama → `https://username.github.io/educlev-tryout/tryout.html`
   (atau ubah nama jadi `index.html` biar pendek).
3. Kembali ke spreadsheet website, tab `Pengaturan`, isi
   `URL_WEB_TRYOUT` dengan alamat tadi → tombol Masuk Tryout di website
   utama otomatis menunjuk ke sana. (Bisa juga diisi langsung di
   `KONFIG.urlTryout` di index.html.)

**Vercel (alternatif, tampilan lebih cepat di beberapa ISP):**
login vercel.com pakai GitHub ▸ Add New ▸ Project ▸ pilih repo-nya ▸
Framework Preset: **Other** (statik, tanpa build) ▸ Deploy. Alamat jadi
`nama-project.vercel.app`. Untuk web tryout, langkah yang sama dengan repo
tryout. Boleh juga drag & drop folder berisi HTML-nya ke Vercel tanpa GitHub.

Uji terakhir setelah online: isi form pendaftaran sendiri → cek tab
`Pendaftaran` (baris baru muncul) → cek folder `Bukti Transfer EduClev`
di Drive kalau kamu upload bukti.

---

## ALUR HARIAN

### Pendaftar akun tryout (mindahin manual ke database tryout)
1. Buka tab `Pendaftaran` di spreadsheet **website**, urutkan Timestamp
   terbaru di atas, kolom `Jenis_Daftar` = `Tryout`, `Status` masih `BARU`.
2. Salin Email, NIM/NISN, dan Nama pendaftar ke spreadsheet **tryout**:
   - **Cara 1 (disarankan):** tambah baris di tab `Pendaftaran` tryout —
     Email, NIM, Nama, `Paket_TO` yang boleh diambil (harus persis dengan
     kolom Paket_TO di `Bank_Soal`), Keterangan bebas.
   - **Cara 2:** tambah baris di tab `Pengguna` tryout — Email, NIM, Nama,
     Role `siswa`, Status_Akses `Aktif`. Cocok untuk akses umum tanpa paket
     tertentu.
3. Kembali ke spreadsheet website, ganti `Status` baris itu jadi `SELESAI`
   (biar tidak disalin dobel).
4. Kabari pendaftar (WA) bahwa akunnya sudah aktif.

### Buka/tutup pendaftaran kelas & tryout
- Tab `Kelas` spreadsheet website: isi/kosongkan `Tanggal_Buka` dan
  `Tanggal_Tutup` → kartu di website berubah status sendiri (Belum Dibuka /
  Dibuka / Ditutup) dan menampilkan tanggal-jamnya.
- Tab `Jadwal` spreadsheet tryout: mengatur waktu pengerjaan paket di
  dashboard peserta (format `2026-12-20 08:00`, WIB).

### Menambah field formulir (contoh: wajib follow IG)
Tab `Form`, tambah baris, contoh:
`5 | Semua | Sudah follow Instagram @educationclever? | Ya-Tidak |  | YA | TIDAK | YA`
Simpan — beberapa menit kemudian formulir di website sudah punya field itu,
dan jawabannya masuk ke kolom `Jawaban_Tambahan` di tab `Pendaftaran`.
Tipe `File` membuat field upload gambar; `Jika_Berbayar=YA` membuatnya hanya
muncul untuk item berbayar. Item berbayar tanpa field File pun tetap
otomatis dapat satu upload "Bukti transfer".

### Kalau mau ganti QRIS
Upload gambar QRIS baru ke Drive, set *anyone with the link*, copy link-nya
ke `QRIS_URL` di tab `Pengaturan`. Kosong = QRIS bawaan di `index.html`.

---

## Tabel action API (buat diketahui saja)

- Backend website: `GET ?action=ping`, `POST action=daftar` (form pendaftaran).
- Backend tryout: `ping`, `login`, `paket`, `soal`, `submit`, `hasilSaya`,
  `detailSaya`, `rangkuman`, `adminData`, `detailHasil`, `koreksi` — semua
  sama seperti v5 yang sudah terbukti ratusan peserta.

## Kalau ada yang terasa aneh

| Gejala | Sebab & solusi |
| --- | --- |
| Konten website lama muncul padahal spreadsheet sudah diedit | Cache publik Google ±5-15 menit; cache browser pengunjung di-refresh di belakang tiap kunjungan. Tempel `?v=2` di URL untuk cek versi terbaru. |
| Kartu kelas/berita tidak muncul sama sekali | URL CSV di `KONFIG.csv` salah / tab belum di-publish / publish-nya "Entire document" lalu dimatikan. Publish ulang tab yang betul. |
| Form pendaftaran mengarah ke WhatsApp terus | `KONFIG.apiDaftar` masih kosong atau deployment web app-nya belum *Anyone*. |
| Bukti transfer tidak ada linknya di tab Pendaftaran | File terlalu besar setelah kompres (di atas ~2 MB) atau formatnya bukan gambar — sistem melewati file itu tapi pendaftaran tetap tercatat. |
| Pendaftar tidak bisa login di web tryout | Belum disalin ke tab `Pendaftaran`/`Pengguna` spreadsheet tryout, atau `Paket_TO` tidak persis sama dengan di `Bank_Soal`, atau `Status_Akses` bukan `Aktif`. |
| Kunci `ID_SPREADSHEET_WEBSITE` di tryout tidak dipakai lagi | Benar, v6 memang sudah tidak membacanya. Biarkan saja / hapus tidak masalah. |
