import { AdminGuard } from "@/components/admin/admin-guard"
import ComplaintMap from "@/components/admin/complaint-map"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"

export default function AdminMapPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-6">
        <div className="container mx-auto px-4">
          <AdminGuard>
            <ComplaintMap />
          </AdminGuard>
        </div>
      </main>
      <Footer />
    </div>
  )
}


