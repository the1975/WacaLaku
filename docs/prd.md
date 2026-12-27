# Product Requirements Document (PRD) — WacaLaku

**Versi Dokumen:** 1.0 (MVP)
**Nama Produk:** WacaLaku
**Tagline:** *Baca Pola Struk Kasir, Racik Strategi Bundling.*
**Filosofi Nama:** Berasal dari bahasa Jawa *Waca* (membaca/menelaah) dan *Laku* (penjualan/barang terjual)—menggambarkan misi produk untuk menerjemahkan tumpukan data transaksi mentah menjadi strategi penjualan yang konkret.

---

## 1. Latar Belakang & Masalah

Banyak kafe dan *coffee shop* independen di Indonesia sudah menggunakan aplikasi kasir digital (POS) seperti Moka, Majoo, Kasir Pintar, atau Olsera, tetapi laporan transaksi mereka umumnya hanya berakhir menjadi file CSV/Excel yang menumpuk. Di sisi lain:

* **Dashboard bawaan POS paket standar bersifat deskriptif:** Umumnya hanya menampilkan total omzet dan daftar menu terlaris, jarang menyediakan analisis hubungan antarmenu (*Market Basket Analysis*) atau simulasi paket promo.
* **Fitur analitik lanjutan mahal & mengikat:** Fitur analisis mendalam biasanya terkunci di paket langganan POS kelas atas dan tidak fleksibel jika data penjualan tersebar di beberapa sumber.
* **Keputusan promo masih mengandalkan tebakan:** Pemilik kafe sering membuat paket bundling tanpa tahu pasangan menu mana yang secara alami sering dibeli bersamaan atau jam sepi mana yang paling butuh dorongan transaksi.

**Solusi:** WacaLaku hadir sebagai alat web analitik instan (*POS-agnostic*) yang mengolah file ekspor transaksi (CSV/Excel) menjadi ringkasan performa, pemetaan jam sibuk, dan rekomendasi paket bundling berbasis data—tanpa memaksa pengguna mengganti aplikasi kasir mereka.

---

## 2. Target Pengguna & Posisi Produk

* **Target Utama (v1):** Pemilik atau pengelola **kafe / *coffee shop* independen (skala 1–3 outlet) di Indonesia** yang sudah memakai sistem kasir digital (POS) dengan fitur ekspor transaksi per struk (CSV/Excel).
* **Konteks Lokal:** Sistem tidak dikunci ke wilayah geografis tertentu, tetapi tampilan, mata uang (IDR/Rupiah), format waktu, dan data demo disesuaikan dengan konteks kafe Indonesia.
* **Visi Modularitas (Arsitektur Universal):** Kemasan antarmuka v1 difokuskan ke F&B/kafe agar tajam dan relevan, namun mesin analisis di balik layar dirancang netral terhadap jenis bisnis. Skema data transaksi dibuat standar agar kelak siap dihubungkan langsung ke sistem POS buatan sendiri maupun dipakai untuk toko retail dan *online shop*.

### Pembeda Utama vs. Dashboard Bawaan POS

| Aspek | Dashboard Bawaan POS Standar | WacaLaku |
| :--- | :--- | :--- |
| **Fokus Utama** | Laporan deskriptif (omzet & item terlaris) | Rekomendasi aksi (**Bundling Engine & Simulator Diskon**) |
| **Ketergantungan Aplikasi** | Terkunci pada satu merek POS | **Bebas merek POS (*POS-agnostic*)** via Smart Column Mapping |
| **Evaluasi Strategi** | Rekap periodik terpisah | Perbandingan dampak strategi antarbulan (*Month-over-Month*) |
| **Hambatan Coba** | Wajib daftar, bayar paket, dan setup kasir | **Zero friction** (Mode Tamu langsung pakai di browser) |

---

## 3. Arsitektur Akses & Kebijakan Privasi Data

WacaLaku menerapkan model **2 Mode (*Try-Before-You-Signup*)**:

1. **Mode Tamu (Tanpa Login):**
   * Pengguna langsung bisa mencoba **1-Klik Data Demo** atau mengunggah file CSV/Excel milik sendiri tanpa membuat akun.
   * Seluruh proses pembacaan, pembersihan data, dan perhitungan algoritma berjalan **lokal di browser (*client-side*)**. Tidak ada data transaksi yang dikirim atau disimpan ke server.
