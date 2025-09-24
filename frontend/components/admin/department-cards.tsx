"use client"

import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/ui/status-badge"
import { Building2, Users, ArrowRight } from "lucide-react"
import Link from "next/link"

interface DepartmentItem {
  id: string
  name: string
  description?: string
  sla_days?: number
  status?: string
}

export function DepartmentCards() {
  const [departments, setDepartments] = useState<DepartmentItem[]>([])

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get<DepartmentItem[]>("/api/departments")
        setDepartments(data)
      } catch {
        setDepartments([])
      }
    }
    load()
  }, [])

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Departments</h2>
        <Button variant="outline" asChild>
          <Link href="/admin/departments">View All</Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {departments.map((dept) => (
          <Card key={dept.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <Building2 className="h-5 w-5 text-primary" />
                <StatusBadge status={(dept.status || "Active") as any} className="text-xs" />
              </div>
              <CardTitle className="text-lg">{dept.name}</CardTitle>
              <CardDescription className="text-sm">{dept.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">SLA:</span>
                  <span className="font-medium ml-1">{dept.sla_days ?? "—"}d</span>
                </div>
                <div className="flex items-center gap-1">
                  <Users className="h-3 w-3 text-muted-foreground" />
                  <span className="font-medium">—</span>
                </div>
              </div>

              <Button variant="outline" size="sm" className="w-full bg-transparent" asChild>
                <Link href={`/admin/${dept.id}`}>
                  View Details
                  <ArrowRight className="h-3 w-3 ml-2" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
