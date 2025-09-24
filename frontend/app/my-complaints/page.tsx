import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { MyComplaintsList } from "@/components/complaints/my-complaints-list"
import { AuthGuard } from "@/components/auth/auth-guard"

export default function MyComplaintsPage() {
  return (
    <AuthGuard>
      <div className="min-h-screen flex flex-col">
        <Header />

        <main className="flex-1 py-8">
          <div className="container mx-auto px-4">
            <div className="max-w-6xl mx-auto">
              <div className="mb-8">
                <h1 className="text-3xl font-bold mb-4">My Complaints</h1>
                <p className="text-muted-foreground">Track all your submitted complaints and their current status.</p>
              </div>

              <MyComplaintsList />
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </AuthGuard>
  )
}
