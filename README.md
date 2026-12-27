<div align="center">
  <img src="web/src/app/icon.svg" alt="Logo WacaLaku" width="76" height="76" />
  <h1>WacaLaku</h1>
  <p><strong>Ubah CSV &amp; Excel kasir menjadi strategi bundling, analisis jam sepi, dan evaluasi menu secara lokal di browser.</strong></p>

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

Pelaku usaha kuliner (kafe, kedai kopi, bakery, dan UMKM) umumnya sudah memiliki data riwayat transaksi dari aplikasi kasir (POS), tetapi jarang punya waktu atau alat sederhana untuk mengolahnya menjadi keputusan promo. Di sisi lain, banyak pemilik usaha ragu mengunggah data omzet mentah ke server pihak ketiga.

**WacaLaku** menjawab kedua masalah tersebut dengan memproses seluruh pembacaan, pembersihan, dan komputasi file `.csv`, `.xlsx`, maupun `.xls` **langsung di browser pengguna menggunakan Web Worker**. File mentah tidak pernah meninggalkan perangkat; hanya ringkasan laporan yang opsional disimpan ke *cloud* apabila pengguna memilih login.

## Fitur Utama

### 1. Impor & Pemetaan Kolom 2 Tahap (Local-First)
* Mendukung unggah file `.csv`, `.xlsx`, dan `.xls` dari berbagai format ekspor kasir.
* Deteksi nama kolom otomatis dengan modal konfirmasi 2 tahap (**Identitas Struk** lalu **Menu & Harga**) serta pratinjau baris data.
* Pembersihan data otomatis di *background* (menangani baris kosong, format angka/tanggal, dan pelaporan jumlah baris dilewati).

### 2. Tab Ringkasan (Executive Overview)
* **Kartu Hero KPI:** Menampilkan Total Omzet, Total Struk, Rata-rata Nilai Struk, dan Rata-rata Item per Struk beserta indikator delta perubahan periode.
* **Pola Jam Ramai & Sepi:** Grafik batang distribusi transaksi per jam dengan sorotan otomatis pada rentang jam paling sepi (*quiet window*).
* **Top Bundling:** Akses cepat ke rekomendasi paket terkuat lengkap dengan simulator diskon dan tombol salin pesan promo.

### 3. Tab Bundling (Penguat & Penyelamat)
* **Mode Penguat (Market Basket Analysis):** Mengidentifikasi pasangan menu yang secara alami sering dibeli bersamaan menggunakan metrik *Support*, *Confidence*, dan *Lift*.
* **Mode Penyelamat:** Memasangkan menu unggulan (*anchor*) dengan menu berperforma lambat untuk membantu perputaran stok.
* **Simulator Diskon & Copywriter Promo:** Slider diskon interaktif (`5%–25%`), pratinjau harga coret vs harga paket, dan tombol satu klik untuk menyalin teks promosi siap kirim ke WhatsApp atau Instagram.

### 4. Tab Pola Waktu & Menu Matrix
* **Sorotan Jam Puncak & Jam Sepi:** Ringkasan cepat jam tersibuk dan target jam promosi.
* **Heatmap Hari & Jam:** Matriks intensitas transaksi 7 hari × jam operasional yang interaktif untuk melihat detail struk dan omzet per slot waktu.
* **Menu Matrix (4 Kuadran):** Mengelompokkan setiap menu ke kuadran **Bintang**, **Stabil**, **Potensial**, dan **Lambat** berdasarkan batas median volume terjual dan harga satuan.

### 5. Tab Bandingkan (Evaluasi 2 Periode)
* Membandingkan dua periode transaksi (misalnya bulan lalu vs bulan ini) untuk melihat selisih omzet, pertumbuhan struk, pergeseran jam sepi, dan grafik batang berpasangan antar jam.
* Fitur tukar urutan periode dan penggantian file pembanding secara instan.

### 6. Mode Demo, Simpan Cloud, & Export PDF
* **Mode Demo 2 Bulan:** Pengunjung dapat langsung mencoba seluruh dashboard interaktif dengan data simulasi tanpa perlu unggah file atau login.
* **Export PDF:** Mengunduh ringkasan analisis dalam format laporan PDF siap cetak atau dibagikan ke tim.
* **Autentikasi Google & Riwayat Cloud (Opsional):** Pengguna yang login dapat menyimpan dan membuka kembali ringkasan laporan di Neon PostgreSQL.

## Arsitektur & Privasi Data

