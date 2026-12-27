# UI/UX Design System — WacaLaku

**Versi Dokumen:** 1.0 (MVP — Disetujui)
**Acuan Produk & Teknis:** `docs/prd.md` & `docs/architecture.md`
**Arah Estetika:** Perpaduan **Clean Minimalist SaaS** (kerapian garis tipis `1px` & keterbacaan angka), **Modern Bento Grid** (kartu unggulan kontras gelap sebagai *focal point*), dan **Soft Elevated Glassmorphism** (permukaan *frosted white* tipis di atas kanvas sejuk). Tanpa elemen krem/editorial maupun font *serif*.

---

## 1. Prinsip Desain Utama

1. **Anti-Rame (*Decluttered & To-the-Point*):** Hindari subjudul dekoratif, *breadcrumb*, *callout* mengambang di dalam grafik, atau teks penjelasan panjang yang memenuhi layar. Setiap elemen di halaman utama hanya menampilkan angka, label singkat, dan aksi inti.
2. **Detail Lewat Pop-Up Non-Intrusif:** Informasi tambahan (arti *Lift* / *Confidence*, angka penuh Rupiah, status *Mode Tamu*, ringkasan baris CSV yang dilewati, hingga peringatan) tidak boleh mendorong tata letak ke bawah atau menempel permanen—semuanya disampaikan lewat **Toast**, **Popover/Tooltip Kaca**, atau **Modal Ringkas**.
3. **Satu *Focal Point* Tegas:** Di halaman ringkasan, kartu **Rekomendasi Bundling** dibuat kontras gelap (*matte dark graphite*) agar mata pengunjung dan pemilik kafe langsung tertuju pada strategi promo yang paling menghasilkan.
4. **Keterbacaan Angka Presisi:** Seluruh nilai uang, persentase, metrik *bundling*, dan kolom tabel wajib menggunakan `tabular-nums` agar deretan digit rata secara vertikal.

---

## 2. Design Tokens (Warna, Tipografi, & Elevasi)

### A. Palet Warna (Graphite & Indigo — Light Mode)

| Peran | Nama Token | Nilai / Hex | Penggunaan |
| :--- | :--- | :--- | :--- |
| **Latar Halaman** | `bg-canvas` | `#F3F4F9` | Latar sejuk *silver-lavender* (sentuhan gradasi radial halus `#EEF2FF` → `#F8FAFC`) |
| **Kartu Kaca Terang** | `bg-surface` | `rgba(255, 255, 255, 0.86)` | Kartu KPI, kontainer grafik, header atas (`backdrop-blur-md`) |
| **Garis Tepi Halus** | `border-subtle` | `#E2E8F0` | Border `1px` kartu, pembatas header, garis tabel |
| **Graphite Gelap** | `surface-graphite` | `#1F242D` | Kartu unggulan *Bundling*, tombol *Export PDF*, bar jam `Ramai` |
| **Graphite Hover** | `surface-graphite-hover` | `#2B313C` | State hover tombol *Export PDF* & elemen gelap |
| **Dock Kaca Mobile** | `surface-dock` | `rgba(31, 36, 45, 0.88)` | *Floating Glass Dock* bawah di mobile (`backdrop-blur-xl`, border `rgba(255,255,255,0.12)`) |
| **Aksen Ungu Indigo** | `accent-indigo` | `#4F46E5` | Tombol *Salin Promo*, tab aktif (`2px` underline), slider diskon |
| **Indigo Hover** | `accent-indigo-hover` | `#4338CA` | State hover tombol aksi ungu |
| **Indigo Grafik Sepi** | `accent-indigo-bar` | `#6366F1` | Bar jam sepi (`14–17`) dan indikator aktif *dock* |
| **Indigo Terang (Dark)** | `accent-indigo-light` | `#818CF8` | Angka harga promo (`Rp 42.500`) di atas kartu *graphite* gelap |
| **Indigo Soft Tint** | `accent-indigo-soft` | `#EEF2FF` | Area sorotan jam sepi di grafik, *pill* periode (`Oktober 2026`), hover menu |
| **Teks Utama (Terang)** | `text-primary` | `#181C24` | Judul, angka KPI, nama menu |
| **Teks Sekunder** | `text-secondary` | `#4B5563` | Label KPI, teks tab tidak aktif, isi modal |
| **Teks Muted** | `text-muted` | `#94A3B8` | Sumbu grafik, placeholder, teks harga coret |
| **Teks di Kartu Gelap** | `text-on-dark` | `#F8FAFC` | Judul & nama paket bundling pada kartu *graphite* |

