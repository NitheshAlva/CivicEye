import { CosmosClient } from "@azure/cosmos"

export async function GET() {
  try {
    const connectionString = process.env.COSMOS_CONNECTION_STRING
    const dbName = process.env.COSMOS_DB
    const containerName = process.env.COSMOS_CONTAINER

    if (!connectionString || !dbName || !containerName) {
      return new Response(JSON.stringify({ error: "Missing Cosmos env vars" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      })
    }

    const client = new CosmosClient({ connectionString })
    const database = client.database(dbName)
    const container = database.container(containerName)

    const query = `
      SELECT c.complaint_id, 
       c.latitude, 
       c.longitude, 
       c.location.lat AS location_lat,
       c.location.lng AS location_lng,
       c.assigned_dept AS department_name, 
       c.status
      FROM c
      WHERE (IS_DEFINED(c.latitude) AND IS_DEFINED(c.longitude) AND c.latitude != null AND c.longitude != null)
      OR (IS_DEFINED(c.location.lat) AND IS_DEFINED(c.location.lng) AND c.location.lat != null AND c.location.lng != null)
   `

    const { resources } = await container.items.query(query).fetchAll()

    console.log(`Found ${resources.length} complaints with coordinates`)
    console.log("Sample complaints:", resources.slice(0, 3))

    // Process results to use the correct coordinates
    const processedResources = resources.map(complaint => {
      // Use root-level coordinates if available, otherwise use location coordinates
      const latitude = complaint.latitude || complaint.location_lat
      const longitude = complaint.longitude || complaint.location_lng
      
      return {
        complaint_id: complaint.complaint_id,
        latitude: latitude,
        longitude: longitude,
        department_name: complaint.department_name,
        status: complaint.status
      }
    })

    console.log(`Processed ${processedResources.length} complaints`)
    console.log("Sample processed complaints:", processedResources.slice(0, 3))

    return new Response(JSON.stringify(processedResources), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    })
  } catch (err: any) {
    console.error("CosmosDB Error:", err)
    console.error("Error details:", {
      message: err.message,
      code: err.code,
      stack: err.stack
    })
    return new Response(JSON.stringify({ 
      error: "Failed to fetch complaints",
      details: err.message 
    }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}


