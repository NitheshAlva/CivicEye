"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { EnhancedLocationSelector } from "@/components/ui/enhanced-location-selector"
import { useToast } from "@/hooks/use-toast"
import { MapPin, Send } from "lucide-react"
import { api } from "@/lib/api"

interface LocationData {
  address: string
  lat: number
  lng: number
}

export function QuickComplaintForm() {
  const [description, setDescription] = useState("")
  const [location, setLocation] = useState<LocationData | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!description.trim()) {
      toast({
        title: "Description required",
        description: "Please describe the issue you want to report.",
        variant: "destructive",
      })
      return
    }

    if (!location) {
      toast({
        title: "Location required",
        description: "Please select a location for the issue.",
        variant: "destructive",
      })
      return
    }

    // Validate location has valid coordinates
    if (!location.lat || !location.lng || location.lat === null || location.lng === null || isNaN(location.lat) || isNaN(location.lng)) {
      toast({
        title: "Invalid location",
        description: "Please select a valid location with coordinates.",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      console.log("Quick complaint location data:", location)
      const { data: result } = await api.post("/api/complaints", {
        description: description.trim(),
        location: {
          address: location.address,
          lat: location.lat,
          lng: location.lng,
        },
        // Send coordinates at root level as primary format
        latitude: location.lat,
        longitude: location.lng,
        citizen_name: "Anonymous",
        contact_info: {},
      })

      toast({
        title: "Complaint submitted successfully!",
        description: `Your complaint ID is ${result.complaint_id}`,
      })
      router.push(`/complaint/${result.complaint_id}`)
    } catch (error) {
      toast({
        title: "Submission failed",
        description: "Please try again or use the detailed form.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Quick Complaint Form
        </CardTitle>
        <CardDescription>Submit a quick report. No account required.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="description" className="block text-sm font-medium mb-2">
              Describe the issue *
            </label>
            <Textarea
              id="description"
              placeholder="Describe the issue you want to report (e.g., 'Pothole on Main Street near the library')"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              maxLength={1000}
              className="resize-none"
            />
            <div className="text-xs text-muted-foreground mt-1">{description.length}/1000 characters</div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Location *</label>
            <EnhancedLocationSelector onLocationSelect={setLocation} />
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? (
                "Submitting..."
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Submit Complaint
                </>
              )}
            </Button>
            <Button type="button" variant="outline" asChild className="flex-1 bg-transparent">
              <a href="/complaint/new">Use Detailed Form</a>
            </Button>
          </div>

          <div className="text-xs text-muted-foreground">
            By submitting, you agree to our terms of service. For detailed reports with photos and attachments, use the{" "}
            <a href="/complaint/new" className="text-primary hover:underline">
              full complaint form
            </a>
            .
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
