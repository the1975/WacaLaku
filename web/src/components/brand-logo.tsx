import { ReceiptText } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-graphite shadow-sm">
        <ReceiptText className="h-4 w-4" strokeWidth={2} />
      </span>
      <span className="text-lg font-bold tracking-tight text-[#181C24]">
        WacaLaku
      </span>
    </span>
  );
}