### B. Warna Status Delta KPI (`+` dan `-` Terang Menyala)

Diterapkan khusus pada *pill* persentase kecil di bawah angka KPI (dan badge perubahan di halaman *Bandingkan*) agar tetap menyala tajam namun selaras dengan nuansa dingin *graphite* + *indigo*.

| Status | Warna Teks / Ikon | Latar Pill | Border Tipis | Glow Halus (*Shadow*) |
| :--- | :--- | :--- | :--- | :--- |
| **Naik / Positif (`+`)** | `#00C853` *(kontras teks ketat: `#00A846`)* | `rgba(0, 200, 83, 0.12)` | `rgba(0, 200, 83, 0.35)` | `0 0 10px rgba(0, 200, 83, 0.22)` |
| **Turun / Negatif (`-`)** | `#FF1744` *(kontras teks ketat: `#E11D48`)* | `rgba(255, 23, 68, 0.10)` | `rgba(255, 23, 68, 0.30)` | `0 0 10px rgba(255, 23, 68, 0.20)` |

### C. Tipografi
* **Font Utama (UI, Heading, & Angka):** `Plus Jakarta Sans` atau `Inter` (*geometric sans-serif*, tanpa *serif*).
* **Angka Finansial:** Wajib menambahkan kelas `tabular-nums` di seluruh KPI, tabel, sumbu grafik, dan simulator diskon.

| Elemen | Kelas Tailwind (Acuan) |
| :--- | :--- |
| **Hero Landing** | `text-3xl md:text-5xl font-bold tracking-tight` |
| **Nama Brand (`WacaLaku`)** | `text-lg font-bold tracking-tight` *(tanpa sublabel di bawahnya)* |
| **Angka KPI** | `text-xl sm:text-2xl font-bold tracking-tight tabular-nums` |
| **Judul Kartu** | `text-sm sm:text-base font-semibold` |
| **Label KPI & Tab** | `text-xs sm:text-sm font-medium` |
| **Badge / Pill** | `text-[11px] sm:text-xs font-semibold tabular-nums` |

### D. Radius, Jarak (*Spacing*), & Elevasi
* **Border Radius:** `rounded-2xl` (`16px`) untuk kartu Bento & modal; `rounded-xl` (`12px`) untuk tombol aksi & popover kaca; `rounded-full` untuk *pill* delta, periode, & *Floating Glass Dock* mobile.
* **Elevasi:** Kombinasi `border border-slate-200/80` + bayangan ambient halus `shadow-[0_4px_24px_-4px_rgba(15,23,42,0.05)]`. Pada kartu gelap *Bundling*, gunakan `shadow-[0_12px_30px_-8px_rgba(31,36,45,0.28)]`.
* **Padding Kartu:** Lebih lega di desktop (`p-5 lg:p-6`), lebih ringkas di mobile (`p-4`) agar tampilan HP tidak terasa sesak atau kebesaran.

---

## 3. Arsitektur Navigasi & Layout Responsif

WacaLaku **tidak menggunakan sidebar kiri** supaya ruang grafik dan perbandingan antarbulan maksimal. Setiap kategori layar memakai pola navigasi yang paling nyaman untuk perangkat tersebut:

