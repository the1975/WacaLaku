import { ReceiptText } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 sm:gap-2 select-none", className)}>
      <span
        className={cn(
          "flex items-center justify-center rounded-xl border border-slate-200/80 bg-white text-graphite shadow-sm",
          compact ? "h-7 w-7" : "h-7 w-7 sm:h-8 sm:w-8"
        )}
      >
        <ReceiptText className={compact ? "h-3.5 w-3.5" : "h-3.5 w-3.5 sm:h-4 sm:w-4"} strokeWidth={2} />
      </span>
      <span
        className={cn(
          "font-bold tracking-tight text-[#181C24]",
          compact ? "text-[15px]" : "text-base sm:text-lg"
        )}
      >
        WacaLaku
      </span>
    </span>
  );
}