```text
[ File CSV / Excel Kasir ]
            │
            ▼ (100% di Perangkat Pengguna)
┌───────────────────────────────────────────────────────┐
│  Browser + Web Worker (src/workers/analytics.worker)  │
│  1. Parsing & Validasi Kolom                          │
│  2. Pembersihan Data & Agregasi KPI                   │
│  3. Market Basket Analysis (Lift & Confidence)        │
│  4. Heatmap Jam Operasional & Menu Matrix             │
└───────────────────────────┬───────────────────────────┘
                            │
          ┌─────────────────┴─────────────────┐
          ▼                                   ▼
 [ Dashboard Interaktif ]         [ Opsional: Login Google ]
  • Local Storage / Demo           • Simpan ringkasan JSON
  • Export Laporan PDF               ke Neon PostgreSQL
                                     (tanpa file mentah)
```

## Tech Stack

| Lapisan | Teknologi | Peran |
| :--- | :--- | :--- |
| **Framework** | Next.js 15 (App Router), React, TypeScript | Rendering, routing, dan API routes |
| **Styling & UI** | Tailwind CSS, Framer Motion, Lucide Icons, Sonner | Sistem desain Bento 8pt grid, animasi halus, dan notifikasi |
| **Visualisasi** | Recharts | Grafik distribusi jam dan perbandingan dua periode |
| **Komputasi Lokal** | Web Workers (`analytics.worker.ts`) | Parsing CSV/Excel dan kalkulasi analitik tanpa membekukan UI |
| **Database & ORM** | Neon PostgreSQL, Drizzle ORM | Penyimpanan ringkasan laporan pengguna secara terstruktur |
| **Autentikasi** | NextAuth.js (Google OAuth) | Login satu klik tanpa penyimpanan kata sandi |
| **Pengujian** | Vitest | Unit test mesin analitik, pembersihan data, dan kalkulasi MBA |

## Format Data Transaksi yang Didukung

WacaLaku menyediakan contoh file siap pakai di `web/public/data/template_wacalaku.csv` (juga dapat diunduh langsung dari tombol **Template** di halaman awal).

| Kolom | Status | Contoh Isi | Keterangan |
| :--- | :--- | :--- | :--- |
| `No Struk` | **Wajib** | `WL-0001` | Penanda unik transaksi untuk mengelompokkan item per struk |
| `Tanggal` | **Wajib** | `2026-10-01` | Tanggal transaksi |
| `Jam` | **Wajib** | `09:15` | Waktu transaksi untuk pemetaan jam ramai/sepi dan heatmap |
| `Nama Menu` | **Wajib** | `Es Kopi Susu` | Nama produk atau menu yang terjual |
| `Qty` | **Wajib** | `2` | Jumlah unit terjual pada baris tersebut |
| `Harga Satuan` | **Wajib** | `25000` | Harga per unit (dalam Rupiah) |
| `Kategori` | Opsional | `Kopi` | Pengelompokan menu pada Menu Matrix |
| `Subtotal` | Opsional | `50000` | Jika kosong, dihitung otomatis dari `Qty × Harga Satuan` |

## Struktur Proyek

```text
WacaLaku/
├── package.json                  # Skrip pintasan dari root (dev, build, test, check)
├── README.md                     # Dokumentasi proyek
└── web/
    ├── next.config.ts            # Konfigurasi Next.js 15
    ├── drizzle.config.ts         # Konfigurasi migrasi Drizzle ORM
    ├── public/
    │   └── data/
    │       └── template_wacalaku.csv
    └── src/
        ├── app/                  # App Router (Landing, Dashboard, API, icon.svg, opengraph-image.tsx)
        ├── components/           # Komponen UI (BrandLogo, Modal Mapping, 4 Tab Dashboard, Nav)
        ├── core/                 # Mesin analitik murni (cleaning, KPI, MBA, time pattern, compare)
        ├── db/                   # Skema tabel & klien Neon PostgreSQL
        ├── lib/                  # State lokal, formatter angka/Rupiah, worker client, utilitas PDF
        └── workers/              # Web Worker untuk parsing & analitik di background
```

## Menjalankan Secara Lokal

### 1. Clone Repositori & Instal Dependensi
```bash
git clone <url-repositori-kamu>
cd WacaLaku
cd web && npm install && cd ..
```

### 2. Konfigurasi Environment Variables (Opsional)
Tanpa konfigurasi `.env.local`, seluruh fitur lokal (**unggah CSV/Excel**, **Mode Demo**, **4 tab analitik**, dan **Export PDF**) tetap berjalan penuh.

Untuk mengaktifkan **Login Google** dan **Simpan Laporan ke Cloud**, buat file `web/.env.local`:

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
