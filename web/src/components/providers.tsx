"use client";

import { createContext, useContext } from "react";
import { MotionConfig } from "framer-motion";
import { SessionProvider } from "next-auth/react";
import { Toaster } from "sonner";

interface AuthConfigValue {
  authEnabled: boolean;
}

const AuthConfigContext = createContext<AuthConfigValue>({
  authEnabled: false,
});

export function useAuthConfig(): AuthConfigValue {
  return useContext(AuthConfigContext);
}

export function Providers({
  children,
  authEnabled,
}: {
  children: React.ReactNode;
  authEnabled: boolean;
}) {
  return (
    <SessionProvider refetchOnWindowFocus={false}>
      <AuthConfigContext.Provider value={{ authEnabled }}>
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
      </AuthConfigContext.Provider>
    </SessionProvider>
  );
}
