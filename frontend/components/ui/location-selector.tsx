"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MapPin, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface LocationData {
  address: string
  lat: number
  lng: number
}

interface LocationSelectorProps {
  onLocationSelect: (location: LocationData) => void
  initialLocation?: LocationData
}

export function LocationSelector({ onLocationSelect, initialLocation }: LocationSelectorProps) {
  const [query, setQuery] = useState("")
  const [suggestions, setSuggestions] = useState<LocationData[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isGettingLocation, setIsGettingLocation] = useState(false)
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(initialLocation || null)
  const debounceRef = useRef<NodeJS.Timeout>()
  const { toast } = useToast()

  const searchLocations = async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setSuggestions([])
      return
    }

    setIsLoading(true)
    try {
      // Mock location search - in real app, use Google Places API or similar
      const mockResults: LocationData[] = [
        {
          address: `${searchQuery}, Main Street, City Center`,
          lat: 40.7128 + Math.random() * 0.01,
          lng: -74.006 + Math.random() * 0.01,
        },
        {
          address: `${searchQuery}, Oak Avenue, Downtown`,
          lat: 40.7128 + Math.random() * 0.01,
          lng: -74.006 + Math.random() * 0.01,
        },
        {
          address: `${searchQuery}, Park Road, Suburbs`,
          lat: 40.7128 + Math.random() * 0.01,
          lng: -74.006 + Math.random() * 0.01,
        },
      ]

      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 500))
      setSuggestions(mockResults)
    } catch (error) {
      toast({
        title: "Location search failed",
        description: "Please try again or enter the address manually.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation not supported",
        description: "Please enter your location manually.",
        variant: "destructive",
      })
      return
    }

    setIsGettingLocation(true)
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords

        try {
          // Mock reverse geocoding - in real app, use Google Geocoding API
          const address = `Current Location (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`
          const locationData: LocationData = {
            address,
            lat: latitude,
            lng: longitude,
          }

          setSelectedLocation(locationData)
          onLocationSelect(locationData)
          setQuery(address)
          setSuggestions([])

          toast({
            title: "Location detected",
            description: "Your current location has been selected.",
          })
        } catch (error) {
          toast({
            title: "Location processing failed",
            description: "Please select a location manually.",
            variant: "destructive",
          })
        } finally {
          setIsGettingLocation(false)
        }
      },
      (error) => {
        setIsGettingLocation(false)
        toast({
          title: "Location access denied",
          description: "Please enter your location manually.",
          variant: "destructive",
        })
      },
      { timeout: 10000 },
    )
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setQuery(value)

    // Clear previous debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    // Debounce search
    debounceRef.current = setTimeout(() => {
      searchLocations(value)
    }, 300)
  }

  const selectLocation = (location: LocationData) => {
    setSelectedLocation(location)
    onLocationSelect(location)
    setQuery(location.address)
    setSuggestions([])
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [])

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Input placeholder="Search for location..." value={query} onChange={handleInputChange} className="pr-10" />
          {isLoading && (
            <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={getCurrentLocation}
          disabled={isGettingLocation}
          className="flex items-center gap-2 whitespace-nowrap bg-transparent"
        >
          {isGettingLocation ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
          Use My Location
        </Button>
      </div>

      {suggestions.length > 0 && (
        <div className="border rounded-md bg-card shadow-sm">
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              type="button"
              className="w-full text-left px-3 py-2 hover:bg-muted first:rounded-t-md last:rounded-b-md border-b last:border-b-0"
              onClick={() => selectLocation(suggestion)}
            >
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{suggestion.address}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
