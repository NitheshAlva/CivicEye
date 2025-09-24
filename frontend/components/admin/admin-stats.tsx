"use client"

import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FileText, Clock, CheckCircle, TrendingUp, Loader2 } from "lucide-react"

interface AdminStatsResponse {
  total_complaints: number
  by_status: Record<string, number>
  by_department: Record<string, number>
}

export function AdminStats() {
  const [stats, setStats] = useState<AdminStatsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const { data } = await api.get<AdminStatsResponse>("/api/admin/stats")
        setStats(data)
      } catch (e: any) {
        setError(e?.message || "Failed to fetch stats")
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    )
  }

  if (error || !stats) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Complaints</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">—</div>
            <p className="text-xs text-muted-foreground">{error || "No data"}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const total = stats.total_complaints
  const pending = stats.by_status["Pending"] || 0
  const inProgress = stats.by_status["In Progress"] || stats.by_status["InProgress"] || 0
  const closed = stats.by_status["Closed"] || stats.by_status["Resolved"] || 0
  const resolutionRate = total ? Math.round((closed / total) * 100) : 0

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Complaints</CardTitle>
          <FileText className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{total}</div>
          <p className="text-xs text-muted-foreground">Across all departments</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Active Cases</CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{pending + inProgress}</div>
          <p className="text-xs text-muted-foreground">
            {pending} pending, {inProgress} in progress
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Resolution Rate</CardTitle>
          <CheckCircle className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{resolutionRate}%</div>
          <p className="text-xs text-muted-foreground">Closed vs total</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Top Department</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          {Object.keys(stats.by_department).length ? (
            <div className="text-sm">
              {Object.entries(stats.by_department)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 1)
                .map(([name, count]) => (
                  <div key={name} className="text-2xl font-bold">
                    {name} <span className="text-sm text-muted-foreground">({count})</span>
                  </div>
                ))}
            </div>
          ) : (
            <div className="text-2xl font-bold">—</div>
          )}
          <p className="text-xs text-muted-foreground">Most complaints</p>
        </CardContent>
      </Card>
    </div>
  )
}
