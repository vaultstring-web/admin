import { Sidebar } from "@/components/dashboard/sidebar"
import { DashboardHeader } from "@/components/dashboard/header"
import { RequireAdminSession } from "@/components/guards/RequireAdminSession"
import { RoutePermissionGuard } from "@/components/guards/RoutePermissionGuard"
import { SessionTimeoutWarning } from "@/components/guards/SessionTimeoutWarning"

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <RequireAdminSession>
      <div className="flex h-screen">
        <Sidebar />
        <div className="flex flex-1 flex-col pl-64">
          <DashboardHeader />
          <main className="flex-1 overflow-y-auto bg-muted/30 p-4 lg:p-6">
            <RoutePermissionGuard>{children}</RoutePermissionGuard>
          </main>
        </div>
      </div>
      <SessionTimeoutWarning />
    </RequireAdminSession>
  )
}