| Perangkat & Breakpoint | Pola Navigasi | Susunan Grid Utama (`/dashboard`) |
| :--- | :--- | :--- |
| **Desktop (`>= 1024px`)** | **Dual-Row Header Tabs (ala Vercel):**<br>• **Baris 1:** `[Logo WacaLaku] / [Oktober 2026]` di kiri; `[Upload CSV]`, `[Simpan Laporan]`, `[Export PDF]`, dan `[Avatar]` di kanan.<br>• **Baris 2:** Tab horizontal rata kiri (`Ringkasan`, `Bundling`, `Pola Waktu`, `Bandingkan`) dengan garis bawah aktif `2px` `#4F46E5`. | • KPI: `grid-cols-4 gap-4`<br>• Konten utama: `grid-cols-12 gap-5` (Grafik `col-span-8` di kiri, Kartu Bundling gelap `col-span-4` di kanan). |
| **Tablet (`768px – 1023px`)** | **Single-Row Header + Menu Dropdown Kaca:**<br>• **Baris Tunggal:** `[Hamburger]` + `[Logo WacaLaku]` + `[Okt 2026]` di kiri; `[Upload CSV]`, `[Export PDF]`, dan `[Avatar]` di kanan.<br>• Klik ikon hamburger memunculkan **panel dropdown kaca mengambang** (*frosted white*, border `1px`, soft shadow) berisi `Ringkasan`, `Bundling`, `Pola Waktu`, `Bandingkan`, dan aksi cepat `Simpan Laporan` / `Export PDF`. | • KPI: `grid-cols-4 gap-3.5` (landscape) atau `grid-cols-2 gap-3.5` (portrait)<br>• Konten utama: Grafik di kiri (`col-span-7`–`8`) dan Kartu Bundling di kanan (`col-span-4`–`5`) dengan ukuran teks sedikit lebih ringkas. |
| **Mobile (`< 768px`)** | **Minimal Top Header + Floating Dark-Graphite Glass Dock:**<br>• **Header Atas:** Sangat bersih—hanya `[Logo WacaLaku]` + `[Okt 2026]` di kiri dan `[Avatar]` di kanan.<br>• **Bawah Tengah (*Fixed Floating*):** Kapsul kaca gelap melayang (`rounded-full`, jarak `bottom-4` + `safe-area-inset-bottom`) berisi **5 ikon:** `Ringkasan` (aktif dalam lingkaran `#6366F1`), `Bundling`, `Pola Waktu`, `Bandingkan`, dan tombol `+` untuk *Upload CSV*. *(Tidak pakai bottom bar putih penuh.)* | • KPI: `grid-cols-2 gap-3`<br>• Urutan vertikal: Kartu **Rekomendasi Bundling** gelap tampil **lebih dulu** tepat di bawah KPI agar aksi promo langsung terlihat, disusul grafik *Pola Jam Ramai & Sepi* (bisa digeser horizontal bila jam operasional panjang). Beri `pb-24` agar konten terbawah tidak tertutup *dock*. |

---

## 4. Spesifikasi Halaman & Komponen

### A. Landing Page (`/`) — Fokus *Zero-Friction*
* **Header Ringkas:** Logo `WacaLaku`, tombol masuk Google (*opsional*), dan tautan kecil *"Template CSV"*.
* **Hero Bento:** Headline lugas (*"Ubah CSV Kasir Jadi Strategi Bundling"*), 2 tombol utama (**`Unggah CSV / Excel`** berwarna *graphite* + **`Coba Data Demo`** beraksen *indigo* outline), serta *dropzone* file kaca yang bersih.
* **Keterangan Privasi:** Cukup 1 baris *pill* halus (*"Diproses lokal di browser"* — detail keamanan tampil lewat *popover* saat diklik).

