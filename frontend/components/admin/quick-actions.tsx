"use client"

import { useAuth } from "@/contexts/auth-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, AlertTriangle, Building2, FileText, Download, LogOut, MapPin } from "lucide-react"
import Link from "next/link"

export function QuickActions() {
  const { logout } = useAuth()
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
        <CardDescription>Common administrative tasks</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button variant="outline" asChild className="w-full justify-start bg-transparent">
          <Link href="/admin/map">
            <MapPin className="h-4 w-4 mr-2" />
            View Complaint Map
          </Link>
        </Button>

        <Button asChild className="w-full justify-start">
          <Link href="/admin/uncategorized">
            <AlertTriangle className="h-4 w-4 mr-2" />
            Review Uncategorized (12)
          </Link>
        </Button>

        <Button variant="outline" asChild className="w-full justify-start bg-transparent">
          <Link href="/admin/departments">
            <Building2 className="h-4 w-4 mr-2" />
            Manage Departments
          </Link>
        </Button>

        <Button variant="outline" asChild className="w-full justify-start bg-transparent">
          <Link href="/admin/departments/new">
            <Plus className="h-4 w-4 mr-2" />
            Create Department
          </Link>
        </Button>

        <Button variant="outline" className="w-full justify-start bg-transparent">
          <FileText className="h-4 w-4 mr-2" />
          Generate Report
        </Button>

        <Button variant="outline" className="w-full justify-start bg-transparent">
          <Download className="h-4 w-4 mr-2" />
          Export Data
        </Button>

        <Button variant="destructive" className="w-full justify-start" onClick={logout}>
          <LogOut className="h-4 w-4 mr-2" />
          Logout
        </Button>
      </CardContent>
    </Card>
  )
}
