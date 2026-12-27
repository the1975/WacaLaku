"use client";

import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          className:
            "rounded-xl border border-slate-200/80 bg-white/90 backdrop-blur-md text-[#181C24] shadow-bento",
        }}
      />
    </MotionConfig>
  );
}
