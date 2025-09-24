import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { ComplaintDetails } from "@/components/complaints/complaint-details"
import { notFound } from "next/navigation"

interface ComplaintPageProps {
  params: {
    id: string
  }
}

async function getComplaint(id: string) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE ?? ""}/api/complaints/${id}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    })

    if (res.status === 404) return null
    if (!res.ok) throw new Error("Failed to fetch complaint")
    const data = await res.json()
    return data
  } catch {
    return null
  }
}

export default async function ComplaintPage({ params }: ComplaintPageProps) {
  const complaint = await getComplaint(params.id)

  if (!complaint) {
    notFound()
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="container mx-auto px-4">
          <ComplaintDetails complaint={complaint} />
        </div>
      </main>

      <Footer />
    </div>
  )
}
