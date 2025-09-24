"use client"

import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { StatusBadge } from "@/components/ui/status-badge"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Search, Filter, Eye, MoreHorizontal, MessageSquare, Loader2 } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import Link from "next/link"

interface Department {
  id: string
  name: string
  description: string
  contact_email: string
  sla_days: number
}

interface ApiComplaint {
  complaint_id: string
  description: string
  status: string
  priority?: string
  created_at: string
  citizen_name?: string
  location?: { address?: string } | string
}

interface DepartmentComplaintsProps {
  departmentId: string
  department: Department
}

export function DepartmentComplaints({ departmentId }: DepartmentComplaintsProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [priorityFilter, setPriorityFilter] = useState("all")
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [complaints, setComplaints] = useState<ApiComplaint[]>([])

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const { data } = await api.get<ApiComplaint[]>(`/api/departments/${departmentId}/complaints`)
        setComplaints(data)
      } catch (e: any) {
        toast({ title: "Failed to load complaints", description: e?.message || "Please try again.", variant: "destructive" })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [departmentId, toast])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getPriorityVariant = (priority?: string) => {
    switch ((priority || "normal").toLowerCase()) {
      case "high":
        return "destructive" as const
      case "low":
        return "outline" as const
      default:
        return "secondary" as const
    }
  }

  const updateComplaintStatus = async (complaintId: string, newStatus: string) => {
    try {
      await api.patch(`/api/complaints/${complaintId}/status`, { status: newStatus })

      setComplaints((prev) => prev.map((c) => (c.complaint_id === complaintId ? { ...c, status: newStatus } : c)))
      toast({ title: "Status updated", description: `Complaint ${complaintId} status changed to ${newStatus}.` })
    } catch (error) {
      toast({ title: "Update failed", description: "Please try again.", variant: "destructive" })
    }
  }

  const filteredComplaints = complaints.filter((complaint) => {
    const matchesSearch =
      (complaint.description || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      complaint.complaint_id.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === "all" || complaint.status === statusFilter
    const matchesPriority = priorityFilter === "all" || (complaint.priority || "Normal") === priorityFilter

    return matchesSearch && matchesStatus && matchesPriority
  })

  const statusCounts = {
    total: complaints.length,
    pending: complaints.filter((c) => c.status === "Pending").length,
    inProgress: complaints.filter((c) => c.status === "In Progress").length,
    closed: complaints.filter((c) => c.status === "Closed" || c.status === "Resolved").length,
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{statusCounts.total}</div>
            <p className="text-sm text-muted-foreground">Total Complaints</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-warning">{statusCounts.pending}</div>
            <p className="text-sm text-muted-foreground">Pending</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-primary">{statusCounts.inProgress}</div>
            <p className="text-sm text-muted-foreground">In Progress</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-success">{statusCounts.closed}</div>
            <p className="text-sm text-muted-foreground">Resolved</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filter Complaints
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search complaints..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Closed">Closed</SelectItem>
                  <SelectItem value="Resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Priority</label>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Normal">Normal</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Department Complaints</CardTitle>
              <CardDescription>
                {loading ? (
                  <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</span>
                ) : (
                  <>Showing {filteredComplaints.length} of {complaints.length} complaints</>
                )}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredComplaints.map((complaint) => (
              <Card key={complaint.complaint_id} className="border-l-4 border-l-primary">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-mono text-sm text-muted-foreground">{complaint.complaint_id}</span>
                        <StatusBadge status={complaint.status} />
                        <Badge variant={getPriorityVariant(complaint.priority)}>{complaint.priority || "Normal"}</Badge>
                      </div>
                      <h3 className="font-medium mb-2 text-pretty">{complaint.description}</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
                        <div>
                          <span className="font-medium">Submitted by:</span> {complaint.citizen_name || "Anonymous"}
                        </div>
                        <div>
                          <span className="font-medium">Location:</span> {typeof complaint.location === "string" ? complaint.location : complaint.location?.address || "—"}
                        </div>
                        <div>
                          <span className="font-medium">Created:</span> {formatDate(complaint.created_at)}
                        </div>
                      </div>
                    </div>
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
                          <DropdownMenuItem onClick={() => updateComplaintStatus(complaint.complaint_id, "In Progress")}>
                            Mark In Progress
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => updateComplaintStatus(complaint.complaint_id, "Closed")}>
                            Mark Resolved
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <MessageSquare className="h-4 w-4 mr-2" />
                            Add Note
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {!loading && filteredComplaints.length === 0 && (
              <div className="text-center py-8">
                <Search className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-2">No complaints found</h3>
                <p className="text-muted-foreground">Try adjusting your search or filter criteria.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
