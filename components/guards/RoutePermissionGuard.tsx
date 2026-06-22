"use client";

import { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { permissionForPath } from "@/lib/rbac";
import { getRoles } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldAlert } from "lucide-react";

const BYPASS_EMAILS = new Set(["admin@kyd.com", "super@kyd.com"]);

/** Blocks routes when JWT lacks required read permission. Test admins always pass. */
export function RoutePermissionGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, can } = useAuth();
  const required = permissionForPath(pathname || "/");

  if (!required) {
    return <>{children}</>;
  }

  const email = (user?.email || "").toLowerCase();
  const roles = getRoles();
  if (
    BYPASS_EMAILS.has(email) ||
    roles.includes("super_admin") ||
    roles.includes("admin")
  ) {
    return <>{children}</>;
  }

  if (can(required)) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-[50vh] items-center justify-center p-6">
      <Card className="max-w-md w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShieldAlert className="h-5 w-5 text-amber-500" />
            Access restricted
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>You do not have permission to view this page.</p>
          <p>
            Required: <code className="text-xs">{required}</code>
          </p>
          <p className="text-xs">
            Test accounts: admin@kyd.com / super@kyd.com (password123) have full access.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
