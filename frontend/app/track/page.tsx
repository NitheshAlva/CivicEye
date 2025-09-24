import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { TrackComplaintForm } from "@/components/forms/track-complaint-form"
import { RecentComplaints } from "@/components/complaints/recent-complaints"

export default function TrackPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold mb-4">Track Your Complaint</h1>
              <p className="text-muted-foreground">
                Enter your complaint ID to check the current status and progress of your report.
              </p>
            </div>

            <TrackComplaintForm />
            <RecentComplaints />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
