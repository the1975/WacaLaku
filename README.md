<div align="center">
  <img src="web/src/app/icon.svg" alt="Logo WacaLaku" width="76" height="76" />
  <h1>WacaLaku</h1>
  <p><strong>Ubah CSV &amp; Excel kasir F&amp;B menjadi strategi bundling, proyeksi permintaan 14 hari, panduan stok harian, dan laporan PDF konsultan secara lokal di browser.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-15-1F242D?style=flat-square&logo=next.js" alt="Next.js 15" />
    <img src="https://img.shields.io/badge/TypeScript-5-4F46E5?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/PostgreSQL-Neon-00C853?style=flat-square&logo=postgresql&logoColor=white" alt="Neon PostgreSQL" />
    <img src="https://img.shields.io/badge/Test-Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
  </p>
</div>

---

## Ringkasan & Latar Belakang

Pelaku usaha kuliner (kafe, kedai kopi, bakery, dan UMKM) umumnya sudah memiliki riwayat transaksi dari aplikasi kasir (POS), tetapi jarang punya waktu atau alat sederhana untuk mengubahnya menjadi keputusan promo, stok harian, dan evaluasi menu. Di sisi lain, banyak pemilik usaha ragu mengunggah data omzet mentah ke server pihak ketiga.

**WacaLaku** menjawab kedua masalah tersebut dengan memproses pembacaan, pembersihan, analisis statistik, hingga penyusunan rekomendasi bisnis dari file `.csv`, `.xlsx`, maupun `.xls` **langsung di browser pengguna menggunakan Web Worker**. File mentah tidak pernah meninggalkan perangkat; hanya ringkasan laporan tervalidasi yang opsional disimpan ke *cloud* apabila pengguna memilih login.

## Fitur Utama

### 1. Impor & Pemetaan Kolom 2 Tahap (Local-First)
* Mendukung unggah file `.csv`, `.xlsx`, dan `.xls` dari berbagai format ekspor kasir.
* Deteksi nama kolom otomatis dengan modal konfirmasi 2 tahap (**Identitas Struk** lalu **Menu & Harga**) serta pratinjau baris data.
* Pembersihan data otomatis di *background* (menangani baris *fill-down* struk, format angka/tanggal, baris kosong, dan pelaporan jumlah baris dilewati).

### 2. Tab Ringkasan (Executive Overview)
* **Kartu Hero KPI:** Total Omzet, Total Struk, Rata-rata Nilai Struk (ABV), dan Rata-rata Item per Struk beserta indikator perubahan periode.
* **Pola Jam Ramai & Sepi:** Grafik batang distribusi transaksi per jam dengan sorotan otomatis pada rentang jam paling sepi (*quiet window*).
* **Top Bundling:** Akses cepat ke pasangan menu terkuat lengkap dengan simulator diskon dan tombol salin teks promo.

### 3. Tab Strategi (Konsultan Bisnis Deterministik)
* **Bundling, Guardrail *Break-Even* & Copywriter Multi-Format:** Mode **Penguat** (*Market Basket Analysis*) dan **Penyelamat** (*Menu Engineering*) lengkap dengan estimasi margin kotor, kalkulasi *Break-Even Volume Lift* agar diskon tidak menggerus laba, pilihan strategi (*Sepanjang Hari*, *Jam Santai*, *Tebus Hemat 14H*, *Tanpa Diskon*), serta teks siap pakai untuk **Kasir**, **Poster**, dan **Story WA/IG**.
* **Stabilisasi & Pertumbuhan Non-Diskon:** 5 indikator kesehatan bisnis otomatis (fluktuasi harian, rasio struk 1-item, konsentrasi Top-3 menu, perbandingan hari kerja vs akhir pekan, dan pola jam) beserta rekomendasi berbasis teori bisnis (*Goal-Gradient*, *Demand Smoothing/RevPASH*, *Retention Loop*, *Menu Psychology*, *Theory of Constraints*), lengkap dengan manfaat, kondisi cocok, menu target dari data, dan risiko.
* **Panduan Stok Harian (ABC-XYZ) & Evaluasi Hapus Menu:** Membedakan target persiapan porsi **Sen–Jum** vs **Sab–Min** dalam bahasa sehari-hari (*Utama/Penopang/Kecil* & *Stabil/Musiman/Jarang*), mendeteksi menu kandidat pengurangan/hapus yang tidak berkembang, serta memberi peringatan **Penarik Rombongan (*Halo Effect*)** agar tidak salah mencoret menu.

### 4. Tab Pola & Prediksi
* **Kalender Aktivitas Interaktif:** Tampilan ritme transaksi tahunan (gaya *heatmap* kalender), bulanan, hingga detail per jam.
* **Grafik Prediksi Permintaan 7–14 Hari:** Proyeksi jumlah struk dan omzet kafe secara keseluruhan maupun **filter per menu** berbasis pola musiman mingguan (Sen–Min) dan rentang variasi atas–bawah, disertai peringatan kejujuran data bila sampel di bawah 14 hari aktif.
* **Menu Matrix (4 Kuadran):** Pemetaan setiap menu ke kuadran **Bintang**, **Stabil**, **Potensial**, dan **Lambat** berdasarkan median volume terjual dan harga satuan.

