import { AdminHeader } from "@/components/admin/admin-header"
import { AdminGuard } from "@/components/admin/admin-guard"
import { DepartmentsList } from "@/components/admin/departments-list"

export default function DepartmentsPage() {
  return (
    <AdminGuard>
      <div className="min-h-screen bg-muted/30">
        <AdminHeader />

        <main className="container mx-auto px-4 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Department Management</h1>
            <p className="text-muted-foreground">Manage city departments, their settings, and complaint assignments.</p>
          </div>

          <DepartmentsList />
        </main>
      </div>
    </AdminGuard>
  )
}
