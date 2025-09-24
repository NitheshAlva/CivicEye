"use client"

import { useAuth } from "@/contexts/auth-context"
import { api } from "@/lib/api"
import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/ui/status-badge"
import { Clock, FileText, Loader2 } from "lucide-react"
import Link from "next/link"

interface ComplaintItem {
  complaint_id: string
  description: string
  status: string
  created_at: string
  assigned_dept?: string
}

export function RecentComplaints() {
  const { isLoggedIn } = useAuth()
  const [loading, setLoading] = useState(false)
  const [items, setItems] = useState<ComplaintItem[]>([])

  useEffect(() => {
    if (!isLoggedIn) return
    const load = async () => {
      setLoading(true)
      try {
        const { data } = await api.get("/api/users/me/complaints")
        const list = (data.complaints || []) as ComplaintItem[]
        list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        setItems(list.slice(0, 3))
      } catch {
        setItems([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [isLoggedIn])

  if (!isLoggedIn) {
    return null
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Recent Complaints
        </CardTitle>
        <CardDescription>Your recently submitted complaints for quick access.</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-4">
            <Loader2 className="h-4 w-4 animate-spin mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Loading…</p>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((complaint) => (
              <div key={complaint.complaint_id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-muted-foreground">{complaint.complaint_id}</span>
                    <StatusBadge status={complaint.status} />
                  </div>
                  <p className="text-sm font-medium truncate mb-1">{complaint.description}</p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>{formatDate(complaint.created_at)}</span>
                    {complaint.assigned_dept && <span>{complaint.assigned_dept}</span>}
                  </div>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/complaint/${complaint.complaint_id}`}>
                    <FileText className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 pt-4 border-t">
          <Button variant="outline" className="w-full bg-transparent" asChild>
            <Link href="/my-complaints">View All My Complaints</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