2. **Mode Akun (Login Google OAuth):**
   * Diperuntukkan bagi pengguna yang ingin menyimpan arsip laporan per periode dan membandingkan performa antarbulan (*Month-over-Month*).
   * **Aturan Ketat Penyimpanan (*Privacy-First* & Hemat Kuota):** Sistem **tidak menyimpan file CSV mentah** ke database. Data yang disimpan hanyalah **ringkasan hasil analisis berformat JSON** (KPI utama, agregasi jam ramai, klasifikasi menu, dan daftar rekomendasi bundling) yang berukuran beberapa kilobyte per laporan.
   * **Aksesibilitas Portofolio:** Mode Demo tetap menyediakan pratinjau perbandingan 2 bulan (data contoh) tanpa login agar pengunjung atau rekruter tetap dapat menguji fitur komparasi.

---

## 4. Ruang Lingkup Fitur

### A. Fitur Wajib Versi 1 (MVP)

1. **Input Data, Smart Column Mapping & Demo Instan**
   * Unggah file `.csv` dan `.xlsx` dengan proses pembacaan lokal di browser.
   * **Smart Column Mapping (3 Lapis):**
     * *5 Kolom Wajib:* `ID Struk`, `Tanggal/Waktu`, `Nama Menu`, `Jumlah (Qty)`, dan `Harga / Total` (dilengkapi pilihan apakah kolom harga berupa harga satuan atau subtotal baris). Kolom lain diabaikan otomatis.
     * *Deteksi Otomatis + Koreksi Manual:* Kamus sinonim bahasa Indonesia & Inggris untuk menebak kolom otomatis, diikuti tampilan pratinjau 5 baris pertama dan *dropdown* koreksi cepat.
     * *Pembersih Format & Fill-Down:* Normalisasi otomatis pemisah koma (`,`) vs titik koma (`;`), pembersihan simbol mata uang (`Rp`, titik/koma ribuan), serta logika **Fill-Down** untuk mengisi otomatis `ID Struk` yang dibiarkan kosong pada baris item ke-2 dst. dalam satu pesanan.
   * Tombol **Unduh Template CSV** bagi kafe yang mencatat transaksi manual di spreadsheet.
   * Tombol **1-Klik Data Demo Kafe** (berisi data transaksi realistis kafe Indonesia selama 2 bulan untuk menguji dashboard dan komparasi).

2. **Dashboard Konteks & Pola Waktu**
   * **Kartu KPI Inti:** Total Omzet, Total Struk (Transaksi), Rata-rata Belanja per Struk (*Average Order Value / AOV*), dan Rata-rata Item per Struk (*Basket Size*).
   * **Menu Matrix (Rule-Based):** Klasifikasi otomatis menu berdasarkan volume terjual dan kontribusi pendapatan (*Menu Bintang*, *Penopang Stabil*, *Potensial*, dan *Perlu Dorongan / Lambat*).
   * **Pola Jam Ramai vs. Jam Sepi:** Grafik distribusi transaksi per jam dan/atau *heatmap* hari x jam untuk mengidentifikasi jam puncak operasional dan jam sepi yang potensial diberi promo.

3. **Mesin Rekomendasi Bundling, Simulator Diskon & Template Promo**
   * **Bundling Penguat (Market Basket Analysis):** Menggunakan algoritma asosiasi (*Apriori*) untuk menemukan pasangan menu yang sering dibeli dalam satu struk berdasarkan metrik *Support*, *Confidence*, dan *Lift*.
   * **Bundling Penyelamat (*Rule-Based*):** Memasangkan menu terlaris (*Menu Bintang*) dengan menu lambat (*Slow-Moving*) untuk membantu perputaran stok, terutama diarahkan untuk promo jam sepi.
   * **Simulator Diskon Bundling:** Slider interaktif persentase diskon (misal 5%–25%) untuk menghitung harga normal gabungan, harga paket promo, dan proyeksi kenaikan AOV.
   * **Template Teks Promo Otomatis (Non-AI):** Generator teks siap salin (*copy-paste*) untuk WhatsApp/Instagram berdasarkan pasangan menu, harga promo dari simulator, dan rekomendasi jam sepi.

4. **Akun Google OAuth & Perbandingan Antarbulan**
   * Autentikasi ringkas via **Login with Google**.
   * Fitur **Simpan Ringkasan Analisis (JSON)** dengan label periode (misal: *"Oktober 2026"*, *"November 2026"*).
   * **Halaman Komparasi Antarbulan:** Membandingkan dua periode tersimpan secara berdampingan (perubahan Omzet, AOV, *Basket Size*, pergeseran jam ramai, dan perubahan performa menu yang dipaketkan).

5. **Export Laporan PDF**
   * Ekspor ringkasan eksekutif (KPI, sorotan jam ramai/sepi, dan daftar rekomendasi paket bundling terpilih) ke file PDF rapi yang diproses di browser agar mudah dibagikan ke tim atau dicetak.

### B. Fitur Ditunda (Fase 2 / *Out of Scope* v1)

