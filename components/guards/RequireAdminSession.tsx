"use client";

import { ReactNode } from "react";
import { useSession } from "@/hooks/useSession";
import { useAuth } from "@/contexts/AuthContext";

export function RequireAdminSession({ children }: { children: ReactNode }) {
  const { isLoading } = useSession(true);
  const { can } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  if (!can("admin.read")) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-muted-foreground">
        You do not have permission to access this area.
      </div>
    );
  }

  return <>{children}</>;
}

