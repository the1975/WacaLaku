# AGENTS.md — Panduan Kerja WacaLaku

File ini adalah acuan wajib bagi AI coding agent saat membaca, merancang, atau mengubah kode di repositori **WacaLaku** (aplikasi web analitik transaksi kafe & rekomendasi bundling berbasis browser).

---

## 1. Baca Dokumen Acuan Terlebih Dahulu

Sebelum membuat fitur, komponen UI, skema database, atau logika algoritma, rujuk dokumen berikut agar tidak menyimpang dari kesepakatan:

- `docs/prd.md` — Cakupan fitur MVP, alur pengguna, dan batasan produk.
- `docs/architecture.md` — Struktur monorepo, kontrak tipe data, alur Web Worker, API, dan skema Neon PostgreSQL.
- `docs/design.md` — Sistem desain, token warna, navigasi responsif, micro-animation, dan pola pop-up.

---

## 2. Struktur Repositori

- `docs/` — Spesifikasi produk, arsitektur, dan desain UI/UX.
- `research/` — Dataset sintetis kafe 2 bulan, validasi Python (`pandas`, `mlxtend`), dan *test fixture* JSON referensi.
- `web/` — Aplikasi Next.js (App Router, TypeScript, Tailwind CSS) sekaligus *Root Directory* untuk deployment Vercel.
  - `src/core/` — Mesin ingestion, analytics, promo, dan kontrak tipe standar.
  - `src/workers/` — Web Worker untuk eksekusi parsing lanjutan, cleaning, dan analisis.
  - `src/db/` — Koneksi Neon PostgreSQL dan skema Drizzle ORM.
  - `src/lib/` — Helper Auth.js, validasi Zod, format Rupiah, dan generator PDF.
  - `src/app/api/` — Route Handlers (`/api/auth/[...nextauth]`, `/api/reports`, `/api/reports/[id]`).
  - `tests/` — Unit test Vitest untuk memverifikasi kesesuaian hasil TypeScript dengan *fixture* Python.

---

## 3. Aturan Arsitektur & Privasi (Wajib)

1. **Privacy-First (Client-Side Compute):** Pembacaan CSV/XLSX, *Smart Column Mapping*, normalisasi harga/tanggal, *Fill-Down*, dan eksekusi *Market Basket Analysis* berjalan lokal di browser menggunakan **Web Worker**. **Jangan** pernah mengirim atau menyimpan file CSV/Excel mentah ke server atau database.
2. **Thin Backend & JSON-Only Storage:** Neon PostgreSQL (`analysis_reports.summary_json`) hanya menyimpan ringkasan JSON (`AnalysisSummary`).
   - Wajib autentikasi Auth.js (Google Provider) di semua endpoint `/api/reports*`.
   - Wajib filter kepemilikan `session.user.id` saat `GET`, maupun `DELETE`.
   - Wajib validasi payload dengan **Zod** dan tolak ukuran melebihi batas (`150 KB`) di `POST /api/reports`.
3. **Domain-Agnostic Analytics Core:** Seluruh kode di `web/src/core/` harus murni TypeScript tanpa import React, komponen UI, atau logika POS spesifik. Inputnya memakai `NormalizedTransactionRow[]` dan outputnya `AnalysisSummary`.
4. **Paritas Statistik Python <-> TypeScript:** Perubahan rumus KPI, kuadran *Menu Matrix*, atau metrik Apriori (*Support, Confidence, Lift*) wajib selaras dengan *fixture* JSON dari `research/` dan lulus unit test **Vitest**.
5. **Strategi Apriori MVP:** Fokus pada pasangan **2 item** dengan *adaptive threshold* (`minSupport = 0.02`, `minConfidence = 0.25`, `minLift > 1.0`; longgarkan `minSupport` ke `0.01` bila kosong sebelum *fallback* ke *Bundling Penyelamat*). Beri peringatan halus jika file melebihi ~100.000 baris.
6. **Env Variables:** Gunakan `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, dan `AUTH_GOOGLE_SECRET` — jangan pernah *hardcode* secret atau commit `.env.local`.

---

## 4. Aturan Ketat UI/UX (`docs/design.md`)

### Gaya & Anti-Rame
- Arah visual: gabungan **Clean Minimalist SaaS + Modern Bento Grid + Soft Elevated Glassmorphism**.
- **Dilarang** memakai nuansa krem/beige, gaya *editorial kafe*, maupun font *serif*. Gunakan `Plus Jakarta Sans` atau `Inter`.
- **Anti-Rame:** Jangan menambahkan sublabel di bawah logo `WacaLaku`, *breadcrumb*, subjudul dekoratif di kartu grafik, kotak teks *callout* di dalam area bar chart, teks *"vs bulan lalu"* di dalam kartu KPI, atau *preview* panjang promo di dalam kartu bundling utama tab `Ringkasan`.
- **Detail Lewat Pop-Up Non-Intrusif:**
  - **Toast (`sonner`):** Sukses salin promo, ringkasan *cleaning* CSV, status simpan/unduh, dan error ringan.
  - **Popover/Tooltip Kaca:** Penjelasan `Lift`/`Confidence`, nominal penuh Rupiah, periode pembanding delta, dan pratinjau teks promo sebelum disalin.
  - **Compact Modal / Bottom Sheet:** *Smart Column Mapping*, input label simpan laporan, dan konfirmasi hapus arsip.

### Warna, Angka, & Aksen
- Kanvas latar: `#F3F4F9` (*silver-lavender* sejuk); kartu kaca terang: `rgba(255, 255, 255, 0.86)` + `backdrop-blur-md` + border `1px` `#E2E8F0`.
- Warna gelap utama (*graphite*): `#1F242D` (hover `#2B313C`) untuk kartu unggulan **Rekomendasi Bundling**, tombol `Export PDF`, dan bar `Ramai`.
- Aksen utama (*indigo*): `#4F46E5` (hover `#4338CA`), `#6366F1` (bar `Sepi 14-17` & indikator aktif *dock*), `#818CF8` (harga promo pada kartu gelap), `#EEF2FF` (*tint* lembut).
- Status delta KPI menyala (khusus *pill* persentase):
  - Positif (`+`): teks `#00C853` (`#00A846` jika butuh kontras lebih ketat), latar `rgba(0, 200, 83, 0.12)`, border `rgba(0, 200, 83, 0.35)`.
  - Negatif (`-`): teks `#FF1744` (`#E11D48` jika butuh kontras lebih ketat), latar `rgba(255, 23, 68, 0.10)`, border `rgba(255, 23, 68, 0.30)`.
