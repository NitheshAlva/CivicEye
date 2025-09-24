"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Building2, Eye, Check, Loader2 } from "lucide-react"
import Link from "next/link"

interface ComplaintItem {
  complaint_id: string
  description: string
  priority?: string
  created_at: string
  citizen_name?: string
  location?: { address?: string } | string
}

interface DepartmentItem { id: string; name: string }

export function UncategorizedComplaints() {
  const [assignments, setAssignments] = useState<Record<string, string>>({})
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [complaints, setComplaints] = useState<ComplaintItem[]>([])
  const [departments, setDepartments] = useState<DepartmentItem[]>([])

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [{ data: cData }, { data: dData }] = await Promise.all([
          api.get<ComplaintItem[]>("/api/departments/uncategorized/complaints"),
          api.get<DepartmentItem[]>("/api/departments"),
        ])
        setComplaints(cData)
        setDepartments(dData)
      } catch (e: any) {
        toast({ title: "Failed to load data", description: e?.message || "Please try again.", variant: "destructive" })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [toast])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
  }

  const getPriorityColor = (priority?: string) => {
    switch ((priority || "normal").toLowerCase()) {
      case "high":
        return "destructive"
      case "low":
        return "outline"
      default:
        return "secondary"
    }
  }

  const handleAssignment = (complaintId: string, departmentId: string) => {
    setAssignments((prev) => ({ ...prev, [complaintId]: departmentId }))
  }

  const assignComplaint = async (complaintId: string) => {
    const departmentId = assignments[complaintId]
    if (!departmentId) {
      toast({ title: "Department required", description: "Please select a department before assigning.", variant: "destructive" })
      return
    }

    try {
      await api.patch(`/api/complaints/${complaintId}/reassign`, { dept_id: departmentId })

      setComplaints((prev) => prev.filter((c) => c.complaint_id !== complaintId))
      setAssignments((prev) => {
        const updated = { ...prev }
        delete updated[complaintId]
        return updated
      })
      toast({ title: "Complaint assigned", description: `Complaint ${complaintId} has been assigned.` })
    } catch (error) {
      toast({ title: "Assignment failed", description: "Please try again.", variant: "destructive" })
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Uncategorized Complaints {loading ? "" : `(${complaints.length})`}
          </CardTitle>
          <CardDescription>Review and assign these complaints to the appropriate departments.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Loading…</p>
            </div>
          ) : (
            <div className="space-y-4">
              {complaints.map((complaint) => (
                <Card key={complaint.complaint_id} className="border-l-4 border-l-warning">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-mono text-sm text-muted-foreground">{complaint.complaint_id}</span>
                          <Badge variant={getPriorityColor(complaint.priority)}>{complaint.priority || "Normal"}</Badge>
                        </div>
                        <h3 className="font-medium mb-2 text-pretty">{complaint.description}</h3>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>by {complaint.citizen_name || "Anonymous"}</span>
                          <span>{typeof complaint.location === "string" ? complaint.location : complaint.location?.address || "—"}</span>
                          <span>{formatDate(complaint.created_at)}</span>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/complaint/${complaint.complaint_id}`}>
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex-1">
                        <label className="block text-sm font-medium mb-2">Assign to Department</label>
                        <Select value={assignments[complaint.complaint_id] || ""} onValueChange={(value) => handleAssignment(complaint.complaint_id, value)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select department..." />
                          </SelectTrigger>
                          <SelectContent>
                            {departments.map((dept) => (
                              <SelectItem key={dept.id} value={dept.id}>
                                {dept.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <Button onClick={() => assignComplaint(complaint.complaint_id)} disabled={!assignments[complaint.complaint_id]} className="mt-6">
                        <Check className="h-4 w-4 mr-2" />
                        Assign
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {complaints.length === 0 && (
                <div className="text-center py-8">
                  <Building2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-medium mb-2">All caught up!</h3>
                  <p className="text-muted-foreground">No uncategorized complaints at the moment.</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
