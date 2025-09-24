import { AdminHeader } from "@/components/admin/admin-header"
import { AdminGuard } from "@/components/admin/admin-guard"
import { CreateDepartmentForm } from "@/components/admin/create-department-form"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function NewDepartmentPage() {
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
            <h1 className="text-3xl font-bold mb-2">Create New Department</h1>
            <p className="text-muted-foreground">Add a new department to handle specific types of complaints.</p>
          </div>

          <div className="max-w-2xl">
            <CreateDepartmentForm />
          </div>
        </main>
      </div>
    </AdminGuard>
  )
}
