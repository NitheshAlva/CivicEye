"use client";

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { MapPin, Search, Navigation, Map } from "lucide-react"
import MapPicker from "./map-picker"

interface LocationData {
  address: string
  lat: number
  lng: number
  // Allow latitude/longitude format from map picker
  latitude?: number
  longitude?: number
}

interface EnhancedLocationSelectorProps {
  onLocationSelect: (location: LocationData) => void
  initialLocation?: LocationData | null
}

export function EnhancedLocationSelector({ onLocationSelect, initialLocation }: EnhancedLocationSelectorProps) {
  const [query, setQuery] = useState(initialLocation?.address || "")
  const [suggestions, setSuggestions] = useState<any[]>([])
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(initialLocation || null)
  const [isLoading, setIsLoading] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [showMap, setShowMap] = useState(false)
  const debounceRef = useRef<NodeJS.Timeout>()
  const { toast } = useToast()

  // Fetch autocomplete suggestions
  const fetchSuggestions = async (input: string) => {
    setQuery(input)
    if (!input.trim()) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }

    setIsLoading(true)
    try {
      const res = await fetch(`/api/autocomplete?input=${encodeURIComponent(input)}`)
      const data = await res.json()
      setSuggestions(data.predictions || [])
      setShowSuggestions(true)
    } catch (error) {
      console.error("Error fetching suggestions:", error)
      toast({
        title: "Error",
        description: "Failed to fetch location suggestions.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Handle location select from autocomplete
  const handleSelect = async (placeId: string) => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/placeDetails?placeId=${placeId}`)
      const data = await res.json()
      
      console.log("Place details API response:", data)
      
      // Check if we got valid coordinates
      if (!data.latitude || !data.longitude || data.latitude === null || data.longitude === null) {
        console.error("Invalid coordinates received:", data)
        toast({
          title: "Error",
          description: "Invalid location coordinates received.",
          variant: "destructive",
        })
        return
      }
      
      const locationData: LocationData = {
        address: data.address,
        lat: Number(data.latitude),
        lng: Number(data.longitude),
      }
      
      console.log("Location data being set:", locationData)
      
      // Validate the coordinates are numbers
      if (isNaN(locationData.lat) || isNaN(locationData.lng)) {
        console.error("Coordinates are not valid numbers:", locationData)
        toast({
          title: "Error",
          description: "Invalid coordinate values.",
          variant: "destructive",
        })
        return
      }
      
      setSelectedLocation(locationData)
      setQuery(data.address)
      setSuggestions([])
      setShowSuggestions(false)
      onLocationSelect(locationData)
      
      toast({
        title: "Location selected",
        description: "Location has been set successfully.",
      })
    } catch (error) {
      console.error("Error fetching place details:", error)
      toast({
        title: "Error",
        description: "Failed to get location details.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Handle current location
  const handleCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation not supported",
        description: "Your browser doesn't support geolocation.",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        try {
          const res = await fetch(`/api/reverseGeocode?lat=${latitude}&lng=${longitude}`)
          const data = await res.json()
          
          // Check if we got valid coordinates
          if (!data.latitude || !data.longitude || data.latitude === null || data.longitude === null) {
            console.error("Invalid coordinates received from reverse geocode:", data)
            toast({
              title: "Error",
              description: "Invalid location coordinates received.",
              variant: "destructive",
            })
            return
          }
          
          const locationData: LocationData = {
            address: data.address,
            lat: Number(data.latitude),
            lng: Number(data.longitude),
          }
          
          console.log("Current location data being set:", locationData)
          
          // Validate the coordinates are numbers
          if (isNaN(locationData.lat) || isNaN(locationData.lng)) {
            console.error("Coordinates are not valid numbers:", locationData)
            toast({
              title: "Error",
              description: "Invalid coordinate values.",
              variant: "destructive",
            })
            return
          }
          
          setSelectedLocation(locationData)
          setQuery(data.address)
          onLocationSelect(locationData)
          
          toast({
            title: "Location detected",
            description: "Your current location has been selected.",
          })
        } catch (error) {
          console.error("Error reverse geocoding:", error)
          toast({
            title: "Error",
            description: "Failed to get address for your location.",
            variant: "destructive",
          })
        } finally {
          setIsLoading(false)
        }
      },
      (error) => {
        setIsLoading(false)
        toast({
          title: "Location access denied",
          description: "Please allow location access or select manually.",
          variant: "destructive",
        })
      },
      { timeout: 10000 }
    )
  }

  // Handle map picker selection
  const handleMapSelect = (data: LocationData) => {
    console.log("Map picker received data:", data)
    
    // Extract coordinates - handle both lat/lng and latitude/longitude formats
    let lat, lng
    if (data.lat !== undefined && data.lng !== undefined) {
      lat = data.lat
      lng = data.lng
    } else if (data.latitude !== undefined && data.longitude !== undefined) {
      lat = data.latitude
      lng = data.longitude
    } else {
      console.error("No valid coordinates found in map picker data:", data)
      toast({
        title: "Error",
        description: "Invalid location coordinates received.",
        variant: "destructive",
      })
      return
    }
    
    // Check if we got valid coordinates
    if (!lat || !lng || lat === null || lng === null) {
      console.error("Invalid coordinates received from map picker:", data)
      toast({
        title: "Error",
        description: "Invalid location coordinates received.",
        variant: "destructive",
      })
      return
    }
    
    const locationData: LocationData = {
      address: data.address,
      lat: Number(lat),
      lng: Number(lng),
    }
    
    console.log("Map picker location data being set:", locationData)
    
    // Validate the coordinates are numbers
    if (isNaN(locationData.lat) || isNaN(locationData.lng)) {
      console.error("Coordinates are not valid numbers:", locationData)
      toast({
        title: "Error",
        description: "Invalid coordinate values.",
        variant: "destructive",
      })
      return
    }
    
    setSelectedLocation(locationData)
    setQuery(data.address)
    onLocationSelect(locationData)
    
    toast({
      title: "Location selected",
      description: "Location has been set from map.",
    })
  }

  // Handle input change with debounce
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setQuery(value)

    // Clear previous debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    // Debounce search
    debounceRef.current = setTimeout(() => {
      fetchSuggestions(value)
    }, 300)
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Input
              type="text"
              placeholder="Search for a location..."
              value={query}
              onChange={handleInputChange}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              className="pr-10"
            />
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>
          
          <Button
            type="button"
            variant="outline"
            onClick={handleCurrentLocation}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            <Navigation className="h-4 w-4" />
            Current
          </Button>
          
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowMap(true)}
            className="flex items-center gap-2"
          >
            <Map className="h-4 w-4" />
            Map
          </Button>
        </div>

        {/* Suggestions dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 z-10 mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
            {suggestions.map((suggestion) => (
              <div
                key={suggestion.place_id}
                onClick={() => handleSelect(suggestion.place_id)}
                className="p-3 cursor-pointer hover:bg-gray-100 border-b border-gray-100 last:border-b-0"
              >
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="font-medium text-sm">{suggestion.structured_formatting?.main_text}</div>
                    <div className="text-xs text-muted-foreground">{suggestion.structured_formatting?.secondary_text}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Selected location display */}
      {selectedLocation && (
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-primary" />
              <span className="font-medium">Selected Location:</span>
              <span className="text-muted-foreground">{selectedLocation.address}</span>
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Coordinates: {Number(selectedLocation.lat).toFixed(6)}, {Number(selectedLocation.lng).toFixed(6)}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Map picker modal */}
      {showMap && (
        <MapPicker
          onSelect={handleMapSelect}
          onClose={() => setShowMap(false)}
        />
      )}
    </div>
  )
}
