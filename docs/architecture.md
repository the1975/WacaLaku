# System Architecture — WacaLaku

**Versi Dokumen:** 1.0 (MVP)
**Acuan Produk:** `docs/prd.md`
**Tujuan:** Menetapkan struktur sistem, alur data, skema penyimpanan, dan pilihan teknologi agar WacaLaku berjalan cepat di browser (*privacy-first*), hemat biaya (*free-tier friendly*), akurat secara statistik, dan modular untuk pengembangan POS atau retail di masa depan.

---

## 1. Prinsip Arsitektur Utama

1. **Client-Side Compute (Privacy-First):** Seluruh proses pembacaan file CSV/Excel, pembersihan data, *Fill-Down*, dan eksekusi algoritma *Market Basket Analysis* (Apriori) berjalan lokal di browser menggunakan **Web Worker**. File mentah pengguna tidak pernah dikirim atau disimpan ke server.
2. **Thin Backend & JSON-Only Storage:** Server (Next.js Route Handlers + PostgreSQL) hanya bertugas menangani autentikasi Google OAuth dan menyimpan **ringkasan hasil analisis (JSON)** untuk fitur arsip serta perbandingan antarbulan.
3. **Domain-Agnostic Analytics Core:** Modul mesin analisis (`src/core/analytics/`) dibuat murni dalam TypeScript tanpa ketergantungan pada UI maupun format POS tertentu. Inputnya adalah skema transaksi standar (`NormalizedTransactionRow[]`), sehingga siap dihubungkan ke API POS buatan sendiri atau data *online shop* di masa depan.
4. **Statistical Parity (Python <-> TypeScript):** Logika algoritma Apriori dan *Menu Matrix* dikalibrasi terlebih dahulu di Python (`pandas` & `mlxtend`), lalu hasil hitungnya dijadikan *test fixture* untuk memverifikasi implementasi TypeScript lewat *unit testing*.

---

## 2. Struktur Monorepo Ringan

```text
WacaLaku/
├── docs/                       # Dokumentasi spesifikasi & panduan kerja
│   ├── prd.md                  # Product Requirements Document
│   ├── architecture.md         # Dokumen arsitektur teknis (file ini)
│   └── design.md               # Sistem desain UI/UX & layout dashboard
├── research/                   # Eksperimen data & validasi algoritma (Python/Colab)
│   ├── mba_validation.ipynb    # Notebook kalibrasi Apriori (mlxtend) & Menu Matrix
│   ├── sample_cafe_2months.csv # Dataset sintetis realistis kafe Indonesia (2 bulan)
│   └── fixtures/               # Output JSON referensi dari Python untuk unit test TS
└── web/                        # Aplikasi Next.js (Root Directory untuk Vercel)
    ├── src/
    │   ├── app/                # Next.js App Router (Halaman & API Route Handlers)
    │   │   ├── api/
    │   │   │   ├── auth/[...nextauth]/route.ts
    │   │   │   └── reports/
    │   │   │       ├── route.ts            # GET list laporan, POST simpan ringkasan
    │   │   │       └── [id]/route.ts       # GET detail, DELETE laporan
    │   │   ├── dashboard/page.tsx
    │   │   ├── compare/page.tsx
    │   │   └── page.tsx                    # Landing page + Upload / 1-Klik Demo
    │   ├── core/               # Mesin inti (murni TypeScript, bebas UI)
    │   │   ├── ingestion/      # Smart Column Mapping, normalisasi angka/tanggal, Fill-Down
    │   │   ├── analytics/      # KPI, pola waktu, Menu Matrix, Apriori MBA, Bundling Penyelamat
    │   │   ├── promo/          # Simulator diskon & generator template teks promo (non-AI)
    │   │   └── types/          # Kontrak data standar (TransactionRow, AnalysisSummary)
    │   ├── workers/            # Web Worker untuk menjalankan pipeline analisis di background
    │   ├── db/                 # Konfigurasi koneksi Neon & skema tabel Drizzle ORM
    │   ├── lib/                # Helper Auth.js, validasi Zod, format Rupiah, PDF builder
    │   ├── components/         # Komponen UI (Upload Modal, Charts, Bundling Cards, dll.)
    │   └── data/               # Dataset demo bawaan (2 bulan) untuk Mode Tamu
    └── tests/                  # Unit test Vitest (verifikasi hasil TS vs Python fixtures)
```

