import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { FullComplaintForm } from "@/components/forms/full-complaint-form"

export default function NewComplaintPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold mb-4">Report an Issue</h1>
              <p className="text-muted-foreground">
                Provide detailed information about the issue to help us resolve it quickly and effectively.
              </p>
            </div>

            <FullComplaintForm />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
