"use client";

import { AppShell } from "@/components/kid/AppShell";
import { useKid } from "@/lib/profile-context";
import { Navigate, useLocation } from "@/lib/router";

/** Sends kids to the "Who's playing?" screen until a profile is picked. */
function RequireProfile({ children }: { children: React.ReactNode }) {
  const { profile, isLoading } = useKid();
  const { pathname } = useLocation();
  if (isLoading) return <div className="py-24 text-center text-5xl animate-bounce">🧮</div>;
  if (!profile && !pathname.startsWith("/profiles") && !pathname.startsWith("/grownups"))
    return <Navigate to="/profiles" replace />;
  return <>{children}</>;
}

export default function KidLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireProfile>
      <AppShell>{children}</AppShell>
    </RequireProfile>
  );
}
