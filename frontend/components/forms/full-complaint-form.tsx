"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
// category/priority UI removed to match API contract
import { EnhancedLocationSelector } from "@/components/ui/enhanced-location-selector"
import { FileUpload } from "@/components/ui/file-upload"
import { useToast } from "@/hooks/use-toast"
import { User, MapPin, FileText, Upload, Send } from "lucide-react"
import { api } from "@/lib/api"

interface LocationData {
  address: string
  lat: number
  lng: number
}

interface FormData {
  description: string
  citizen_name: string
  contact_email: string
  contact_phone: string
}

export function FullComplaintForm() {
  const { isLoggedIn, user } = useAuth()
  const [formData, setFormData] = useState<FormData>({
    description: "",
    citizen_name: "",
    contact_email: "",
    contact_phone: "",
  })
  const [location, setLocation] = useState<LocationData | null>(null)
  const [attachments, setAttachments] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  // removed categories/priorities

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.description.trim()) {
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

    // no category required in API

    setIsSubmitting(true)

    try {
      const payload = {
        description: formData.description.trim(),
        location: {
          address: location.address,
          lat: location.lat,
          lng: location.lng,
        },
        // Send coordinates at root level as primary format
        latitude: location.lat,
        longitude: location.lng,
        attachments,
        ...(!isLoggedIn && {
          citizen_name: formData.citizen_name || "Anonymous",
          contact_info: {
            email: formData.contact_email || undefined,
            phone: formData.contact_phone || undefined,
          },
        }),
      }
      console.log("Submitting complaint with payload:", payload)
      console.log("Location data being sent:", location)
      const { data: result } = await api.post("/api/complaints", payload)

      toast({
        title: "Complaint submitted successfully!",
        description: `Your complaint ID is ${result.complaint_id}`,
      })
      router.push(`/complaint/${result.complaint_id}`)
    } catch (error) {
      toast({
        title: "Submission failed",
        description: "Please check your information and try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* User Information Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Contact Information
          </CardTitle>
          <CardDescription>
            {isLoggedIn
              ? "Your account information will be used for this complaint."
              : "Provide your contact details (optional) to receive updates about your complaint."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoggedIn && user ? (
            <div className="bg-muted p-4 rounded-lg">
              <p className="font-medium">Submitting as: {user.name}</p>
              <p className="text-sm text-muted-foreground">Contact: {user.email}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="citizen_name" className="block text-sm font-medium mb-2">
                  Your Name (Optional)
                </label>
                <Input
                  id="citizen_name"
                  placeholder="Enter your name"
                  value={formData.citizen_name}
                  onChange={(e) => handleInputChange("citizen_name", e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="contact_email" className="block text-sm font-medium mb-2">
                  Email (Optional)
                </label>
                <Input
                  id="contact_email"
                  type="email"
                  placeholder="your.email@example.com"
                  value={formData.contact_email}
                  onChange={(e) => handleInputChange("contact_email", e.target.value)}
                />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="contact_phone" className="block text-sm font-medium mb-2">
                  Phone Number (Optional)
                </label>
                <Input
                  id="contact_phone"
                  type="tel"
                  placeholder="+1 (555) 123-4567"
                  value={formData.contact_phone}
                  onChange={(e) => handleInputChange("contact_phone", e.target.value)}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Complaint Details Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Complaint Details
          </CardTitle>
          <CardDescription>Provide detailed information about the issue you're reporting.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* category/priority removed to match backend */}

          <div>
            <label htmlFor="description" className="block text-sm font-medium mb-2">
              Description *
            </label>
            <Textarea
              id="description"
              placeholder="Provide a detailed description of the issue. Include specific details like time, date, and any relevant circumstances."
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              rows={6}
              maxLength={2000}
              className="resize-none"
            />
            <div className="text-xs text-muted-foreground mt-1">{formData.description.length}/2000 characters</div>
          </div>
        </CardContent>
      </Card>

      {/* Location Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Location
          </CardTitle>
          <CardDescription>Specify where the issue is located to help authorities respond quickly.</CardDescription>
        </CardHeader>
        <CardContent>
          <EnhancedLocationSelector onLocationSelect={setLocation} />
        </CardContent>
      </Card>

      {/* Attachments Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Attachments
          </CardTitle>
          <CardDescription>Upload photos or documents that help illustrate the issue (optional).</CardDescription>
        </CardHeader>
        <CardContent>
          <FileUpload onFilesUploaded={setAttachments} />
        </CardContent>
      </Card>

      {/* Submit Section */}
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
        <Button type="button" variant="outline" onClick={() => router.back()} className="flex-1">
          Cancel
        </Button>
      </div>

      <div className="text-sm text-muted-foreground bg-muted/50 p-4 rounded-lg">
        <p className="font-medium mb-2">What happens next?</p>
        <ul className="space-y-1 text-xs">
          <li>• Your complaint will be automatically assigned to the relevant department</li>
          <li>• You'll receive a unique complaint ID to track progress</li>
          <li>• Authorities will review and respond within 7 business days</li>
          <li>• You can track status updates on the complaint page</li>
        </ul>
      </div>
    </form>
  )
}