---

## 3. Pilihan Tech Stack & Rasionalnya

| Lapisan | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Framework Web** | Next.js (App Router, TypeScript) | Satu repositori untuk UI dan API ringan; dukungan optimal untuk deployment gratis di Vercel. |
| **Styling & UI** | Tailwind CSS + Lucide Icons | Iterasi tampilan presisi, responsif, dan konsisten dengan panduan `design.md`. |
| **File Parsing** | `papaparse` (CSV) + `xlsx` (SheetJS) | Mendukung deteksi otomatis pemisah (`,` / `;`) untuk CSV dan pembacaan sheet `.xlsx` langsung di browser. |
| **Background Compute** | Web Worker API | Mencegah UI *freeze* saat memproses ribuan hingga puluhan ribu baris transaksi dan kombinasi Apriori. |
| **Visualisasi Data** | Recharts | Komponen grafik React yang bersih untuk tren jam sibuk, *heatmap* waktu, dan perbandingan antarbulan. |
| **Export PDF** | `@react-pdf/renderer` (atau `jsPDF` + `jspdf-autotable`) | Menghasilkan PDF vektor teks tajam langsung di sisi klien tanpa beban server. |
| **Autentikasi** | Auth.js (NextAuth v5) — Google Provider | Login 1-klik tanpa repot manajemen password dan verifikasi email. |
| **Database & ORM** | Neon (Serverless PostgreSQL) + Drizzle ORM | Mendukung kolom `JSONB` untuk ringkasan laporan, *type-safe*, dan umumnya bangun otomatis (*scale-to-zero*) pada paket gratis tanpa *manual unpause*. |
| **Validasi Input** | Zod | Memvalidasi struktur payload JSON sebelum disimpan ke database agar aman dan berukuran terkontrol. |
| **Riset & Testing** | Python (`pandas`, `mlxtend`) + Vitest | Menjamin akurasi matematis *Support, Confidence, Lift* antara prototipe riset dan kode produksi web. |

---

## 4. Alur Data (*Data Pipeline*)

```text
[File CSV / XLSX] atau [1-Klik Data Demo]
        │
        ▼
(1) File Parser (PapaParse / SheetJS - Main Thread / Worker)
    - Baca header + 5 baris pratinjau
    - Deteksi otomatis delimiter (',' atau ';')
        │
        ▼
(2) Smart Column Mapping Modal (UI)
    - Auto-match sinonim ID/EN ke 5 kolom wajib:
      receiptId, timestamp, itemName, quantity, price (+ mode harga satuan/subtotal)
    - Koreksi manual via dropdown bila diperlukan
        │
        ▼
(3) Data Cleaning & Normalization (Web Worker)
    - Fill-Down untuk receiptId kosong pada baris item lanjutan
    - Bersihkan format Rupiah ("Rp 25.000", titik/koma ribuan)
    - Parse tanggal lokal (DD/MM/YYYY, YYYY-MM-DD, ISO, serial Excel)
    - Filter baris tidak valid & catat statistik cleaning (valid vs skipped)
        │
        ▼
(4) Analytics Engine (Web Worker)
    - Hitung KPI Inti (Omzet, Total Struk, AOV, Basket Size)
    - Agregasi Pola Waktu (per jam 00-23 & matriks hari x jam)
    - Klasifikasi Menu Matrix (median qty & median revenue -> 4 kuadran)
    - Jalankan Apriori MBA -> Bundling Penguat (Support, Confidence, Lift)
    - Jalankan Rule-Based -> Bundling Penyelamat (Menu Bintang + Menu Lambat)
    - Fallback threshold otomatis jika jumlah struk kecil
        │
        ▼
(5) AnalysisSummary Object (JSON Ringkas di State Aplikasi)
    ├──▶ Render Dashboard, Simulator Diskon & Template Promo (Mode Tamu & Akun)
    ├──▶ Generate & Download PDF Laporan (Client-Side)
    └──▶ [Opsional - Mode Akun] POST /api/reports -> Simpan JSONB ke Neon Postgres
```