- Seluruh angka Rupiah, persentase, metrik *bundling*, sumbu grafik, dan tabel **wajib** memakai `tabular-nums`.

### Navigasi Responsif (Tanpa Sidebar Kiri)
- **Dilarang** membuat *sidebar* kiri maupun *bottom bar* putih selebar layar penuh.
- **Desktop (`>= 1024px`):** Dual-Row Header Tabs (baris 1: logo, periode, `Upload CSV`, `Simpan Laporan`, `Export PDF`, avatar; baris 2: tab `Ringkasan`, `Bundling`, `Pola Waktu`, `Bandingkan` dengan garis bawah `2px` `#4F46E5`).
- **Tablet (`768px - 1023px`):** Single-Row Header + tombol hamburger yang membuka **menu dropdown kaca mengambang**.
- **Mobile (`< 768px`):** Header atas minimal (logo, periode, avatar) + **Floating Dark-Graphite Glass Dock** (`rounded-full`, `bottom-4`, `rgba(31,36,45,0.88)`, `backdrop-blur-xl`) berisi 5 ikon (`Ringkasan`, `Bundling`, `Pola Waktu`, `Bandingkan`, `+` Upload CSV). Urutan konten vertikal: KPI `2x2` -> kartu gelap **Rekomendasi Bundling** -> grafik jam (beri `pb-24` di bawah konten).

### Micro-Animation
- Utamakan transisi CSS ringan `150ms-200ms` (`cubic-bezier(0.22, 1, 0.36, 1)`).
- Gunakan `framer-motion` secara terbatas (indikator aktif `layoutId` spring `stiffness: 420, damping: 34`, plus *stagger fade-up*, *count-up* KPI ~450ms, dan `scaleY` grafik **hanya** saat load/upload data baru—jangan diputar ulang tiap pindah sub-tab).
- Bungkus root aplikasi dengan `<MotionConfig reducedMotion="user">`.
- Tombol `Salin Promo` berubah singkat menjadi status `Tersalin` selama ~2 detik disertai *toast*.

---

## 5. Konvensi Kode & Bahasa

- **Bahasa UI & Pesan Pengguna:** Bahasa Indonesia yang ringkas, lugas, dan mudah dipahami pemilik kafe.
- **Modular & Bertipe Ketat:** Hindari `any`; gunakan kontrak tipe dari `src/core/types/`. Pertahankan komponen tetap fokus dan mudah dirawat.
- **Jangan Menambah Dependensi Tanpa Alasan:** Tetap ikuti stack di `docs/architecture.md` dan `docs/design.md` (`framer-motion`, `sonner`, `recharts`, `zod`, `drizzle-orm`, `papaparse`, `xlsx`, dll.).

---

## 6. Aturan Alur Kerja & Git

- Pisahkan instruksi/perubahan kode dari blok perintah Git.
- Gunakan format **Conventional Commits** dengan keterangan **bahasa Indonesia** (contoh: `feat: tambah engine apriori untuk bundling`, `fix: perbaiki parsing tanggal format lokal`, `docs: tambah AGENTS.md`, `test: tambah unit test paritas fixture python`).
- **Jangan** menjalankan atau menyertakan `git push` otomatis; pengguna yang melakukan *push* sendiri.
- Saat menyelesaikan perubahan di `web/` atau `research/`, verifikasi dengan perintah test/lint/build yang relevan sebelum menyatakan tugas selesai.
