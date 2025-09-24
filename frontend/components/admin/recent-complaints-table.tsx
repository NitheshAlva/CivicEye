"use client"

import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/ui/status-badge"
import { Badge } from "@/components/ui/badge"
import { Eye, MoreHorizontal, Loader2 } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import Link from "next/link"

interface Department { id: string; name: string }
interface Complaint {
  complaint_id: string
  description: string
  status: string
  priority?: string
  created_at: string
  citizen_name?: string
}

export function RecentComplaintsTable() {
  const [rows, setRows] = useState<Complaint[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const { data: departments } = await api.get<Department[]>("/api/departments")

        const complaintPromises = departments.map((d) =>
          api.get(`/api/departments/${d.id}/complaints`).then((r) => r.data as any[]),
        )
        const lists = (await Promise.all(complaintPromises)) as Complaint[][]
        const merged = lists.flat().sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        setRows(merged.slice(0, 10))
      } catch {
        setRows([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
  }

  const getPriorityColor = (priority?: string) => {
    switch ((priority || "normal").toLowerCase()) {
      case "high":
        return "destructive"
      case "normal":
        return "secondary"
      case "low":
        return "outline"
      default:
        return "secondary"
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Recent Complaints</CardTitle>
            <CardDescription>Latest complaints submitted to the system</CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/complaints">View All</Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-6">
            <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Loading…</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-2 font-medium text-sm text-muted-foreground">ID</th>
                  <th className="text-left py-3 px-2 font-medium text-sm text-muted-foreground">Description</th>
                  <th className="text-left py-3 px-2 font-medium text-sm text-muted-foreground">Status</th>
                  <th className="text-left py-3 px-2 font-medium text-sm text-muted-foreground">Priority</th>
                  <th className="text-left py-3 px-2 font-medium text-sm text-muted-foreground">Submitted</th>
                  <th className="text-left py-3 px-2 font-medium text-sm text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((complaint) => (
                  <tr key={complaint.complaint_id} className="border-b hover:bg-muted/50">
                    <td className="py-3 px-2">
                      <span className="font-mono text-xs text-muted-foreground">{complaint.complaint_id}</span>
                    </td>
                    <td className="py-3 px-2">
                      <div className="max-w-xs">
                        <p className="text-sm font-medium truncate">{complaint.description}</p>
                        {complaint.citizen_name && <p className="text-xs text-muted-foreground">by {complaint.citizen_name}</p>}
                      </div>
                    </td>
                    <td className="py-3 px-2">
                      <StatusBadge status={complaint.status} />
                    </td>
                    <td className="py-3 px-2">
                      <Badge variant={getPriorityColor(complaint.priority)}>{complaint.priority || "Normal"}</Badge>
                    </td>
                    <td className="py-3 px-2">
                      <span className="text-sm text-muted-foreground">{formatDate(complaint.created_at)}</span>
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/complaint/${complaint.complaint_id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>Update Status</DropdownMenuItem>
                            <DropdownMenuItem>Reassign</DropdownMenuItem>
                            <DropdownMenuItem>Add Note</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