### B. Ringkasan Dashboard (`/dashboard` — Tab `Ringkasan`)
1. **4 Kartu KPI Putih Frosted:**
   * `Total Omzet` (format ringkas `Rp 48,2 Jt`; hover/klik menampilkan angka penuh `Rp 48.250.000`).
   * `Total Struk` (`1.420`).
   * `Rata-rata Struk` (`Rp 33.980`).
   * `Item per Struk` (`2,4`).
   * Di bawah angka hanya ada **1 *pill* delta menyala** (`+12,4%` hijau atau `-2,4%` merah) — *tanpa* tulisan tambahan *"vs bulan lalu"* di dalam kartu (keterangan periode perbandingan muncul saat *pill* di-*hover*/klik).
2. **Kartu Grafik `Pola Jam Ramai & Sepi`:**
   * Tanpa subjudul deskriptif dan tanpa kotak teks di tengah grafik.
   * Legenda minimal 2 item: `● Ramai` (*graphite* `#1F242D`) dan `● Sepi 14–17` (*indigo* `#6366F1`).
   * Area latar jam sepi menggunakan blok tipis `#EEF2FF`.
   * *Hover/tap* batang menampilkan **tooltip kaca** (jam, jumlah struk, dan omzet jam tersebut).
3. **Kartu Unggulan Gelap `Rekomendasi Bundling`:**
   * Hanya memuat elemen inti agar sangat lega:
     * Judul `Rekomendasi Bundling`
     * Nama paket (misal `Es Kopi Susu + Croissant`) + 2 *pill* ringkas (`Lift 2.4x`, `62%` — klik/hover membuka *popover* penjelasan bahasa awam)
     * Slider **`Diskon 15%`** (rentang `5% – 25%`, trek & jempol ungu *indigo*)
     * Harga normal dicoret tipis (`Rp 50.000`) + harga paket besar `#818CF8` (`Rp 42.500`)
     * Tombol penuh **`Salin Promo`** berwarna `#4F46E5` (ikon + teks, tanpa kotak teks *preview* panjang di dalamnya).
   * *Daftar lengkap* pasangan bundling lainnya dan *toggle* **Penguat vs Penyelamat** berada di tab **`Bundling`**.

### C. Tab `Bundling`
* *Segmented switcher* ringkas: **`Penguat (MBA)`** dan **`Penyelamat (Menu Lambat)`**.
* Grid kartu Bento bersih menampilkan Top 5–6 pasangan bundling lengkap dengan slider diskon masing-masing, tombol ikon *Pratinjau Teks* (membuka *popover* kecil jika ingin mengedit/membaca pesan WA/IG sebelum disalin), dan tombol `Salin Promo`.

### D. Tab `Pola Waktu`
* **Heatmap Hari × Jam:** Matriks 7 hari × jam operasional memakai 5 gradasi opasitas ungu *indigo* (`#EEF2FF` → `#4F46E5`); detail angka muncul via *tooltip*.
* **Menu Matrix:** Filter *pill* (`Semua`, `Bintang`, `Stabil`, `Potensial`, `Lambat`) di atas tabel bersih dengan *scroll* horizontal halus di mobile.

### E. Tab `Bandingkan` (`/compare`)
* Pemilih 2 periode (*dropdown* kaca minimalis: `Periode A` vs `Periode B`; pada *Mode Tamu* otomatis memuat simulasi perbandingan 2 bulan bawaan).
* 4 Kartu delta KPI dengan *pill* hijau/merah menyala + grafik batang/garis ganda membandingkan pola jam antarbulan.

### F. Laporan Export PDF
* Tetap memakai format **A4 Portrait latar putih bersih** (ramah tinta saat dicetak oleh pemilik kafe), margin `20mm`, aksen warna *graphite* & *indigo* tipis, maksimal 2 halaman padat (4 KPI, jam sibuk/sepi, Top Bundling & harga simulasi, ringkasan Menu Matrix).

---

## 5. Micro-Animation & Gerak Antarmuka

