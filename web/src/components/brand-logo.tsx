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
      <svg
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={cn(
          "shrink-0 rounded-[9px] shadow-sm ring-1 ring-slate-900/10",
          compact ? "h-7 w-7" : "h-8 w-8"
        )}
      >
        <rect width="32" height="32" rx="9" fill="#1F242D" />
        <path
          d="M10.5 5.5H21.5C23.43 5.5 25 7.07 25 9V24.4C25 25.8 23.8 26.5 22.4 26.5C21.1 26.5 20.3 25.3 19 25.3C17.7 25.3 17.3 26.5 16 26.5C14.7 26.5 14.3 25.3 13 25.3C11.7 25.3 10.9 26.5 9.6 26.5C8.2 26.5 7 25.8 7 24.4V9C7 7.07 8.57 5.5 10.5 5.5Z"
          fill="#FFFFFF"
        />
        <rect x="9.5" y="12.5" width="3" height="6" rx="1.5" fill="#1F242D" />
        <rect x="19.5" y="10.2" width="3" height="8.3" rx="1.5" fill="#1F242D" />
        <rect x="14.5" y="16" width="3" height="5.5" rx="1.5" fill="#5B52F0" />
        <rect
          x="15.15"
          y="16.65"
          width="1.7"
          height="0.9"
          rx="0.45"
          fill="#A5B4FC"
          fillOpacity="0.9"
        />
      </svg>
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
