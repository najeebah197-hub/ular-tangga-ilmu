# Panduan Pemasangan: Ular Tangga Ilmu

## Bahagian 1: Database (Google Apps Script)

1. Buka https://script.google.com dan tekan **New project**.
2. Padam semua kod yang ada, kemudian tampal seluruh isi `Kode.gs` (fail berasingan, tiada dalam repository ini). Tekan **Save**.
3. Pada senarai fungsi di atas, pilih **setupAppEnvironment** dan tekan **Run**. Benarkan akses apabila diminta.
4. Buka **Execution log**. Salin **kata laluan panel guru** yang dipaparkan.
   Fail "Database Ular Tangga Ilmu" kini ada dalam Google Drive anda, berserta satu topik contoh.
5. Tekan **Deploy > New deployment**, pilih jenis **Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Tekan **Deploy** dan salin URL yang berakhir dengan `/exec`.

## Bahagian 2: Sambungkan laman

Buka `js/config.js` dan gantikan `GANTI_DENGAN_URL_EXEC` dengan URL tadi. Kekalkan tanda petikan.

## Bahagian 3: GitHub Pages

Dalam repository: **Settings > Pages > Deploy from a branch**, pilih **main** dan **/ (root)**, kemudian **Save**. Laman siap dalam 1 hingga 2 minit.

## Selepas dipasang

- Log masuk ke `guru.html` dan tukar kata laluan pada tab **Kata laluan**.
- Topik baharu: **Soalan > + Tambah topik**. Taip soalan, atau muat naik Excel, CSV, Word atau PDF.
- Semak jawapan: **Jawapan pelajar > Semak jawapan**, mengikut pelajar atau mengikut permainan.
- Isi nama pelajar sebelum bermain supaya jawapan direkod atas nama mereka.
- Terlupa kata laluan: jalankan fungsi `resetKataLaluan` dalam Apps Script dan lihat log.
- Jika `Kode.gs` diubah: **Deploy > Manage deployments > Edit > New version**. URL kekal sama.
- Jangan kongsi fail Google Sheets atau projek Apps Script dengan pelajar.
