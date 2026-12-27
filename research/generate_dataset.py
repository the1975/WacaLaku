"""
Generator dataset sintetis transaksi kafe (2 bulan) untuk riset & validasi WacaLaku.
Menghasilkan data realistis lengkap dengan pola jam ramai/sepi, asosiasi bundling,
menu lambat, format harga bervariasi, baris Fill-Down, dan sedikit data kotor.
"""

import csv
import random
from datetime import date, timedelta
from pathlib import Path

SEED = 42
DATA_DIR = Path(__file__).parent / "data"

MENU_CATALOG = [
    # (nama_menu, kategori, harga, bobot_dasar)
    ("Es Kopi Susu", "Kopi", 25000, 26),
    ("Americano", "Kopi", 22000, 15),
    ("Matcha Latte", "Non-Kopi", 28000, 13),
    ("Caramel Macchiato", "Kopi", 30000, 9),
    ("Kopi Tubruk", "Kopi", 18000, 12),
    ("Lychee Tea", "Non-Kopi", 22000, 10),
    ("Cokelat Klasik", "Non-Kopi", 26000, 8),
    ("Croissant", "Makanan", 25000, 7),
    ("Pisang Goreng", "Makanan", 18000, 6),
    ("Kentang Goreng", "Makanan", 20000, 7),
    ("Toast Kaya", "Makanan", 24000, 5),
    ("Affogato", "Kopi", 32000, 1.5),        # Menu lambat (target bundling penyelamat)
    ("Churro Bites", "Makanan", 22000, 1.5),  # Menu lambat (target bundling penyelamat)
]

MENU_MAP = {nama: (kat, harga) for nama, kat, harga, _ in MENU_CATALOG}
MENU_NAMES = [item[0] for item in MENU_CATALOG]
MENU_WEIGHTS = [item[3] for item in MENU_CATALOG]

# Pasangan alami agar Market Basket Analysis menghasilkan aturan kuat (Lift > 1)
PAIRING_RULES = {
    "Es Kopi Susu": [("Croissant", 0.52), ("Kentang Goreng", 0.14)],
    "Kopi Tubruk": [("Pisang Goreng", 0.48)],
    "Matcha Latte": [("Toast Kaya", 0.40)],
    "Americano": [("Croissant", 0.28), ("Kentang Goreng", 0.16)],
    "Lychee Tea": [("Kentang Goreng", 0.30)],
}

# Distribusi jam buka 07:00 - 22:00 (sore 14:00-17:00 sengaja lebih sepi)
HOUR_WEIGHTS = {
    7: 3, 8: 6, 9: 13, 10: 11, 11: 8, 12: 12, 13: 10,
    14: 4, 15: 3, 16: 3, 17: 4,
    18: 10, 19: 13, 20: 9, 21: 6, 22: 4,
}
HOURS = list(HOUR_WEIGHTS.keys())
H_WEIGHTS = list(HOUR_WEIGHTS.values())


def format_price(value: int, rng: random.Random) -> str:
    """Variasikan format harga seperti ekspor kasir asli."""
    if rng.random() < 0.25:
        formatted = f"{value:,}".replace(",", ".")
        return f"Rp {formatted}"
    return str(value)


