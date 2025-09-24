"use client"

import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"

interface AdminStatsResponse {
  total_complaints: number
  by_status: Record<string, number>
  by_department: Record<string, number>
}

const STATUS_COLORS: Record<string, string> = {
  Pending: "#f59e0b",
  "In Progress": "#3b82f6",
  Assigned: "#8b5cf6",
  Closed: "#10b981",
  Resolved: "#10b981",
}

export function AdminCharts() {
  const [stats, setStats] = useState<AdminStatsResponse | null>(null)

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get<AdminStatsResponse>("/api/admin/stats")
        setStats(data)
      } catch {
        setStats({ total_complaints: 0, by_status: {}, by_department: {} })
      }
    }
    load()
  }, [])

  const statusData = Object.entries(stats?.by_status || {}).map(([name, value]) => ({ name, value, color: STATUS_COLORS[name] || "#94a3b8" }))
  const departmentData = Object.entries(stats?.by_department || {}).map(([name, complaints]) => ({ name, complaints }))

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Complaints by Status</CardTitle>
          <CardDescription>Current distribution of complaint statuses</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 mt-4">
            {statusData.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-sm text-muted-foreground">
                  {item.name} ({item.value})
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Complaints by Department</CardTitle>
          <CardDescription>Workload distribution across departments</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={departmentData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" hide={departmentData.length > 8} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="complaints" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
