"""
Engine validasi riset WacaLaku (Cleaning, Fill-Down, KPI, Pola Waktu, Menu Matrix,
Market Basket Analysis 2-item, Bundling Penyelamat, & Perbandingan 2 Periode).

Dirancang zero-dependency agar langsung berjalan cepat di Alpine Linux (aarch64),
dengan cross-check opsional terhadap pandas + mlxtend jika pustaka tersedia.
"""

from __future__ import annotations

import csv
import json
import re
from collections import Counter, defaultdict
from datetime import datetime
from itertools import combinations
from pathlib import Path
from statistics import median
from typing import Any

BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "data"
FIXTURES_DIR = BASE_DIR / "fixtures"

DAY_LABELS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]
VOID_KEYWORDS = ("void", "batal", "cancel", "refund")


def normalize_text(value: str) -> str:
    return " ".join(value.strip().split())


def parse_price(raw: str) -> float | None:
    cleaned = raw.strip()
    if not cleaned:
        return None
    # Hapus simbol mata uang & spasi
    cleaned = re.sub(r"(?i)rp\.?", "", cleaned).strip()
    # Format ribuan Indonesia: 25.000 atau 1.250.000
    if re.fullmatch(r"-?\d{1,3}(\.\d{3})+", cleaned):
        cleaned = cleaned.replace(".", "")
    else:
        cleaned = cleaned.replace(",", "")
    try:
        return float(cleaned)
    except ValueError:
        return None


def parse_qty(raw: str) -> int | None:
    cleaned = raw.strip().replace(",", ".")
    if not cleaned:
        return None
    try:
        val = float(cleaned)
        if val <= 0 or not val.is_integer():
            return None
        return int(val)
    except ValueError:
        return None


def parse_date(raw: str) -> datetime | None:
    cleaned = raw.strip()
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y"):
        try:
            return datetime.strptime(cleaned, fmt)
        except ValueError:
            continue
    return None


def parse_hour(raw: str) -> int | None:
    cleaned = raw.strip()
    match = re.match(r"^(\d{1,2}):(\d{2})(?::\d{2})?$", cleaned)
    if not match:
        return None
    hour = int(match.group(1))
    minute = int(match.group(2))
    if 0 <= hour <= 23 and 0 <= minute <= 59:
        return hour
    return None


def load_and_clean_csv(csv_path: Path) -> tuple[list[dict[str, Any]], dict[str, int]]:
    valid_rows: list[dict[str, Any]] = []
    raw_rows = 0
    skipped_rows = 0
    fill_down_rows = 0

    last_receipt_id = ""
    last_date_str = ""
    last_time_str = ""

    with csv_path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            raw_rows += 1
            raw_id = (row.get("No Struk") or "").strip()
            raw_date = (row.get("Tanggal") or "").strip()
            raw_time = (row.get("Jam") or "").strip()
            raw_menu = normalize_text(row.get("Nama Menu") or "")
            raw_category = normalize_text(row.get("Kategori") or "Lainnya") or "Lainnya"
            raw_qty = (row.get("Qty") or "").strip()
            raw_price = (row.get("Harga Satuan") or "").strip()
            raw_subtotal = (row.get("Subtotal") or "").strip()

            # Baris benar-benar kosong
            if not any([raw_id, raw_date, raw_time, raw_menu, raw_qty, raw_price]):
                skipped_rows += 1
                continue

            # Validasi nama menu & kata kunci void
            if not raw_menu or any(k in raw_menu.lower() for k in VOID_KEYWORDS):
                skipped_rows += 1
                continue

            # Terapkan Fill-Down jika No Struk kosong namun menu ada
            used_fill_down = False
            receipt_id = raw_id
            date_str = raw_date
            time_str = raw_time

            if not receipt_id and last_receipt_id:
                receipt_id = last_receipt_id
                date_str = date_str or last_date_str
                time_str = time_str or last_time_str
                used_fill_down = True

            dt = parse_date(date_str)
            hour = parse_hour(time_str)
            qty = parse_qty(raw_qty)
            unit_price = parse_price(raw_price)
            subtotal = parse_price(raw_subtotal)

            if not receipt_id or dt is None or hour is None or qty is None or unit_price is None or unit_price <= 0:
                skipped_rows += 1
                continue

            if subtotal is None or subtotal <= 0:
                subtotal = unit_price * qty

            # Simpan konteks Fill-Down hanya dari baris header struk yang valid
            if raw_id:
                last_receipt_id = receipt_id
                last_date_str = date_str
                last_time_str = time_str

            if used_fill_down:
                fill_down_rows += 1

            valid_rows.append({
                "receiptId": receipt_id,
                "date": dt.strftime("%Y-%m-%d"),
                "dayIndex": dt.weekday(),  # 0=Sen .. 6=Min
                "hour": hour,
                "menuName": raw_menu,
                "category": raw_category,
                "qty": qty,
                "unitPrice": round(unit_price, 2),
                "subtotal": round(subtotal, 2),
            })

    cleaning_summary = {
        "rawRows": raw_rows,
        "validRows": len(valid_rows),
        "skippedRows": skipped_rows,
        "fillDownRows": fill_down_rows,
    }
    return valid_rows, cleaning_summary


