# Buku Agenda & Tinjauan Surat KKN (Kelompok 26 — Universitas Siliwangi)

Aplikasi web kolaboratif untuk memudahkan **2 Sekretaris KKN** mencatat **Surat Masuk**, **Surat Keluar**, melakukan **Tinjauan Draft & Lampiran (PDF/Foto/Word)**, serta meng-export **Buku Agenda Resmi KKN (PDF A4 Landscape & Spreadsheet `.xlsx`)** sesuai format LPJ Universitas Siliwangi.

## Fitur Utama Sekretaris KKN
- **Buku Agenda Surat Masuk & Surat Keluar** dengan pencarian cepat, filter status, dan tampilan responsif HP maupun laptop.
- **Alur Tinjauan & Pratinjau Lampiran**:
  - Status surat (`Draft`, `Perlu Tinjauan`, `Perlu Revisi`, `Disetujui / Selesai`).
  - Pratinjau langsung file **PDF** & **Foto Scan Surat** (dilengkapi zoom) di dalam panel tinjauan.
  - Riwayat catatan revisi & tombol keputusan cepat antar Sekretaris 1 dan Sekretaris 2.
- **Generator Nomor Surat Keluar Otomatis**:
  - Otomatis menyarankan nomor urut berikutnya dengan format kustom (bawaan `{NO}/KKN26-UNSIL/{BULAN_ROMAWI}/{TAHUN}`) dan deteksi nomor ganda agar 2 sekretaris tidak bentrok.
- **Mode Banyak Tujuan (Surat Undangan / Edaran)** & **Duplikat 1-Klik**:
  - Catat undangan ke 5–20 penerima sekaligus dalam satu form (bisa pilih nomor berurutan otomatis atau 1 nomor surat sama).
- **Export PDF & Excel (`.xlsx`) Resmi A4 Landscape**:
  - Kop otomatis terisi (`Kelompok 26`, `Desa Lengkongjaya`, `Kecamatan Cigalontang`, `Universitas Siliwangi`, `Tahun 2026`).
  - Tepat 7 kolom resmi sesuai format Buku Agenda terlampir (terpisah dari kolom tinjauan internal), dilengkapi blok tanda tangan `Petugas Pencatat`.

---

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Secara bawaan (tanpa `.env.local`), aplikasi langsung berjalan di **Mode Lokal Browser** sehingga bisa langsung dicoba, dicatat, dan di-export ke PDF/Excel.

---

## Menghubungkan ke Supabase (Sinkron Real-Time 2 Sekretaris)

Agar kamu dan rekan sekretarismu dapat mengakses data dan file lampiran bersama dari HP & laptop masing-masing:

1. Buat proyek gratis di [Supabase](https://supabase.com).
2. Buka **SQL Editor** → **New Query**, salin seluruh isi file `supabase/schema.sql`, lalu klik **Run**.
3. Di menu **Authentication → Users**, buat akun email & password untuk sekretaris (bisa 2 akun masing-masing atau 1 akun bersama posko).
4. Salin `.env.example` menjadi `.env.local` dan isi kunci dari **Project Settings → API**:
   ```env
   VITE_SUPABASE_URL=https://xxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGci...
   ```
5. Jalankan ulang `npm run dev`, atau deploy gratis ke **Vercel** agar kedua sekretaris cukup membuka satu link dari HP maupun laptop.

---

## Deploy Gratis ke Vercel

Proyek ini sudah dilengkapi konfigurasi [vercel.json](./vercel.json).

### Opsi A: Lewat Dashboard Vercel (Disarankan)
1. Push folder proyek ini ke repository **GitHub** (bisa private repo).
2. Buka [vercel.com](https://vercel.com), login dengan GitHub, lalu klik **Add New → Project** dan pilih repo proyek ini.
3. Framework Preset otomatis terdeteksi sebagai **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Buka bagian **Environment Variables**, lalu tambahkan (jika memakai Supabase Cloud):
   - `VITE_SUPABASE_URL` = URL proyek Supabase Anda
   - `VITE_SUPABASE_ANON_KEY` = `anon public` key Supabase Anda
5. Klik **Deploy**. Setelah link aktif (misalnya `https://agenda-kkn26.vercel.app`), tambahkan URL tersebut ke **Supabase → Authentication → URL Configuration → Site URL**.

### Opsi B: Lewat CLI
```bash
npx vercel
```
Untuk deploy ke produksi setelah Environment Variables diatur:
```bash
npx vercel --prod
```