* **AI Copywriter Promo (LLM API):** Pembuatan variasi ide nama paket dan *copywriting* kampanye via API LLM (dibatasi kuota harian khusus akun login).
* **Payment Gateway & Langganan Pro:** Pembatasan kuota simpan arsip dan pembayaran otomatis (Midtrans/Mayar).
* **Preset Merek POS Spesifik:** Template parser otomatis per merek POS tertentu (Moka, Majoo, dll.).
* **Manajemen Multi-Outlet:** Perbandingan performa lintas cabang dalam satu akun.
* **Integrasi API POS Langsung:** Sinkronisasi data otomatis tanpa unggah CSV manual.

---

## 5. Alur Pengguna Utama (*User Flows*)

1. **Alur Coba Instan (Mode Demo):**
   `Landing Page` -> Klik **"Coba Data Demo"** -> Langsung masuk `Dashboard Analisis` -> Eksplorasi KPI, Jam Ramai, Rekomendasi Bundling + Simulator Diskon, dan Pratinjau Perbandingan 2 Bulan -> Unduh contoh PDF.
2. **Alur Analisis Data Sendiri (Mode Tamu):**
   `Landing Page` -> Unggah file CSV/Excel -> Modal `Smart Column Mapping` (cek hasil deteksi otomatis + pratinjau 5 baris) -> Klik **"Analisis Sekarang"** -> Pembersihan data & mesin MBA berjalan di browser -> Hasil tampil di `Dashboard` -> Atur diskon di Simulator & salin teks promo / Unduh PDF.
3. **Alur Simpan & Bandingkan (Mode Akun):**
   Dari `Dashboard` hasil analisis -> Klik **"Simpan untuk Bandingkan"** -> Prompt `Login with Google` -> Beri label periode laporan -> Ringkasan JSON tersimpan ke database -> Buka menu `Riwayat & Bandingkan` -> Pilih 2 periode -> Lihat selisih performa (*delta* KPI & AOV).

---

## 6. Logika Inti Mesin Analisis

* **Riset & Validasi Algoritma:** Prototipe dan kalibrasi ambang batas (*threshold*) algoritma dilakukan terlebih dahulu menggunakan Python (`pandas` & `mlxtend`) di Google Colab dengan dataset transaksi kafe realistis, sebelum logika perhitungannya diimplementasikan ke mesin web (*TypeScript*).
* **Aturan Perlindungan Data Kecil/Besar:**
  * Jika jumlah transaksi terlalu sedikit atau tidak ada pasangan yang memenuhi *threshold* awal (*min_support* / *min_confidence*), sistem secara bertahap menurunkan ambang batas secara aman atau menampilkan saran *Bundling Penyelamat* berbasis *Menu Matrix* agar layar rekomendasi tidak pernah kosong.
  * Baris transaksi tidak valid (nama menu kosong, jumlah <= 0, atau format tanggal rusak) disaring otomatis dan dilaporkan ringkasannya ke pengguna (misal: *"1.240 baris valid diproses, 8 baris tidak lengkap dilewati"*).

---

## 7. Strategi Rilis & Roadmap Monetisasi

* **Rilis v1 (Gratis Penuh):** Seluruh fitur 1–5 dibuka gratis tanpa *paywall* untuk memaksimalkan validasi ke pemilik kafe nyata, kualitas demonstrasi portofolio, serta berfungsi sebagai *lead magnet* (penawaran jasa dashboard custom atau sistem POS).
* **Rencana Monetisasi Fase 2 (Freemium SaaS):**
  * **Gratis (Tamu & Akun Dasar):** Analisis instan tanpa batas, export PDF dasar, dan simpan maksimal 2–3 periode ringkasan.
  * **Paket Pro (Berbayar):** Arsip riwayat tanpa batas, perbandingan lintas cabang (multi-outlet), akses fitur AI Copywriter Promo, dan ekspor PDF *white-label* (logo kafe sendiri).

---

## 8. Kriteria Keberhasilan v1 (*Success Criteria*)

* Pengguna baru dapat memahami alur unggah hingga mendapatkan rekomendasi bundling pertama dalam waktu **di bawah 2 menit** tanpa panduan eksternal.
* *Smart Column Mapping* mampu memproses minimal 3 variasi format CSV POS yang berbeda (termasuk pemisah `;`, format `Rp`, dan kasus *Fill-Down*) tanpa *crash*.
* Perhitungan mesin *Market Basket Analysis* di web menghasilkan metrik (*Support, Confidence, Lift*) yang konsisten dengan hasil validasi Python (`mlxtend`) pada dataset uji yang sama.
* Tidak ada data CSV mentah pengguna yang tersimpan di server/database pada seluruh alur aplikasi.