def compute_apriori_pairs(
    baskets: list[set[str]],
    avg_price_map: dict[str, float],
    min_support: float = 0.02,
    min_confidence: float = 0.25,
    min_lift: float = 1.0,
) -> tuple[list[dict[str, Any]], float]:
    total_baskets = len(baskets)
    if total_baskets == 0:
        return [], min_support

    item_counts: Counter[str] = Counter()
    pair_counts: Counter[tuple[str, str]] = Counter()

    for basket in baskets:
        for item in basket:
            item_counts[item] += 1
        for a, b in combinations(sorted(basket), 2):
            pair_counts[(a, b)] += 1

    def extract_rules(threshold_support: float) -> list[dict[str, Any]]:
        rules: list[dict[str, Any]] = []
        for (item_a, item_b), count_ab in pair_counts.items():
            support_ab = count_ab / total_baskets
            if support_ab < threshold_support:
                continue

            support_a = item_counts[item_a] / total_baskets
            support_b = item_counts[item_b] / total_baskets
            lift = support_ab / (support_a * support_b)
            if lift <= min_lift:
                continue

            conf_a_to_b = support_ab / support_a
            conf_b_to_a = support_ab / support_b

            # Pilih arah aturan dengan confidence tertinggi agar tiap pasangan unik muncul 1x
            if (conf_a_to_b, item_counts[item_a]) >= (conf_b_to_a, item_counts[item_b]):
                antecedent, consequent, confidence = item_a, item_b, conf_a_to_b
            else:
                antecedent, consequent, confidence = item_b, item_a, conf_b_to_a

            if confidence < min_confidence:
                continue

            normal_price = round(avg_price_map[antecedent] + avg_price_map[consequent])
            discount_pct = 15
            promo_price = round(normal_price * (1 - discount_pct / 100))

            rules.append({
                "antecedent": antecedent,
                "consequent": consequent,
                "pairCount": count_ab,
                "support": round(support_ab, 6),
                "confidence": round(confidence, 6),
                "lift": round(lift, 6),
                "normalPrice": normal_price,
                "defaultDiscountPct": discount_pct,
                "promoPrice": promo_price,
            })

        rules.sort(key=lambda r: (-r["lift"], -r["confidence"], -r["support"], r["antecedent"], r["consequent"]))
        return rules

    used_support = min_support
    rules = extract_rules(used_support)
    if not rules:
        used_support = 0.01
        rules = extract_rules(used_support)

    return rules[:10], used_support


