"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import Script from "next/script"
import Head from "next/head"

// Type definitions
type AtlasMap = any
type AtlasDataSource = any
type AtlasLayer = any
type AtlasPopup = any

declare global {
  interface Window {
    atlas: any
  }
}

interface ComplaintPoint {
  complaint_id: string
  latitude?: number
  longitude?: number
  department_name?: string
  status?: string
  description?: string
  created_at?: string
  location?: {
    lat?: number
    lng?: number
    address?: string
  }
}

interface Department {
  id: string
  name: string
}

interface MapState {
  map: AtlasMap | null
  datasource: AtlasDataSource | null
  bubbleLayer: AtlasLayer | null
  heatmapLayer: AtlasLayer | null
  popup: AtlasPopup | null
}

const STATUS_COLORS = {
  'Pending': '#f59e0b',
  'Resolved': '#10b981', 
  'In Progress': '#3b82f6',
  'Closed': '#6b7280',
  'default': '#9ca3af'
} as const

const MANGALORE_COORDINATES: [number, number] = [74.856, 12.914]
const DEFAULT_ZOOM = 12

export default function ComplaintMap() {
  // State management
  const [mapState, setMapState] = useState<MapState>({
    map: null,
    datasource: null,
    bubbleLayer: null,
    heatmapLayer: null,
    popup: null
  })
  
  const [complaints, setComplaints] = useState<ComplaintPoint[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [uniqueDepartments, setUniqueDepartments] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<"bubbles" | "heatmap">("bubbles")
  const [loading, setLoading] = useState({
    complaints: true,
    departments: true,
    map: true
  })
  const [error, setError] = useState<string | null>(null)
  
  // Refs for cleanup
  const mapInitialized = useRef(false)
  const tooltipRef = useRef<HTMLDivElement>(null)

  // Utility functions
  const validateCoordinates = (lng: number, lat: number): boolean => {
    return (
      typeof lng === 'number' && 
      typeof lat === 'number' && 
      !isNaN(lng) && 
      !isNaN(lat) &&
      lng >= -180 && lng <= 180 &&
      lat >= -90 && lat <= 90
    )
  }

  const extractCoordinates = (complaint: ComplaintPoint): { lng: number, lat: number } | null => {
    let lng: number, lat: number

    // Try root level coordinates first
    if (complaint.longitude && complaint.latitude) {
      lng = typeof complaint.longitude === 'string' ? parseFloat(complaint.longitude) : complaint.longitude
      lat = typeof complaint.latitude === 'string' ? parseFloat(complaint.latitude) : complaint.latitude
    } 
    // Try location object
    else if (complaint.location?.lng && complaint.location?.lat) {
      lng = typeof complaint.location.lng === 'string' ? parseFloat(complaint.location.lng) : complaint.location.lng
      lat = typeof complaint.location.lat === 'string' ? parseFloat(complaint.location.lat) : complaint.location.lat
    } 
    else {
      return null
    }

    return validateCoordinates(lng, lat) ? { lng, lat } : null
  }

  const getStatusColor = (status: string): string => {
    return STATUS_COLORS[status as keyof typeof STATUS_COLORS] || STATUS_COLORS.default
  }

  // Data fetching
  const fetchComplaints = useCallback(async () => {
    try {
      setLoading(prev => ({ ...prev, complaints: true }))
      const response = await fetch("/internal/complaints-map")
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      const data = await response.json()
      const complaintsList = Array.isArray(data) ? data : []
      
      console.log(`Fetched ${complaintsList.length} complaints`)
      console.log("Sample complaint data:", complaintsList[0])
      
      // Extract unique departments from complaint data
      const depts = new Set<string>()
      complaintsList.forEach(complaint => {
        if (complaint.department_name) {
          depts.add(complaint.department_name)
        }
      })
      const uniqueDepts = Array.from(depts).sort()
      console.log("Unique departments from complaints:", uniqueDepts)
      
      setComplaints(complaintsList)
      setUniqueDepartments(uniqueDepts)
      setError(null)
    } catch (err) {
      console.error("Error fetching complaints:", err)
      setError("Failed to load complaints data")
      setComplaints([])
      setUniqueDepartments([])
    } finally {
      setLoading(prev => ({ ...prev, complaints: false }))
    }
  }, [])

  const fetchDepartments = useCallback(async () => {
    try {
      setLoading(prev => ({ ...prev, departments: true }))
      const response = await fetch("/api/departments")
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      const data = await response.json()
      const departmentsList = Array.isArray(data) ? data : []
      
      console.log(`Fetched ${departmentsList.length} departments`)
      setDepartments(departmentsList)
    } catch (err) {
      console.error("Error fetching departments:", err)
      setDepartments([])
    } finally {
      setLoading(prev => ({ ...prev, departments: false }))
    }
  }, [])

  // Map initialization
  const initializeMap = useCallback(() => {
    if (!window.atlas || mapInitialized.current) {
      return
    }

    const subscriptionKey = process.env.NEXT_PUBLIC_AZURE_MAPS_KEY
    if (!subscriptionKey) {
      console.error("Azure Maps subscription key not found")
      setError("Map configuration error")
      return
    }

    try {
      setLoading(prev => ({ ...prev, map: true }))
      
      const map = new window.atlas.Map("complaint-map", {
        center: MANGALORE_COORDINATES,
        zoom: DEFAULT_ZOOM,
        authOptions: {
          authType: "subscriptionKey",
          subscriptionKey,
        },
        style: "road_shaded_relief",
        language: "en-US",
        view: "Auto",
        showLogo: false,
        showFeedbackLink: false
      })

      map.events.add("ready", () => {
        try {
          // Create data source
          const datasource = new window.atlas.source.DataSource("complaints-source")
          map.sources.add(datasource)

          // Create bubble layer
          const bubbleLayer = new window.atlas.layer.BubbleLayer(datasource, "bubble-layer", {
            radius: [
              "interpolate",
              ["linear"],
              ["zoom"],
              10, 8,
              15, 12,
              20, 16
            ],
            color: [
              "case",
              ["==", ["get", "status"], "Pending"], STATUS_COLORS.Pending,
              ["==", ["get", "status"], "Resolved"], STATUS_COLORS.Resolved,
              ["==", ["get", "status"], "In Progress"], STATUS_COLORS["In Progress"],
              ["==", ["get", "status"], "Closed"], STATUS_COLORS.Closed,
              STATUS_COLORS.default
            ],
            strokeColor: "white",
            strokeWidth: 2,
            opacity: 0.8
          })
          map.layers.add(bubbleLayer)

          // Create heatmap layer
          const heatmapLayer = new window.atlas.layer.HeatMapLayer(datasource, "heatmap-layer", {
            radius: [
              "interpolate",
              ["linear"],
              ["zoom"],
              0, 2,
              10, 20,
              15, 30,
              20, 40
            ],
            opacity: 0.75,
            intensity: 1,
            color: [
              "interpolate",
              ["linear"],
              ["heatmap-density"],
              0, "rgba(0,0,255,0)",
              0.1, "royalblue",
              0.3, "cyan",
              0.5, "lime", 
              0.7, "yellow",
              1, "red"
            ],
            visible: false
          })
          map.layers.add(heatmapLayer)

          // Create popup
          const popup = new window.atlas.Popup({
            pixelOffset: [0, -18],
            closeButton: false
          })

          // Add event listeners
          setupMapEvents(map, bubbleLayer, popup)

          // Update state
          setMapState({
            map,
            datasource,
            bubbleLayer,
            heatmapLayer,
            popup
          })

          mapInitialized.current = true
          setLoading(prev => ({ ...prev, map: false }))
          console.log("Map initialized successfully")
          
        } catch (err) {
          console.error("Error setting up map layers:", err)
          setError("Failed to initialize map layers")
          setLoading(prev => ({ ...prev, map: false }))
        }
      })

    } catch (err) {
      console.error("Error creating map:", err)
      setError("Failed to create map")
      setLoading(prev => ({ ...prev, map: false }))
    }
  }, [])

  // Map event handlers
  const setupMapEvents = (map: AtlasMap, bubbleLayer: AtlasLayer, popup: AtlasPopup) => {
    // Hover events
    map.events.add("mouseenter", bubbleLayer, (e: any) => {
      if (e.shapes && e.shapes.length > 0) {
        const shape = e.shapes[0]
        const properties = shape.getProperties()
        const coordinates = shape.getCoordinates()

        const content = `
          <div style="padding: 8px; min-width: 200px;">
            <div style="font-weight: bold; color: #1f2937; margin-bottom: 8px; font-size: 16px;">
              ID: ${properties.id || 'Unknown'}
            </div>
            <div style="margin-bottom: 4px; color: #4b5563; font-size: 14px;">
              <strong>Department:</strong> ${properties.department || 'Unassigned'}
            </div>
            <div style="margin-bottom: 4px; color: #4b5563; font-size: 14px;">
              <strong>Status:</strong> 
              <span style="color: ${getStatusColor(properties.status)}; font-weight: 600; margin-left: 4px;">
                ${properties.status || 'Unknown'}
              </span>
            </div>
            ${properties.description ? `
              <div style="margin-top: 8px; color: #6b7280; font-size: 13px; border-top: 1px solid #e5e7eb; padding-top: 6px;">
                ${properties.description.length > 100 ? properties.description.substring(0, 100) + '...' : properties.description}
              </div>
            ` : ''}
          </div>
        `

        popup.setOptions({
          content,
          position: coordinates
        })
        popup.open(map)
      }
    })

    map.events.add("mouseleave", bubbleLayer, () => {
      popup.close()
    })

    // Change cursor on hover
    map.events.add("mouseenter", bubbleLayer, () => {
      map.getCanvasContainer().style.cursor = "pointer"
    })

    map.events.add("mouseleave", bubbleLayer, () => {
      map.getCanvasContainer().style.cursor = "grab"
    })
  }

  // Process and add complaints to map
  const updateMapFeatures = useCallback(() => {
    if (!mapState.datasource || complaints.length === 0 || !window.atlas) {
      return
    }

    console.log(`Processing ${complaints.length} complaints for map`)
    
    const validComplaints = complaints
      .filter(complaint => complaint.complaint_id)
      .map(complaint => {
        const coords = extractCoordinates(complaint)
        if (!coords) return null

        try {
          // Debug logging for department names
          console.log("Creating feature for complaint:", {
            id: complaint.complaint_id,
            department: complaint.department_name,
            status: complaint.status
          })

          const feature = new window.atlas.data.Feature(
            new window.atlas.data.Point([coords.lng, coords.lat]),
            {
              id: complaint.complaint_id,
              department: complaint.department_name || 'Unassigned',
              status: complaint.status || 'Unknown',
              description: complaint.description || '',
              created_at: complaint.created_at || ''
            }
          )
          return feature
        } catch (err) {
          console.error("Error creating feature:", err)
          return null
        }
      })
      .filter(feature => feature !== null)

    console.log(`Adding ${validComplaints.length} valid features to map`)
    
    // Log feature properties for debugging
    if (validComplaints.length > 0) {
      console.log("Sample feature properties:", validComplaints[0]?.getProperties())
      
      // Log all unique departments in features
      const featureDepts = new Set()
      validComplaints.forEach(feature => {
        featureDepts.add(feature.getProperties().department)
      })
      console.log("Departments in features:", Array.from(featureDepts))
    }

    try {
      mapState.datasource.clear()
      if (validComplaints.length > 0) {
        mapState.datasource.add(validComplaints)
      }
    } catch (err) {
      console.error("Error adding features to datasource:", err)
      setError("Failed to display complaints on map")
    }
  }, [mapState.datasource, complaints])

  // Filter functions
  const applyFilters = useCallback(() => {
    if (!mapState.bubbleLayer) return

    const deptSelect = document.getElementById("dept-filter") as HTMLSelectElement
    const statusSelect = document.getElementById("status-filter") as HTMLSelectElement
    
    const selectedDept = deptSelect?.value
    const selectedStatus = statusSelect?.value

    console.log("Applying filters:", { selectedDept, selectedStatus })

    const conditions: any[] = []
    
    if (selectedDept && selectedDept !== "all") {
      conditions.push(["==", ["get", "department"], selectedDept])
    }
    
    if (selectedStatus && selectedStatus !== "all") {
      conditions.push(["==", ["get", "status"], selectedStatus])
    }

    const filter = conditions.length > 0 ? ["all", ...conditions] : true
    console.log("Filter expression:", filter)
    
    mapState.bubbleLayer.setOptions({ filter })
    
    // Also apply filter to heatmap if it's visible
    if (mapState.heatmapLayer && viewMode === "heatmap") {
      mapState.heatmapLayer.setOptions({ filter })
    }
  }, [mapState.bubbleLayer, mapState.heatmapLayer, viewMode])

  const toggleViewMode = useCallback(() => {
    if (!mapState.bubbleLayer || !mapState.heatmapLayer) return

    const newMode = viewMode === "bubbles" ? "heatmap" : "bubbles"
    
    if (newMode === "heatmap") {
      mapState.bubbleLayer.setOptions({ visible: false })
      mapState.heatmapLayer.setOptions({ visible: true })
    } else {
      mapState.bubbleLayer.setOptions({ visible: true })
      mapState.heatmapLayer.setOptions({ visible: false })
    }
    
    setViewMode(newMode)
  }, [viewMode, mapState.bubbleLayer, mapState.heatmapLayer])

  // Effects
  useEffect(() => {
    fetchComplaints()
    fetchDepartments()
  }, [fetchComplaints, fetchDepartments])

  useEffect(() => {
    updateMapFeatures()
  }, [updateMapFeatures])

  // Cleanup
  useEffect(() => {
    return () => {
      if (mapState.map) {
        mapState.map.dispose()
      }
    }
  }, [mapState.map])

  return (
    <div className="w-full h-full bg-gray-50">
      <Head>
        <link
          rel="stylesheet"
          href="https://atlas.microsoft.com/sdk/javascript/mapcontrol/2/atlas.min.css"
        />
      </Head>
      
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900 text-center mb-6">
            Mangalore Complaint Map
          </h1>
          
          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-md text-center">
              {error}
            </div>
          )}
          
          <div className="flex flex-wrap gap-6 items-center justify-center">
            {/* Department Filter */}
            <div className="flex items-center gap-3">
              <label htmlFor="dept-filter" className="text-sm font-semibold text-gray-700">
                Department:
              </label>
              <select 
                id="dept-filter" 
                onChange={applyFilters}
                disabled={loading.complaints}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
              >
                <option value="all">All Departments</option>
                {/* Use unique departments from complaint data */}
                {uniqueDepartments.map((deptName) => (
                  <option key={deptName} value={deptName}>
                    {deptName}
                  </option>
                ))}
                {/* Fallback to API departments if unique departments is empty */}
                {uniqueDepartments.length === 0 && departments.map((dept) => (
                  <option key={dept.id} value={dept.name}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-3">
              <label htmlFor="status-filter" className="text-sm font-semibold text-gray-700">
                Status:
              </label>
              <select 
                id="status-filter" 
                onChange={applyFilters}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
                <option value="Closed">Closed</option>
              </select>
            </div>

            {/* View Toggle */}
            <button 
              onClick={toggleViewMode} 
              disabled={loading.map}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors text-sm font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {viewMode === "bubbles" ? "Show Heatmap" : "Show Individual Points"}
            </button>
          </div>

          {/* Statistics */}
          <div className="mt-4 flex justify-center gap-6 text-sm text-gray-600 flex-wrap">
            <span>Total Complaints: {complaints.length}</span>
            {!loading.complaints && (
              <span>
                Valid Locations: {complaints.filter(c => extractCoordinates(c)).length}
              </span>
            )}
            {uniqueDepartments.length > 0 && (
              <span>Departments: {uniqueDepartments.length}</span>
            )}
          </div>
          
          {/* Debug Info - Remove in production */}
          {process.env.NODE_ENV === 'development' && uniqueDepartments.length > 0 && (
            <div className="mt-2 text-xs text-gray-500 text-center">
              <details className="max-w-2xl mx-auto">
                <summary className="cursor-pointer hover:text-gray-700">Debug: Available Departments</summary>
                <div className="mt-2 bg-gray-50 p-2 rounded text-left">
                  {uniqueDepartments.join(', ')}
                </div>
              </details>
            </div>
          )}
        </div>
      </div>

      {/* Map Container */}
      <div className="relative bg-white">
        {loading.map && (
          <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading map...</p>
            </div>
          </div>
        )}
        
        <div 
          id="complaint-map" 
          className="w-full h-[700px] border-t border-gray-200"
        />
      </div>

      {/* Legend */}
      <div className="bg-white border-t px-4 py-4">
        <div className="max-w-7xl mx-auto">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Status Legend:</h3>
          <div className="flex flex-wrap gap-6 justify-center">
            {Object.entries(STATUS_COLORS).map(([status, color]) => {
              if (status === 'default') return null
              return (
                <div key={status} className="flex items-center gap-2">
                  <div 
                    className="w-4 h-4 rounded-full border-2 border-white"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-sm text-gray-600">{status}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Azure Maps Script */}
      <Script
        src="https://atlas.microsoft.com/sdk/javascript/mapcontrol/2/atlas.min.js"
        strategy="afterInteractive"
        onLoad={() => {
          console.log("Azure Maps SDK loaded successfully")
          setTimeout(initializeMap, 100)
        }}
        onError={(e) => {
          console.error("Failed to load Azure Maps SDK:", e)
          setError("Failed to load mapping service")
        }}
      />
    </div>
  )
}