---

## 5. Kontrak Data Standar (*Core Types*)

### A. Baris Transaksi Ternormalisasi (Input Mesin Analisis)
Format ini bersifat universal (tidak terikat POS kafe) agar kelak mudah disambungkan ke POS sendiri atau *online shop*.

```ts
export interface NormalizedTransactionRow {
  receiptId: string;       // ID struk / nomor pesanan
  timestamp: Date;         // Waktu transaksi valid
  itemName: string;        // Nama menu/produk (trimmed & normalized case)
  quantity: number;        // Jumlah unit (> 0)
  unitPrice: number;       // Harga satuan (IDR)
  lineTotal: number;       // Total baris = unitPrice * quantity
}
```

### B. Ringkasan Hasil Analisis (Payload yang Disimpan ke DB)
Ukuran JSON ini dijaga tetap ringan (umumnya di bawah 30–50 KB per laporan) dengan membatasi daftar menu/aturan teratas yang disimpan.

```ts
export interface AnalysisSummary {
  schemaVersion: "1.0";
  periodMeta: {
    startDate: string;     // ISO date
    endDate: string;       // ISO date
    validRows: number;
    skippedRows: number;
  };
  kpis: {
    totalRevenue: number;
    totalReceipts: number;
    totalItemsSold: number;
    aov: number;           // Average Order Value
    basketSize: number;    // Rata-rata item per struk
  };
  hourlyPattern: Array<{
    hour: number;          // 0 - 23
    receiptCount: number;
    revenue: number;
  }>;
  heatmap: Array<{
    dayOfWeek: number;     // 0 (Min) - 6 (Sab)
    hour: number;          // 0 - 23
    receiptCount: number;
  }>;
  menuMatrix: Array<{
    itemName: string;
    totalQty: number;
    totalRevenue: number;
    avgUnitPrice: number;
    quadrant: "star" | "steady" | "potential" | "slow";
  }>;
  bundlingRecommendations: {
    strengthening: Array<{ // Dari Market Basket Analysis (Apriori)
      antecedent: string;
      consequent: string;
      support: number;
      confidence: number;
      lift: number;
      combinedNormalPrice: number;
      coOccurrenceCount: number;
    }>;
    rescue: Array<{        // Dari Rule-Based Menu Matrix (Star + Slow)
      anchorItem: string;
      slowItem: string;
      combinedNormalPrice: number;
      suggestedWindow: string; // Misal: "14:00 - 17:00"
    }>;
  };
}
```

---

## 6. Skema Database (PostgreSQL / Drizzle ORM)

Database **tidak menyimpan CSV mentah**. Hanya menyimpan identitas akun Google (untuk Auth.js) dan tabel ringkasan laporan.

### Tabel `users` (Dikelola Auth.js Adapter)
* `id` (`uuid` / `text`, PK)
* `name` (`text`)
* `email` (`text`, unique, not null)
* `image` (`text`)
* `created_at` (`timestamp`, default now)

*(Beserta tabel pendukung standar Auth.js seperti `accounts` bila menggunakan database session/adapter.)*

### Tabel `analysis_reports`
* `id` (`uuid`, PK, default random)
* `user_id` (`text`, FK -> `users.id` ON DELETE CASCADE, indexed)
* `label` (`varchar(100)`, not null) — contoh: *"Oktober 2026 - Outlet Utama"*
* `period_start` (`date`, not null)
* `period_end` (`date`, not null)
* `summary_json` (`jsonb`, not null) — menyimpan objek `AnalysisSummary`
* `created_at` (`timestamp`, default now)