def analyze_period(csv_path: Path, period_label: str) -> dict[str, Any]:
    rows, cleaning = load_and_clean_csv(csv_path)

    receipt_totals: defaultdict[str, float] = defaultdict(float)
    receipt_qty: defaultdict[str, int] = defaultdict(int)
    receipt_baskets: defaultdict[str, set[str]] = defaultdict(set)
    receipt_meta: dict[str, tuple[int, int]] = {}  # receiptId -> (dayIndex, hour)

    menu_qty: Counter[str] = Counter()
    menu_revenue: defaultdict[str, float] = defaultdict(float)
    menu_category: dict[str, str] = {}

    for r in rows:
        rid = r["receiptId"]
        receipt_totals[rid] += r["subtotal"]
        receipt_qty[rid] += r["qty"]
        receipt_baskets[rid].add(r["menuName"])
        receipt_meta.setdefault(rid, (r["dayIndex"], r["hour"]))

        menu_qty[r["menuName"]] += r["qty"]
        menu_revenue[r["menuName"]] += r["subtotal"]
        menu_category[r["menuName"]] = r["category"]

    total_receipts = len(receipt_totals)
    total_revenue = round(sum(receipt_totals.values()), 2)
    total_items_sold = sum(receipt_qty.values())
    avg_basket_value = round(total_revenue / total_receipts, 2) if total_receipts else 0.0
    avg_items_per_receipt = round(total_items_sold / total_receipts, 2) if total_receipts else 0.0

    # Distribusi jam & deteksi jam sepi
    hourly_receipts: Counter[int] = Counter()
    hourly_revenue: defaultdict[int, float] = defaultdict(float)
    heatmap_counts: Counter[tuple[int, int]] = Counter()
    heatmap_revenue: defaultdict[tuple[int, int], float] = defaultdict(float)

    for rid, (day_idx, hour) in receipt_meta.items():
        rev = receipt_totals[rid]
        hourly_receipts[hour] += 1
        hourly_revenue[hour] += rev
        heatmap_counts[(day_idx, hour)] += 1
        heatmap_revenue[(day_idx, hour)] += rev

    active_hours = sorted(hourly_receipts.keys())
    mean_hourly = sum(hourly_receipts.values()) / len(active_hours) if active_hours else 0.0
    quiet_threshold = mean_hourly * 0.70

    hourly_distribution = [
        {
            "hour": h,
            "label": f"{h:02d}:00",
            "receiptCount": hourly_receipts[h],
            "revenue": round(hourly_revenue[h], 2),
            "isQuietHour": hourly_receipts[h] < quiet_threshold,
        }
        for h in active_hours
    ]

    # Blok jam sepi terpanjang di jam tengah operasional (mengabaikan jam buka/tutup ujung)
    inner_hours = active_hours[1:-1] if len(active_hours) > 2 else active_hours
    best_block: list[int] = []
    current_block: list[int] = []
    for h in inner_hours:
        if hourly_receipts[h] < quiet_threshold:
            if not current_block or h == current_block[-1] + 1:
                current_block.append(h)
            else:
                current_block = [h]
            if len(current_block) > len(best_block):
                best_block = list(current_block)
        else:
            current_block = []

    peak_hour = max(active_hours, key=lambda h: hourly_receipts[h]) if active_hours else None
    quiet_window = (
        {"startHour": best_block[0], "endHour": best_block[-1], "label": f"{best_block[0]:02d}:00-{best_block[-1]:02d}:00"}
        if best_block
        else None
    )

    heatmap = [
        {
            "dayIndex": d,
            "dayLabel": DAY_LABELS[d],
            "hour": h,
            "receiptCount": heatmap_counts[(d, h)],
            "revenue": round(heatmap_revenue[(d, h)], 2),
        }
        for d in range(7)
        for h in active_hours
    ]

    # Menu Matrix (median qty vs median harga rata-rata)
    avg_price_map = {
        name: round(menu_revenue[name] / menu_qty[name], 2)
        for name in menu_qty
    }
    med_qty = median(menu_qty.values()) if menu_qty else 0.0
    med_price = median(avg_price_map.values()) if avg_price_map else 0.0

    menu_matrix: list[dict[str, Any]] = []
    for name in sorted(menu_qty.keys(), key=lambda n: (-menu_qty[n], -menu_revenue[n], n)):
        qty = menu_qty[name]
        rev = round(menu_revenue[name], 2)
        avg_p = avg_price_map[name]
        if qty >= med_qty and avg_p >= med_price:
            quadrant = "Bintang"
        elif qty >= med_qty and avg_p < med_price:
            quadrant = "Stabil"
        elif qty < med_qty and avg_p >= med_price:
            quadrant = "Potensial"
        else:
            quadrant = "Lambat"

        menu_matrix.append({
            "menuName": name,
            "category": menu_category[name],
            "totalQty": qty,
            "totalRevenue": rev,
            "avgUnitPrice": avg_p,
            "quadrant": quadrant,
        })

    # Bundling Penguat (Market Basket Analysis 2-item)
    baskets = list(receipt_baskets.values())
    mba_bundles, used_min_support = compute_apriori_pairs(baskets, avg_price_map)

    # Bundling Penyelamat (pasangkan menu Lambat/Potensial terbawah dengan Bintang/Stabil beda kategori)
    anchors = [m for m in menu_matrix if m["quadrant"] in ("Bintang", "Stabil")]
    slow_candidates = sorted(
        [m for m in menu_matrix if m["quadrant"] in ("Lambat", "Potensial")],
        key=lambda m: (0 if m["quadrant"] == "Lambat" else 1, m["totalQty"], m["menuName"]),
    )

    rescue_bundles: list[dict[str, Any]] = []
    used_anchors: set[str] = set()
    for slow in slow_candidates[:5]:
        anchor = next(
            (a for a in anchors if a["category"] != slow["category"] and a["menuName"] not in used_anchors),
            None,
        ) or next(
            (a for a in anchors if a["category"] != slow["category"]),
            anchors[0] if anchors else None,
        )
        if not anchor:
            continue
        used_anchors.add(anchor["menuName"])
        normal_price = round(anchor["avgUnitPrice"] + slow["avgUnitPrice"])
        discount_pct = 15
        rescue_bundles.append({
            "anchorItem": anchor["menuName"],
            "slowItem": slow["menuName"],
            "slowQuadrant": slow["quadrant"],
            "slowQty": slow["totalQty"],
            "normalPrice": normal_price,
            "defaultDiscountPct": discount_pct,
            "promoPrice": round(normal_price * (1 - discount_pct / 100)),
        })

    return {
        "periodLabel": period_label,
        "sourceFile": csv_path.name,
        "cleaning": cleaning,
        "kpi": {
            "totalRevenue": total_revenue,
            "totalReceipts": total_receipts,
            "averageBasketValue": avg_basket_value,
            "averageItemsPerReceipt": avg_items_per_receipt,
            "totalItemsSold": total_items_sold,
            "uniqueMenuCount": len(menu_qty),
        },
        "timePattern": {
            "peakHour": peak_hour,
            "quietWindow": quiet_window,
            "quietThreshold": round(quiet_threshold, 2),
            "hourlyDistribution": hourly_distribution,
            "heatmap": heatmap,
        },
        "menuMatrix": {
            "medianQty": med_qty,
            "medianPrice": med_price,
            "items": menu_matrix,
        },
        "bundling": {
            "aprioriMinSupportUsed": used_min_support,
            "strengthen": mba_bundles,
            "rescue": rescue_bundles,
        },
    }