def generate_month(
    year: int,
    month: int,
    days: int,
    daily_base: int,
    extra_item_prob: float,
    qty2_prob: float,
    prefix: str,
    rng: random.Random,
) -> tuple[list[list[str]], int, int]:
    rows: list[list[str]] = []
    receipt_counter = 1
    dirty_count = 0

    for day in range(1, days + 1):
        current_date = date(year, month, day)
        is_weekend = current_date.weekday() >= 4  # Jum - Min lebih ramai
        n_receipts = int(daily_base * (1.25 if is_weekend else 1.0) + rng.randint(-5, 6))

        for _ in range(n_receipts):
            receipt_id = f"{prefix}-{receipt_counter:04d}"
            receipt_counter += 1

            hour = rng.choices(HOURS, weights=H_WEIGHTS, k=1)[0]
            minute = rng.randint(0, 59)
            tanggal_str = current_date.strftime("%Y-%m-%d")
            jam_str = f"{hour:02d}:{minute:02d}"

            # Pilih item utama
            primary = rng.choices(MENU_NAMES, weights=MENU_WEIGHTS, k=1)[0]
            basket = [primary]

            # Tambahkan pasangan sesuai aturan asosiasi
            for companion, prob in PAIRING_RULES.get(primary, []):
                if companion not in basket and rng.random() < prob:
                    basket.append(companion)

            # Peluang tambahan item acak
            if rng.random() < extra_item_prob:
                extra = rng.choices(MENU_NAMES, weights=MENU_WEIGHTS, k=1)[0]
                if extra not in basket:
                    basket.append(extra)

            # Simulasikan pola Fill-Down (baris ke-2 dst kolom ID/Tanggal/Jam kosong)
            use_fill_down = len(basket) > 1 and rng.random() < 0.40

            for idx, item_name in enumerate(basket):
                kategori, harga = MENU_MAP[item_name]
                qty = 2 if rng.random() < qty2_prob else 1
                subtotal = harga * qty

                # Variasi spasi ringan pada sebagian kecil nama menu untuk uji normalisasi
                raw_name = f"  {item_name} " if rng.random() < 0.03 else item_name

                row_id = "" if (use_fill_down and idx > 0) else receipt_id
                row_tgl = "" if (use_fill_down and idx > 0) else tanggal_str
                row_jam = "" if (use_fill_down and idx > 0) else jam_str

                rows.append([
                    row_id,
                    row_tgl,
                    row_jam,
                    raw_name,
                    kategori,
                    str(qty),
                    format_price(harga, rng),
                    format_price(subtotal, rng),
                ])

    # Sisipkan beberapa baris kotor untuk menguji mekanisme cleaning
    dirty_samples = [
        [f"{prefix}-ERR1", f"{year}-{month:02d}-10", "11:20", "", "Kopi", "1", "25000", "25000"],
        [f"{prefix}-ERR2", f"{year}-{month:02d}-12", "15:10", "Es Kopi Susu", "Kopi", "0", "25000", "0"],
        [f"{prefix}-ERR3", f"{year}-{month:02d}-15", "18:05", "VOID - Croissant", "Makanan", "-1", "25000", "-25000"],
        ["", "", "", "", "", "", "", ""],
        [f"{prefix}-ERR4", "invalid-date", "09:00", "Americano", "Kopi", "1", "22000", "22000"],
        [f"{prefix}-ERR5", f"{year}-{month:02d}-22", "19:30", "Matcha Latte", "Non-Kopi", "1", "N/A", "0"],
    ]
    for sample in dirty_samples:
        insert_pos = rng.randint(10, len(rows) - 1)
        rows.insert(insert_pos, sample)
        dirty_count += 1

    return rows, receipt_counter - 1, dirty_count


def save_csv(filename: str, rows: list[list[str]]) -> Path:
    path = DATA_DIR / filename
    header = ["No Struk", "Tanggal", "Jam", "Nama Menu", "Kategori", "Qty", "Harga Satuan", "Subtotal"]
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(header)
        writer.writerows(rows)
    return path


def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    rng = random.Random(SEED)

    # September 2026: volume sedikit lebih rendah, tapi rata-rata struk sedikit lebih tinggi
    sept_rows, sept_receipts, sept_dirty = generate_month(
        year=2026, month=9, days=30,
        daily_base=39, extra_item_prob=0.35, qty2_prob=0.26,
        prefix="WL2609", rng=rng,
    )
    sept_path = save_csv("transaksi_september_2026.csv", sept_rows)

    # Oktober 2026: omzet & total struk naik (+), rata-rata struk turun tipis (-) untuk uji badge +/-
    okt_rows, okt_receipts, okt_dirty = generate_month(
        year=2026, month=10, days=31,
        daily_base=44, extra_item_prob=0.24, qty2_prob=0.19,
        prefix="WL2610", rng=rng,
    )
    okt_path = save_csv("transaksi_oktober_2026.csv", okt_rows)

    print(f"[OK] {sept_path} -> {len(sept_rows)} baris ({sept_receipts} struk valid, {sept_dirty} baris kotor)")
    print(f"[OK] {okt_path} -> {len(okt_rows)} baris ({okt_receipts} struk valid, {okt_dirty} baris kotor)")


if __name__ == "__main__":
    main()
