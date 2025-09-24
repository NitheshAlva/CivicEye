"use client"

import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
import {
  Building2,
  Plus,
  Search,
  Edit,
  Trash2,
  Mail,
  Phone,
  Calendar,
  Users,
  Clock,
  MoreHorizontal,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import Link from "next/link"

interface DepartmentApi {
  id: string
  name: string
  description?: string
  keywords?: string[]
  contact_email?: string
  sla_days?: number
  status?: string
  created_at?: string
}

export function DepartmentsList() {
  const [departments, setDepartments] = useState<DepartmentApi[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const { toast } = useToast()

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get<DepartmentApi[]>("/api/departments")
        setDepartments(data)
      } catch (e: any) {
        toast({ title: "Failed to load departments", description: e?.message || "Please try again.", variant: "destructive" })
      }
    }
    load()
  }, [toast])

  const filteredDepartments = departments.filter(
    (dept) =>
      (dept.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (dept.description || "").toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const formatDate = (dateString?: string) => {
    if (!dateString) return "—"
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const toggleDepartmentStatus = async (_id: string, _isActive: boolean) => {
    toast({ title: "Not implemented", description: "Status toggle requires backend endpoint." })
  }

  const deleteDepartment = async (_id: string) => {
    toast({ title: "Not implemented", description: "Deletion requires backend endpoint." })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 justify-between">
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search departments..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <Button asChild>
          <Link href="/admin/departments/new">
            <Plus className="h-4 w-4 mr-2" />
            Create Department
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredDepartments.map((department) => (
          <Card key={department.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <Building2 className="h-6 w-6 text-primary" />
                  <div>
                    <CardTitle className="text-lg">{department.name}</CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant={department.status === "Active" ? "default" : "secondary"}>
                        {department.status || "Active"}
                      </Badge>
                      <span className="text-xs text-muted-foreground">SLA: {department.sla_days ?? "—"} days</span>
                    </div>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href={`/admin/${department.id}`}>View Complaints</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/admin/departments/${department.id}/edit`}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Department
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Department
                        </DropdownMenuItem>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Department</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{department.name}"? This action cannot be undone. All
                            associated complaints will need to be reassigned.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteDepartment(department.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <CardDescription className="text-sm">{department.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="text-sm font-medium mb-2">Keywords</h4>
                <div className="flex flex-wrap gap-1">
                  {(department.keywords || []).slice(0, 4).map((keyword) => (
                    <Badge key={keyword} variant="outline" className="text-xs">
                      {keyword}
                    </Badge>
                  ))}
                  {department.keywords && department.keywords.length > 4 && (
                    <Badge variant="outline" className="text-xs">
                      +{department.keywords.length - 4} more
                    </Badge>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="text-center">
                  <div className="font-medium">—</div>
                  <div className="text-muted-foreground text-xs">Active</div>
                </div>
                <div className="text-center">
                  <div className="font-medium flex items-center justify-center gap-1">
                    <Users className="h-3 w-3" />—
                  </div>
                  <div className="text-muted-foreground text-xs">Staff</div>
                </div>
                <div className="text-center">
                  <div className="font-medium flex items-center justify-center gap-1">
                    <Clock className="h-3 w-3" />{department.sla_days ?? "—"}d
                  </div>
                  <div className="text-muted-foreground text-xs">SLA</div>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-3 w-3" />
                  <span>{department.contact_email ?? "—"}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-3 w-3" />
                  <span>—</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  <span>Created {formatDate(department.created_at)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t">
                {/* <span className="text-sm font-medium">Department Status</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{department.status || "Active"}</span>
                  <Switch checked={(department.status || "Active") === "Active"} onCheckedChange={(checked) => toggleDepartmentStatus(department.id, checked)} />
                </div> */}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredDepartments.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <Building2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-medium mb-2">No departments found</h3>
            <p className="text-muted-foreground mb-4">
              {searchQuery ? "Try adjusting your search criteria." : "Get started by creating your first department."}
            </p>
            <Button asChild>
              <Link href="/admin/departments/new">
                <Plus className="h-4 w-4 mr-2" />
                Create Department
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
