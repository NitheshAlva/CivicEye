import { AdminHeader } from "@/components/admin/admin-header"
import { AdminGuard } from "@/components/admin/admin-guard"
import { EditDepartmentForm } from "@/components/admin/edit-department-form"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

interface EditDepartmentPageProps {
  params: {
    id: string
  }
}

async function getDepartments() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE ?? ""}/api/departments`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  })
  if (!res.ok) throw new Error("Failed to load departments")
  return (await res.json()) as any[]
}

export default async function EditDepartmentPage({ params }: EditDepartmentPageProps) {
  let department: any | undefined
  try {
    const list = await getDepartments()
    department = list.find((d) => d.id === params.id)
  } catch {
    // fallthrough
  }

  if (!department) {
    notFound()
  }

  return (
    <AdminGuard>
      <div className="min-h-screen bg-muted/30">
        <AdminHeader />

        <main className="container mx-auto px-4 py-8">
          <div className="mb-8">
            <Button variant="ghost" asChild className="mb-4">
              <Link href="/admin/departments" className="flex items-center gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Departments
              </Link>
            </Button>
            <h1 className="text-3xl font-bold mb-2">Edit Department</h1>
            <p className="text-muted-foreground">Update department information and settings.</p>
          </div>

          <div className="max-w-2xl">
            <EditDepartmentForm department={{
              id: department.id,
              name: department.name,
              description: department.description || "",
              keywords: department.keywords || [],
              contact_email: department.contact_email || "",
              contact_phone: department.contact_phone || "",
              sla_days: department.sla_days || 7,
              is_active: (department.status || "Active") === "Active",
              created_at: department.created_at || new Date().toISOString(),
            }} />
          </div>
        </main>
      </div>
    </AdminGuard>
  )
}
