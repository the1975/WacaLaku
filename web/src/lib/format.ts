const MONTH_NAMES = [
  "januari",
  "februari",
  "maret",
  "april",
  "mei",
  "juni",
  "juli",
  "agustus",
  "september",
  "oktober",
  "november",
  "desember",
] as const;

const MONTH_ALIASES: Record<string, string> = {
  jan: "Januari",
  feb: "Februari",
  mar: "Maret",
  apr: "April",
  mei: "Mei",
  may: "Mei",
  jun: "Juni",
  jul: "Juli",
  agu: "Agustus",
  agt: "Agustus",
  aug: "Agustus",
  sep: "September",
  sept: "September",
  okt: "Oktober",
  oct: "Oktober",
  nov: "November",
  des: "Desember",
  dec: "Desember",
};

export function formatCompactRupiah(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";

  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1).replace(".", ",")} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace(".", ",")} Jt`;
  }
  const rounded = Math.round(abs);
  return `${sign}Rp ${String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

export function formatNumberId(value: number, maxDecimals = 0): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

export function formatSignedPercent(value: number, decimals = 1): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(decimals).replace(".", ",")}%`;
}

export function formatSignedDiff(value: number, decimals = 1): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(decimals).replace(".", ",")}`;
}

export function inferPeriodLabel(fileName: string): string {
  const clean = fileName
    .replace(/\.(csv|xlsx|xls)$/i, "")
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  const yearMatch = /\b(20\d{2})\b/.exec(clean);
  const year = yearMatch ? yearMatch[1] : String(new Date().getFullYear());

  for (const month of MONTH_NAMES) {
    if (clean.includes(month)) {
      const cap = month.charAt(0).toUpperCase() + month.slice(1);
      return `${cap} ${year}`;
    }
  }

  for (const [alias, full] of Object.entries(MONTH_ALIASES)) {
    if (new RegExp(`\\b${alias}\\b`).test(clean)) {
      return `${full} ${year}`;
    }
  }

  const ymMatch = /\b(20\d{2})\s(0[1-9]|1[0-2])\b/.exec(clean);
  if (ymMatch) {
    const idx = Number(ymMatch[2]) - 1;
    const cap = MONTH_NAMES[idx].charAt(0).toUpperCase() + MONTH_NAMES[idx].slice(1);
    return `${cap} ${ymMatch[1]}`;
  }

  const fallback = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(new Date());
  return fallback.charAt(0).toUpperCase() + fallback.slice(1);
}

export function formatShortRupiah(amount: number, includePrefix = true): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  const prefix = includePrefix ? "Rp " : "";

  if (abs >= 1_000_000_000) {
    return `${sign}${prefix}${(abs / 1_000_000_000).toFixed(1).replace(".", ",")} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${prefix}${(abs / 1_000_000).toFixed(1).replace(".", ",")} Jt`;
  }
  if (abs >= 10_000) {
    return `${sign}${prefix}${(abs / 1_000).toFixed(1).replace(".", ",")} Rb`;
  }
  const rounded = Math.round(abs);
  return `${sign}${prefix}${String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}
