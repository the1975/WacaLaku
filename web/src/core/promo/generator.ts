export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? "-" : "";
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}Rp ${digits}`;
}

export function calculatePromoPrice(normalPrice: number, discountPct: number): number {
  const clamped = Math.min(Math.max(discountPct, 0), 90);
  return Math.round(normalPrice * (1 - clamped / 100));
}

export function generatePromoCopy(params: {
  itemA: string;
  itemB: string;
  normalPrice: number;
  discountPct: number;
  quietWindowLabel?: string | null;
}): string {
  const promoPrice = calculatePromoPrice(params.normalPrice, params.discountPct);
  const windowText = params.quietWindowLabel
    ? ` khusus jam ${params.quietWindowLabel}`
    : "";

  return `Promo Paket Hemat${windowText}! Nikmati ${params.itemA} + ${params.itemB} cuma ${formatRupiah(
    promoPrice
  )} (hemat ${params.discountPct}% dari ${formatRupiah(params.normalPrice)}).`;
}