### 5. Tab Bandingkan (Evaluasi 2 Periode)
* Membandingkan dua periode transaksi (misalnya bulan lalu vs bulan ini) untuk mengevaluasi pertumbuhan omzet, trafik struk, pergeseran jam sepi, dan grafik batang berpasangan antar jam.
* Fitur tukar urutan periode dan penggantian file pembanding secara instan.

### 6. Mode Demo, Simpan Cloud, & Custom Export PDF Konsultan
* **Mode Demo 2 Bulan:** Pengunjung dapat langsung mencoba seluruh fitur interaktif (termasuk Kalender Aktivitas, Prediksi 14 Hari, dan Tab Strategi) tanpa perlu unggah file atau login.
* **Custom Export PDF (Siap Monetisasi Free/Pro):** Modal kustomisasi modul laporan sebelum unduh PDF A4 vektor bergaya konsultan (header maskot, grafik pola jam & proyeksi 14 hari, tabel batas diskon aman, kartu strategi, panduan stok bahasa awam, rencana aksi 14 hari, dan catatan batasan data POS).
* **Autentikasi Google & Riwayat Cloud (Opsional):** Pengguna yang login dapat menyimpan, membuka kembali, dan membandingkan arsip ringkasan laporan di Neon PostgreSQL.

## Arsitektur & Privasi Data

```text
[ File CSV / Excel Kasir ]
            │
            ▼ (100% di Perangkat Pengguna)
┌────────────────────────────────────────────────────────┐
│  Browser + Web Worker (src/workers/analytics.worker)   │
│  1. Parsing, Fill-Down & Validasi Kolom                │
│  2. Pembersihan Data, Agregasi KPI & Diagnostik Harian │
│  3. Market Basket Analysis (Lift, Confidence, Support) │
│  4. Kalender Aktivitas, Heatmap & Menu Matrix          │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│  Mesin Konsultan Deterministik (core/strategy/advisor) │
│  • Break-Even Volume Lift & Strategi Non-Diskon        │
│  • Prediksi Permintaan 7–14 Hari (Kafe & Per Menu)     │
│  • Panduan Stok ABC-XYZ & Evaluasi Hapus Menu          │
└───────────────────────────┬────────────────────────────┘
                            │
          ┌─────────────────┴─────────────────┐
          ▼                                   ▼
 [ Dashboard & Custom PDF ]       [ Opsional: Login Google ]
  • Session Storage / Mode Demo    • Simpan ringkasan JSON
  • Export PDF A4 Vektor (jsPDF)     ke Neon PostgreSQL
                                     (tanpa file mentah)
```

## Tech Stack

| Lapisan | Teknologi | Peran |
| :--- | :--- | :--- |
| **Framework** | Next.js 15 (App Router), React, TypeScript | Rendering, routing, dan API routes |
| **Styling & UI** | Tailwind CSS, Framer Motion, Lucide Icons, Sonner | Sistem desain Bento, animasi halus, dan notifikasi |
| **Visualisasi** | Recharts | Grafik pola jam, proyeksi 7–14 hari, dan perbandingan periode |
| **Komputasi Lokal** | Web Workers (`analytics.worker.ts`), PapaParse, SheetJS | Parsing CSV/Excel dan kalkulasi analitik tanpa membekukan UI |
| **Pelaporan PDF** | jsPDF | Ekspor laporan konsultan A4 modular dengan grafik vektor |
| **Database & ORM** | Neon PostgreSQL, Drizzle ORM, Zod | Penyimpanan arsip ringkasan laporan tervalidasi |
| **Autentikasi** | NextAuth.js (Google OAuth) | Login satu klik tanpa penyimpanan kata sandi |
| **Pengujian** | Vitest | Unit test paritas mesin analitik, validasi payload, dan modul strategi |

## Format Data Transaksi yang Didukung

WacaLaku menyediakan contoh file siap pakai di `web/public/data/template_wacalaku.csv` (juga dapat diunduh langsung dari tombol **Template** di halaman awal).

| Kolom | Status | Contoh Isi | Keterangan |
| :--- | :--- | :--- | :--- |
| `No Struk` | **Wajib** | `WL-0001` | Penanda unik transaksi untuk mengelompokkan item per struk |
| `Tanggal` | **Wajib** | `2026-10-01` | Tanggal transaksi (digunakan juga untuk kalender & prediksi 7–14 hari) |
| `Jam` | **Wajib** | `09:15` | Waktu transaksi untuk pemetaan jam ramai/sepi dan heatmap |
| `Nama Menu` | **Wajib** | `Es Kopi Susu` | Nama produk atau menu yang terjual |
| `Qty` | **Wajib** | `2` | Jumlah unit terjual pada baris tersebut |
| `Harga Satuan` | **Wajib** | `25000` | Harga per unit (dalam Rupiah) |
| `Kategori` | Opsional | `Kopi` | Pengelompokan menu pada Menu Matrix & rekomendasi lintas kategori |
| `Subtotal` | Opsional | `50000` | Jika kosong, dihitung otomatis dari `Qty × Harga Satuan` |