def compute_comparison(baseline: dict[str, Any], current: dict[str, Any]) -> dict[str, Any]:
    def pct_delta(old: float, new: float) -> float:
        if old == 0:
            return 0.0
        return round(((new - old) / old) * 100, 2)

    b_kpi = baseline["kpi"]
    c_kpi = current["kpi"]
    return {
        "baselinePeriod": baseline["periodLabel"],
        "currentPeriod": current["periodLabel"],
        "deltas": {
            "totalRevenuePct": pct_delta(b_kpi["totalRevenue"], c_kpi["totalRevenue"]),
            "totalReceiptsPct": pct_delta(b_kpi["totalReceipts"], c_kpi["totalReceipts"]),
            "averageBasketValuePct": pct_delta(b_kpi["averageBasketValue"], c_kpi["averageBasketValue"]),
            "averageItemsPerReceiptDiff": round(
                c_kpi["averageItemsPerReceipt"] - b_kpi["averageItemsPerReceipt"], 2
            ),
        },
    }


def optional_mlxtend_crosscheck(csv_path: Path, summary: dict[str, Any]) -> None:
    try:
        import pandas as pd
        from mlxtend.frequent_patterns import apriori, association_rules
        from mlxtend.preprocessing import TransactionEncoder
    except ImportError:
        print("[INFO] pandas/mlxtend tidak terpasang -> memakai engine Python murni (eksak untuk 2-item).")
        return

    rows, _ = load_and_clean_csv(csv_path)
    grouped: defaultdict[str, set[str]] = defaultdict(set)
    for r in rows:
        grouped[r["receiptId"]].add(r["menuName"])

    te = TransactionEncoder()
    encoded = te.fit_transform([list(b) for b in grouped.values()])
    df = pd.DataFrame(encoded, columns=te.columns_)
    freq = apriori(df, min_support=summary["bundling"]["aprioriMinSupportUsed"], use_colnames=True, max_len=2)
    rules_df = association_rules(freq, metric="lift", min_threshold=1.000001)
    rules_df = rules_df[rules_df["confidence"] >= 0.25]

    top_pure = summary["bundling"]["strengthen"][0]
    match = rules_df[
        (rules_df["antecedents"] == frozenset([top_pure["antecedent"]]))
        & (rules_df["consequents"] == frozenset([top_pure["consequent"]]))
    ]
    assert not match.empty, "Aturan teratas tidak ditemukan di mlxtend!"
    lift_diff = abs(float(match.iloc[0]["lift"]) - top_pure["lift"])
    assert lift_diff < 1e-5, f"Selisih lift terlalu besar: {lift_diff}"
    print(f"[CROSS-CHECK OK] Paritas mlxtend terverifikasi (selisih lift: {lift_diff:.8f})")


