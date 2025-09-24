"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { Search, FileText } from "lucide-react"
import { api } from "@/lib/api"

export function TrackComplaintForm() {
  const [complaintId, setComplaintId] = useState("")
  const [isSearching, setIsSearching] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!complaintId.trim()) {
      toast({
        title: "Complaint ID required",
        description: "Please enter a complaint ID to track.",
        variant: "destructive",
      })
      return
    }

    setIsSearching(true)

    try {
      // Check if complaint exists
      await api.get(`/api/complaints/${complaintId.trim()}`)
      router.push(`/complaint/${complaintId.trim()}`)
    } catch (error: any) {
      if (error?.response?.status === 404) {
        toast({
          title: "Complaint not found",
          description: "Please check the complaint ID and try again.",
          variant: "destructive",
        })
      } else {
        toast({
          title: "Search failed",
          description: "Please try again later.",
          variant: "destructive",
        })
      }
    } finally {
      setIsSearching(false)
    }
  }

  return (
    <Card className="mb-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="h-5 w-5" />
          Track Complaint
        </CardTitle>
        <CardDescription>Enter your complaint ID to view the current status and progress.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="complaintId" className="block text-sm font-medium mb-2">
              Complaint ID
            </label>
            <Input
              id="complaintId"
              placeholder="e.g., c20250120_abc123"
              value={complaintId}
              onChange={(e) => setComplaintId(e.target.value)}
              className="font-mono"
            />
            <p className="text-xs text-muted-foreground mt-1">
              The complaint ID was provided when you submitted your complaint.
            </p>
          </div>

          <Button type="submit" disabled={isSearching} className="w-full">
            {isSearching ? (
              "Searching..."
            ) : (
              <>
                <FileText className="h-4 w-4 mr-2" />
                Track Complaint
              </>
            )}
          </Button>
        </form>

        <div className="mt-6 p-4 bg-muted/50 rounded-lg">
          <h4 className="font-medium mb-2">Don't have your complaint ID?</h4>
          <p className="text-sm text-muted-foreground mb-3">
            If you created an account, you can view all your complaints in your dashboard.
          </p>
          <Button variant="outline" size="sm" asChild>
            <a href="/my-complaints">View My Complaints</a>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
