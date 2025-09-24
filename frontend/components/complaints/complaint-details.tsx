"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/ui/status-badge"
import { Timeline } from "@/components/ui/timeline"
import { AttachmentGallery } from "@/components/ui/attachment-gallery"
import { MapPin, Calendar, User, Phone, Mail, Building2, AlertCircle } from "lucide-react"

interface ComplaintData {
  complaint_id: string
  status: string
  description: string
  location: {
    address: string
    lat: number
    lng: number
  }
  assigned_dept?: string
  // removed: priority and category (not provided by backend)
  created_at: string
  updated_at: string
  citizen_name?: string
  contact_info?: {
    email?: string
    phone?: string
  }
  history: Array<{
    status: string
    timestamp: string
    note: string
  }>
  attachments?: string[]
}

interface ComplaintDetailsProps {
  complaint: ComplaintData
}

export function ComplaintDetails({ complaint }: ComplaintDetailsProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  // priority visuals removed

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="inline-flex items-center gap-2 bg-muted px-3 py-1 rounded-full text-sm font-mono mb-4">
          <AlertCircle className="h-4 w-4" />
          {complaint.complaint_id}
        </div>
        <h1 className="text-3xl font-bold mb-2">Complaint Details</h1>
        <div className="flex items-center justify-center gap-4">
          <StatusBadge status={complaint.status} />
        </div>
      </div>

      {/* Status Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Progress Timeline</CardTitle>
          <CardDescription>Track the progress of your complaint from submission to resolution.</CardDescription>
        </CardHeader>
        <CardContent>
          <Timeline items={complaint.history} />
        </CardContent>
      </Card>

      {/* Complaint Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Complaint Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">Description</h4>
              <p className="text-sm text-muted-foreground">{complaint.description}</p>
            </div>

            {/* Category and Priority removed */}

            <div>
              <h4 className="font-medium mb-2 flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Location
              </h4>
              <p className="text-sm text-muted-foreground">{complaint.location.address}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium mb-1 flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Submitted
                </h4>
                <p className="text-sm text-muted-foreground">{formatDate(complaint.created_at)}</p>
              </div>
              <div>
                <h4 className="font-medium mb-1">Last Updated</h4>
                <p className="text-sm text-muted-foreground">{formatDate(complaint.updated_at)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Assignment & Contact</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {complaint.assigned_dept && (
              <div>
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  Assigned Department
                </h4>
                <p className="text-sm text-muted-foreground">{complaint.assigned_dept}</p>
                <Button variant="outline" size="sm" className="mt-2 bg-transparent">
                  Contact Department
                </Button>
              </div>
            )}

            {complaint.citizen_name && (
              <div>
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Submitted By
                </h4>
                <p className="text-sm text-muted-foreground">{complaint.citizen_name}</p>
              </div>
            )}

            {complaint.contact_info && (
              <div className="space-y-2">
                {complaint.contact_info.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">{complaint.contact_info.email}</span>
                  </div>
                )}
                {complaint.contact_info.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">{complaint.contact_info.phone}</span>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Attachments */}
      {complaint.attachments && complaint.attachments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Attachments</CardTitle>
            <CardDescription>Photos and documents related to this complaint.</CardDescription>
          </CardHeader>
          <CardContent>
            <AttachmentGallery attachments={complaint.attachments} />
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Button variant="outline" asChild>
          <a href="/complaint/new">Report Another Issue</a>
        </Button>
        <Button variant="outline" asChild>
          <a href="/track">Track Another Complaint</a>
        </Button>
      </div>
    </div>
  )
}