def main() -> None:
    FIXTURES_DIR.mkdir(parents=True, exist_ok=True)

    sep_csv = DATA_DIR / "transaksi_september_2026.csv"
    okt_csv = DATA_DIR / "transaksi_oktober_2026.csv"

    sep_summary = analyze_period(sep_csv, "September 2026")
    okt_summary = analyze_period(okt_csv, "Oktober 2026")
    comparison = compute_comparison(sep_summary, okt_summary)

    (FIXTURES_DIR / "september_2026_summary.json").write_text(
        json.dumps(sep_summary, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    (FIXTURES_DIR / "oktober_2026_summary.json").write_text(
        json.dumps(okt_summary, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    (FIXTURES_DIR / "comparison_sep_okt_2026.json").write_text(
        json.dumps(comparison, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    for s in (sep_summary, okt_summary):
        kpi = s["kpi"]
        c = s["cleaning"]
        top_b = s["bundling"]["strengthen"][0] if s["bundling"]["strengthen"] else None
        qw = s["timePattern"]["quietWindow"]
        print(f"\n=== {s['periodLabel']} ===")
        print(f"Cleaning : valid={c['validRows']}, skip={c['skippedRows']}, fillDown={c['fillDownRows']}")
        print(
            f"KPI      : Omzet=Rp {kpi['totalRevenue']:,.0f} | Struk={kpi['totalReceipts']} | "
            f"Avg=Rp {kpi['averageBasketValue']:,.0f} | Item/Struk={kpi['averageItemsPerReceipt']}"
        )
        print(f"Jam Sepi : {qw['label'] if qw else '-'} | Jam Puncak: {s['timePattern']['peakHour']:02d}:00")
        if top_b:
            print(
                f"Top MBA  : {top_b['antecedent']} + {top_b['consequent']} "
                f"(Lift {top_b['lift']:.2f}x, Conf {top_b['confidence']*100:.1f}%, Promo Rp {top_b['promoPrice']:,})"
            )
        if s["bundling"]["rescue"]:
            r0 = s["bundling"]["rescue"][0]
            print(f"Rescue #1: {r0['anchorItem']} + {r0['slowItem']} ({r0['slowQuadrant']}, Promo Rp {r0['promoPrice']:,})")

    print("\n=== Perbandingan Sep -> Okt 2026 ===")
    d = comparison["deltas"]
    print(
        f"Omzet: {d['totalRevenuePct']:+.2f}% | Struk: {d['totalReceiptsPct']:+.2f}% | "
        f"Rata-rata Struk: {d['averageBasketValuePct']:+.2f}% | Item/Struk: {d['averageItemsPerReceiptDiff']:+.2f}"
    )

    optional_mlxtend_crosscheck(okt_csv, okt_summary)
    print(f"\n[OK] Fixture JSON tersimpan di {FIXTURES_DIR}")


if __name__ == "__main__":
    main()
