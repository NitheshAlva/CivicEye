"use client"

import { useState, useEffect } from "react"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { StatusBadge } from "@/components/ui/status-badge"
import { Search, Filter, FileText, Download, Loader2 } from "lucide-react"
import Link from "next/link"

interface Complaint {
  complaint_id: string
  description: string
  status: string
  category?: string
  created_at: string
  assigned_dept?: string
  priority?: string
}

export function MyComplaintsList() {
  const [complaints, setComplaints] = useState<Complaint[]>([])
  const [filteredComplaints, setFilteredComplaints] = useState<Complaint[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchComplaints = async () => {
      setLoading(true)
      setError(null)
      try {
        const { data } = await api.get("/api/users/me/complaints")
        setComplaints(data.complaints || [])
        setFilteredComplaints(data.complaints || [])
      } catch (e: any) {
        setError(e?.message || "Failed to load complaints")
      } finally {
        setLoading(false)
      }
    }
    fetchComplaints()
  }, [])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getPriorityColor = (priority?: string) => {
    switch ((priority || "normal").toLowerCase()) {
      case "high":
        return "text-destructive"
      case "normal":
        return "text-foreground"
      case "low":
        return "text-muted-foreground"
      default:
        return "text-foreground"
    }
  }

  // Filter complaints based on search and filters
  useEffect(() => {
    let filtered = complaints

    if (searchQuery) {
      filtered = filtered.filter(
        (complaint) =>
          (complaint.description || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
          complaint.complaint_id.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((complaint) => complaint.status === statusFilter)
    }

    // category filtering removed (API does not provide category)

    setFilteredComplaints(filtered)
  }, [complaints, searchQuery, statusFilter, categoryFilter])

  const statuses = ["all", "Pending", "Assigned", "In Progress", "Resolved", "Closed"]
  const categories: string[] = ["all"]

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="text-center">
          <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Loading your complaints…</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="text-center py-8">
          <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">Could not load complaints</h3>
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button asChild>
            <a href="/complaint/new">Report New Issue</a>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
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
                  {statuses.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status === "all" ? "All Statuses" : status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Category</label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category === "all" ? "All Categories" : category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Showing {filteredComplaints.length} of {complaints.length} complaints
        </p>
        
      </div>

      <div className="space-y-4">
        {filteredComplaints.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">No complaints found</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery || statusFilter !== "all" || categoryFilter !== "all"
                  ? "Try adjusting your filters to see more results."
                  : "You haven't submitted any complaints yet."}
              </p>
              <Button asChild>
                <Link href="/complaint/new">Report New Issue</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          filteredComplaints.map((complaint) => (
            <Card key={complaint.complaint_id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-sm font-mono text-muted-foreground">{complaint.complaint_id}</span>
                      <StatusBadge status={complaint.status} />
                      {complaint.priority && (
                        <span className={`text-xs font-medium ${getPriorityColor(complaint.priority)}`}>
                          {complaint.priority}
                        </span>
                      )}
                    </div>
                    <h3 className="font-medium mb-2 text-pretty">{complaint.description}</h3>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      {complaint.category && <span>{complaint.category}</span>}
                      <span>{formatDate(complaint.created_at)}</span>
                      {complaint.assigned_dept && <span>{complaint.assigned_dept}</span>}
                    </div>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/complaint/${complaint.complaint_id}`}>View Details</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
