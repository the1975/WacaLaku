import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 select-none text-[#141519]",
        className
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={cn("shrink-0", compact ? "h-[17px] w-[17px]" : "h-[19px] w-[19px]")}
      >
        <rect x="2" y="7" width="2.2" height="10" rx="0.5" fill="currentColor" />
        <rect x="6.5" y="4" width="2.2" height="16" rx="0.5" fill="currentColor" />
        <rect x="11" y="7" width="2.2" height="12" rx="0.5" fill="currentColor" />
        <rect x="15.5" y="3" width="2.2" height="17" rx="0.5" fill="currentColor" />
        <rect x="20" y="8" width="2.2" height="8" rx="0.5" fill="currentColor" />
      </svg>
      <span
        className={cn(
          "font-bold tracking-[-0.025em] text-[#141519]",
          compact ? "text-[15px]" : "text-[16px] sm:text-[17px]"
        )}
      >
        WacaLaku
      </span>
    </span>
  );
}
