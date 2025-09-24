"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Building2, Plus, X, Save } from "lucide-react"

interface FormData {
  name: string
  description: string
  keywords: string[]
  contact_email: string
  contact_phone: string
  sla_days: number
}

export function CreateDepartmentForm() {
  const [formData, setFormData] = useState<FormData>({
    name: "",
    description: "",
    keywords: [],
    contact_email: "",
    contact_phone: "",
    sla_days: 7,
  })
  const [keywordInput, setKeywordInput] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  const handleInputChange = (field: keyof FormData, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const addKeyword = () => {
    const keyword = keywordInput.trim().toLowerCase()
    if (keyword && !formData.keywords.includes(keyword)) {
      setFormData((prev) => ({
        ...prev,
        keywords: [...prev.keywords, keyword],
      }))
      setKeywordInput("")
    }
  }

  const removeKeyword = (keywordToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      keywords: prev.keywords.filter((k) => k !== keywordToRemove),
    }))
  }

  const handleKeywordKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault()
      addKeyword()
    }
  }

  const validateForm = () => {
    if (!formData.name.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a department name.",
        variant: "destructive",
      })
      return false
    }

    if (!formData.description.trim()) {
      toast({
        title: "Description required",
        description: "Please enter a department description.",
        variant: "destructive",
      })
      return false
    }

    if (formData.keywords.length === 0) {
      toast({
        title: "Keywords required",
        description: "Please add at least one keyword for complaint matching.",
        variant: "destructive",
      })
      return false
    }

    if (!formData.contact_email) {
      toast({
        title: "Contact email required",
        description: "Please enter a contact email address.",
        variant: "destructive",
      })
      return false
    }

    if (formData.sla_days < 1 || formData.sla_days > 30) {
      toast({
        title: "Invalid SLA",
        description: "SLA days must be between 1 and 30.",
        variant: "destructive",
      })
      return false
    }

    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)

    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        keywords: formData.keywords,
        contact_email: formData.contact_email.trim(),
        sla_days: formData.sla_days,
      }

      await api.post("/api/departments", payload)

      toast({
        title: "Department created",
        description: `${formData.name} has been created successfully.`,
      })

      router.push("/admin/departments")
    } catch (error) {
      toast({
        title: "Creation failed",
        description: "Please try again.",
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
          <Building2 className="h-5 w-5" />
          Department Information
        </CardTitle>
        <CardDescription>Create a new department to handle specific types of complaints.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium mb-2">
                Department Name *
              </label>
              <Input
                id="name"
                placeholder="e.g., Water Supply Department"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>
            <div>
              <label htmlFor="sla_days" className="block text-sm font-medium mb-2">
                SLA Days *
              </label>
              <Input
                id="sla_days"
                type="number"
                min="1"
                max="30"
                placeholder="7"
                value={formData.sla_days}
                onChange={(e) => handleInputChange("sla_days", Number.parseInt(e.target.value) || 7)}
                disabled={isSubmitting}
                required
              />
              <p className="text-xs text-muted-foreground mt-1">Target resolution time in days</p>
            </div>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium mb-2">
              Description *
            </label>
            <Textarea
              id="description"
              placeholder="Describe what this department handles..."
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              disabled={isSubmitting}
              rows={3}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Keywords for Auto-Assignment *</label>
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter keyword (e.g., water, leak, pipe)"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyPress={handleKeywordKeyPress}
                  disabled={isSubmitting}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={addKeyword}
                  disabled={!keywordInput.trim() || isSubmitting}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {formData.keywords.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.keywords.map((keyword) => (
                    <Badge key={keyword} variant="secondary" className="flex items-center gap-1">
                      {keyword}
                      <button
                        type="button"
                        onClick={() => removeKeyword(keyword)}
                        disabled={isSubmitting}
                        className="ml-1 hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                Keywords help automatically assign complaints to this department
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact_email" className="block text-sm font-medium mb-2">
                Contact Email *
              </label>
              <Input
                id="contact_email"
                type="email"
                placeholder="department@city.gov"
                value={formData.contact_email}
                onChange={(e) => handleInputChange("contact_email", e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>
            <div>
              <label htmlFor="contact_phone" className="block text-sm font-medium mb-2">
                Contact Phone (Optional)
              </label>
              <Input
                id="contact_phone"
                type="tel"
                placeholder="+1 (555) 123-4567"
                value={formData.contact_phone}
                onChange={(e) => handleInputChange("contact_phone", e.target.value)}
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? (
                "Creating Department..."
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Create Department
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={isSubmitting}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
