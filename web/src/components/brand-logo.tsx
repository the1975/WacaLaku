import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-xl bg-graphite shadow-sm ring-1 ring-slate-900/10",
          compact ? "h-7 w-7" : "h-8 w-8"
        )}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={compact ? "h-4 w-4" : "h-5 w-5"}
        >
          <path
            d="M5.5 9.5L10.2 22.5L16 12L21.8 22.5L26.5 9.5"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="26.5" cy="9.5" r="2.6" fill="#818CF8" />
        </svg>
      </span>
      <span
        className={cn(
          "font-bold tracking-tight text-[#181C24]",
          compact ? "text-[15px]" : "text-base sm:text-lg"
        )}
      >
        Waca<span className="text-brand">Laku</span>
      </span>
    </span>
  );
}
