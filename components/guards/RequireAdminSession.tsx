"use client";

import { ReactNode } from "react";
import { useSession } from "@/hooks/useSession";
import { useAuth } from "@/contexts/AuthContext";

/** Ensures an authenticated admin session — granular RBAC is handled per-route. */
export function RequireAdminSession({ children }: { children: ReactNode }) {
  const { isLoading } = useSession(true);
  const { isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  return <>{children}</>;
}
