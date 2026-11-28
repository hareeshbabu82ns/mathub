"use client";

import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/components/theme-provider";
import { ProfileProvider } from "@/lib/profile-context";
import { registerServiceWorker } from "@/lib/pwa";

const Splash = () => <div className="py-24 text-center text-5xl animate-bounce">🧮</div>;

/**
 * Client-side app shell. The kid UI keeps lots of state in localStorage
 * (current kid, mute, best scores, saved sudoku…), so it renders only after
 * mount — exactly like the original SPA — and the server sends a splash.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 1000 * 60 * 5, retry: 1 } },
      })
  );
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time mount gate
    setMounted(true);
    registerServiceWorker();
    const onAuth = () => queryClient.invalidateQueries({ queryKey: ["auth"] });
    window.addEventListener("mathub:auth-required", onAuth);
    return () => window.removeEventListener("mathub:auth-required", onAuth);
  }, [queryClient]);

  if (!mounted) return <Splash />;

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="mathub-ui-theme">
        <ProfileProvider>{children}</ProfileProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