Pendekatan utama: **Crisp & Snappy (Opsi 1)** dengan sedikit sentuhan **Fluid Spring (Opsi 2)** agar terasa hidup namun tetap enteng di HP.

* **Library Pendukung (Fase `web/`):** `framer-motion` (dibatasi pada indikator & transisi ringan, wajib dibungkus `<MotionConfig reducedMotion="user">`) + `sonner` (untuk sistem *toast* non-intrusif).
* **Aturan Durasi & Karakter:**
  * **Transisi Hover & Tombol (CSS):** `150ms–200ms cubic-bezier(0.22, 1, 0.36, 1)` pada hover kartu, tombol, border, dan pergeseran slider diskon.
  * **Indikator Aktif (`layoutId` Spring):** Garis bawah `2px` ungu di tab Desktop dan lingkaran ungu aktif di *Floating Glass Dock* Mobile bergeser mulus memakai *spring* ketat (`stiffness: 420, damping: 34`) — responsif tanpa membal berlebihan.
  * **Transisi Data Baru (Hanya Saat Load/Upload):**
    * Kartu Bento masuk dengan *staggered fade-up* tipis (`y: 8px -> 0`, jeda `45ms` antar kartu).
    * Angka KPI berhitung naik (*count-up*) singkat selama `~450ms`.
    * Grafik batang tumbuh halus dari bawah (`scaleY`). *(Jangan diputar ulang setiap berpindah sub-tab yang datanya sudah di memori agar terasa instan.)*
  * **Tombol `Salin Promo`:** Saat diklik, label berubah singkat menjadi centang emerald menyala (`Tersalin`) selama `~2 detik`, disertai *toast* ringan.
  * **Aksesibilitas:** Wajib mematuhi preferensi sistem `prefers-reduced-motion: reduce`.

---

## 6. Sistem Pop-Up Non-Intrusif (Feedback & Informasi)

Untuk menjaga tampilan dashboard tetap rapi tanpa banner statis atau teks panjang, seluruh pemberitahuan memakai 3 pola pop-up terukur:

| Jenis Pop-Up | Posisi & Perilaku | Kapan Digunakan |
| :--- | :--- | :--- |
| **Toast Notification** *(Sonner)* | Mengambang kecil di **kanan atas** (Desktop/Tablet) atau **tepat di atas *glass dock*** (Mobile). Otomatis hilang dalam `3–4 detik`, bisa di-*swipe*/klik tutup. | • Sukses *copy* promo (*emerald accent*)<br>• Ringkasan *cleaning* CSV (*"1.420 struk siap · 6 baris dilewati"*)<br>• Info *Mode Demo* / status simpan arsip / unduh PDF<br>• Error ringan & *fallback* Apriori (*crimson/indigo accent*) |
| **Popover / Tooltip Kaca** | Muncul menempel tepat di dekat elemen pemicu (`backdrop-blur-md`, border `1px` tipis, lebar maks `260px`). Hilang otomatis saat kursor keluar / *tap* di luar. | • Penjelasan arti `Lift`, `Confidence %`, & `Menu Matrix`<br>• Nominal penuh KPI (`Rp 48.250.000`) & label perbandingan<br>• Pratinjau teks promo sebelum disalin<br>• Menu dropdown navigasi di Tablet |
| **Compact Modal / Bottom Sheet** | Tengah layar di Desktop/Tablet dengan *backdrop* blur tipis (`bg-slate-900/20`); berubah jadi *Bottom Sheet* di Mobile. | • *Smart Column Mapping* saat unggah CSV/Excel<br>• Input label saat klik `Simpan Laporan`<br>• Konfirmasi hapus arsip laporan |

* **Status Loading (Web Worker):** Saat memproses file besar di background, tampilkan *skeleton shimmer* halus pada kartu KPI & grafik disertai satu **toast progres** ringkas (`Membaca file` → `Fill-Down & normalisasi` → `Menghitung bundling`).
