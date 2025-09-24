import axios from "axios";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");

  if (!lat || !lng) {
    return Response.json({ error: "lat and lng parameters are required" }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_MAPS_KEY;
  if (!apiKey) {
    console.error("GOOGLE_MAPS_KEY environment variable is not set");
    return Response.json({ error: "Google Maps API key not configured" }, { status: 500 });
  }

  const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`;
  
  try {
    console.log("Making request to Google Geocoding API:", url.replace(apiKey, "***"));
    const response = await axios.get(url);
    
    console.log("Google API response status:", response.data.status);
    console.log("Google API results:", response.data.results);

    if (response.data.status !== "OK") {
      console.error("Google API error:", response.data.error_message);
      return Response.json({ error: `Google API error: ${response.data.error_message}` }, { status: 500 });
    }

    if (!response.data.results || response.data.results.length === 0) {
      console.error("No results from Google API");
      return Response.json({ error: "No location found for coordinates" }, { status: 500 });
    }

    const result = response.data.results[0];

    const output = {
      address: result.formatted_address,
      latitude: Number(lat),
      longitude: Number(lng),
    };

    console.log("Reverse geocode output:", output);
    return Response.json(output);
  } catch (error) {
    console.error("Reverse geocode API error:", error);
    return Response.json({ error: "Failed to reverse geocode" }, { status: 500 });
  }
}
