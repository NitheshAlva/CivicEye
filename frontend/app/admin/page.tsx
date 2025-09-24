import { AdminHeader } from "@/components/admin/admin-header"
import { AdminGuard } from "@/components/admin/admin-guard"
import { AdminStats } from "@/components/admin/admin-stats"
import { AdminCharts } from "@/components/admin/admin-charts"
import { RecentComplaintsTable } from "@/components/admin/recent-complaints-table"
import { QuickActions } from "@/components/admin/quick-actions"
import { DepartmentCards } from "@/components/admin/department-cards"

export default function AdminDashboard() {
  return (
    <AdminGuard>
      <div className="min-h-screen bg-muted/30">
        <AdminHeader />

        <main className="container mx-auto px-4 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Admin Dashboard</h1>
            <p className="text-muted-foreground">Manage complaints, departments, and monitor system performance.</p>
          </div>

          {/* Stats Overview */}
          <AdminStats />

          {/* Charts and Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <div className="lg:col-span-2">
              <AdminCharts />
            </div>
            <div>
              <QuickActions />
            </div>
          </div>

          {/* Department Cards */}
          <DepartmentCards />

          {/* Recent Complaints */}
          <RecentComplaintsTable />
        </main>
      </div>
    </AdminGuard>
  )
}