---

## 7. Kontrak API & Keamanan

Semua endpoint di bawah `/api/reports` **wajib terautentikasi** melalui sesi Auth.js.

| Method & Endpoint | Fungsi | Aturan Keamanan |
| :--- | :--- | :--- |
| `GET /api/reports` | Mengambil daftar metadata laporan milik pengguna (id, label, tanggal, KPI ringkas). | Filter ketat berdasarkan `session.user.id`. |
| `POST /api/reports` | Menyimpan ringkasan JSON baru. | Validasi ketat via **Zod**; tolak payload melebihi batas ukuran (misal 150 KB) untuk mencegah penyalahgunaan penyimpanan. |
| `GET /api/reports/[id]` | Mengambil detail `summary_json` lengkap (untuk melihat ulang atau halaman Komparasi). | Verifikasi `report.user_id === session.user.id` (return `404`/`403` jika bukan pemilik). |
| `DELETE /api/reports/[id]` | Menghapus arsip laporan tertentu. | Verifikasi kepemilikan `user_id`. |

---

## 8. Strategi Algoritma & Perlindungan Performa

* **Apriori MBA (2-Itemset Fokus MVP):** Untuk kafe independen, rekomendasi bundling paling praktis dieksekusi di kasir adalah paket berisi **2 menu** (misal 1 minuman + 1 makanan/snack). Fokus pada pasangan 2 item membuat kompleksitas komputasi jauh lebih ringan dan cepat di browser dibanding kombinasi 3–4 item yang meledak secara eksponensial.
* **Ambang Batas Adaptif (*Adaptive Threshold*):**
  * Default awal: `minSupport = 0.02` (muncul di minimal 2% total struk), `minConfidence = 0.25`, `minLift > 1.0`.
  * Jika tidak ditemukan pasangan yang lolos (misalnya data terlalu tersebar atau variasi menu terlalu banyak), mesin otomatis melonggarkan `minSupport` ke `0.01` sebelum akhirnya mengandalkan *Bundling Penyelamat* (*Star + Slow*) agar rekomendasi selalu informatif.
* **Batasan Ukuran File di Browser:** Peringatan halus jika file melebihi ~100.000 baris agar memori browser perangkat pengguna (terutama ponsel/laptop RAM kecil) tetap stabil.

---

## 9. Deployment & Environment Variables

* **Hosting Web:** Vercel (terhubung langsung ke GitHub `the1975/WacaLaku`, dengan konfigurasi **Root Directory: `web`**).
* **Database:** Neon Serverless PostgreSQL (koneksi via pooled `DATABASE_URL`).
* **OAuth:** Google Cloud Console (OAuth 2.0 Client ID dengan *Authorized Redirect URI* untuk `localhost:3000` dan domain produksi Vercel).

**Daftar Environment Variables (`web/.env.local` & Vercel):**
* `DATABASE_URL` — Connection string PostgreSQL Neon
* `AUTH_SECRET` — Secret acak untuk enkripsi sesi Auth.js
* `AUTH_GOOGLE_ID` — Google OAuth Client ID
* `AUTH_GOOGLE_SECRET` — Google OAuth Client Secret

---

## 10. Kesiapan Ekspansi Fase 2

Struktur ini sengaja disiapkan agar fitur Fase 2 dapat ditambahkan tanpa membongkar kode inti v1:
* **AI Copywriter Promo:** Cukup menambahkan endpoint baru `POST /api/ai/promo` (khusus user login) yang menerima 1 objek pasangan bundling kecil dari `AnalysisSummary` + menambahkan kolom pencatat kuota harian pada tabel `users`.
* **Integrasi POS Mandiri / Online Shop:** Cukup menambahkan *adapter* input baru di `src/core/ingestion/` yang mengonversi data API POS atau ekspor *marketplace* menjadi `NormalizedTransactionRow[]`—seluruh mesin di `src/core/analytics/` langsung berjalan tanpa perubahan.
