import { AdminHeader } from "@/components/admin/admin-header"
import { AdminGuard } from "@/components/admin/admin-guard"
import { DepartmentComplaints } from "@/components/admin/department-complaints"
import { notFound } from "next/navigation"

interface DepartmentPageProps {
  params: {
    dept_id: string
  }
}

async function getDepartments() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE ?? ""}/api/departments`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  })
  if (!res.ok) throw new Error("Failed to load departments")
  return (await res.json()) as Array<{ id: string; name: string; description?: string; contact_email?: string; sla_days?: number }>
}

export default async function DepartmentPage({ params }: DepartmentPageProps) {
  let department: { id: string; name: string; description?: string; contact_email?: string; sla_days?: number } | undefined
  try {
    const list = await getDepartments()
    department = list.find((d) => d.id === params.dept_id)
  } catch {
    // fallthrough to notFound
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
            <h1 className="text-3xl font-bold mb-2">{department.name}</h1>
            <p className="text-muted-foreground mb-4">{department.description}</p>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span>SLA: {department.sla_days ?? "—"} days</span>
              <span>Contact: {department.contact_email ?? "—"}</span>
            </div>
          </div>

          <DepartmentComplaints departmentId={params.dept_id} department={{ id: department.id, name: department.name, description: department.description || "", contact_email: department.contact_email || "", sla_days: department.sla_days || 0 }} />
        </main>
      </div>
    </AdminGuard>
  )
}