## Struktur Proyek

```text
WacaLaku/
├── LICENSE                       # Hak cipta & ketentuan penggunaan
├── package.json                  # Skrip pintasan dari root (dev, build, test, check)
├── README.md                     # Dokumentasi proyek
└── web/
    ├── next.config.ts            # Konfigurasi Next.js 15
    ├── drizzle.config.ts         # Konfigurasi migrasi Drizzle ORM
    ├── public/
    │   └── data/
    │       └── template_wacalaku.csv
    ├── src/
    │   ├── app/                  # App Router (Landing, Dashboard, API, icon.svg, opengraph-image.tsx)
    │   ├── components/           # Komponen UI (Nav, Modal Mapping, Custom PDF Modal, 4 Tab Dashboard)
    │   ├── core/
    │   │   ├── analytics/        # Engine KPI, MBA, time pattern, menu matrix, comparison
    │   │   ├── ingestion/        # Deteksi kolom otomatis & normalizer CSV/Excel
    │   │   ├── strategy/         # advisor.ts (Break-Even, Forecasting, ABC-XYZ, Rekomendasi)
    │   │   └── types/            # Definisi tipe data analitik
    │   ├── data/                 # Ringkasan Data Demo (September & Oktober 2026)
    │   ├── db/                   # Skema tabel & klien Neon PostgreSQL
    │   ├── lib/                  # State lokal, formatter, validasi Zod, worker client, pdf-export
    │   └── workers/              # Web Worker untuk parsing & analitik di background
    └── tests/                    # Unit test Vitest (parity, advisor, report-validation)
```

## Menjalankan Secara Lokal

### 1. Clone Repositori & Instal Dependensi
```bash
git clone https://github.com/the1975/WacaLaku.git
cd WacaLaku
cd web && npm install && cd ..
```

### 2. Konfigurasi Environment Variables (Opsional)
Tanpa konfigurasi `.env.local`, seluruh fitur lokal (**unggah CSV/Excel**, **Mode Demo**, **4 tab analitik & strategi**, dan **Custom Export PDF**) tetap berjalan penuh.

Untuk mengaktifkan **Login Google** dan **Simpan Laporan ke Cloud**, salin `web/.env.example` menjadi `web/.env.local` lalu isi nilainya:

```env
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"
AUTH_SECRET="hasil-dari-openssl-rand-base64-32"
AUTH_GOOGLE_ID="client-id-dari-google-cloud-console"
AUTH_GOOGLE_SECRET="client-secret-dari-google-cloud-console"
```

Dorong skema database ke Neon PostgreSQL:
```bash
cd web && npx drizzle-kit push && cd ..
```

### 3. Jalankan Server Pengembangan
```bash
npm run dev
```
Buka `http://localhost:3000` di browser.

### 4. Skrip yang Tersedia (dari Root)

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server lokal Next.js (`web/`) |
| `npm run check` | Menjalankan `typecheck` TypeScript + seluruh unit test Vitest |
| `npm run test` | Menjalankan unit test Vitest |
| `npm run build` | Membangun aplikasi untuk produksi |

## Panduan Deploy ke Vercel

1. Push repositori ke GitHub dan impor proyek di [Vercel](https://vercel.com).
2. Pada pengaturan proyek Vercel, atur **Root Directory** menjadi `web`.
3. Tambahkan keempat *Environment Variables* (`DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`).
4. Pada **Google Cloud Console** (OAuth 2.0 Client), tambahkan *Authorized Redirect URI*:
   ```text
   https://<domain-kamu>.vercel.app/api/auth/callback/google
   ```
5. Klik **Deploy** dan pastikan database Neon sudah tersinkronisasi lewat `npx drizzle-kit push`.

## Rencana Pengembangan (v2)

* **Adaptasi Format POS Lokal:** Penanganan otomatis pola ekspor khusus kasir populer di Indonesia (baris *void/refund*, baris total, dan variasi format tanggal lokal).
* **Input HPP Opsional per Menu:** Perhitungan margin kotor riil per menu untuk menggantikan asumsi margin global.
* **Mode Online Shop / Marketplace:** Modul terpisah untuk menganalisis ekspor penjualan marketplace (memperhitungkan potongan biaya admin platform, voucher, ongkir, dan retur/batal COD).

## Lisensi

Hak cipta © 2026 Leonardo Yanuarianto. Seluruh hak cipta dilindungi — lihat file [`LICENSE`](./LICENSE) untuk ketentuan lengkap.
