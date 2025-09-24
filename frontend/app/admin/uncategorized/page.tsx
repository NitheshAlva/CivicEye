import { AdminHeader } from "@/components/admin/admin-header"
import { AdminGuard } from "@/components/admin/admin-guard"
import { UncategorizedComplaints } from "@/components/admin/uncategorized-complaints"

export default function UncategorizedComplaintsPage() {
  return (
    <AdminGuard>
      <div className="min-h-screen bg-muted/30">
        <AdminHeader />

        <main className="container mx-auto px-4 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Uncategorized Complaints</h1>
            <p className="text-muted-foreground">Review and assign complaints that need department assignment.</p>
          </div>

          <UncategorizedComplaints />
        </main>
      </div>
    </AdminGuard>
  )
}
