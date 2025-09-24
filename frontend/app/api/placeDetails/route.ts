import axios from "axios";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const placeId = searchParams.get("placeId");

  if (!placeId) {
    return Response.json({ error: "placeId parameter is required" }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_MAPS_KEY;
  if (!apiKey) {
    console.error("GOOGLE_MAPS_KEY environment variable is not set");
    return Response.json({ error: "Google Maps API key not configured" }, { status: 500 });
  }

  const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&key=${apiKey}`;
  
  try {
    console.log("Making request to Google Places API:", url.replace(apiKey, "***"));
    const response = await axios.get(url);
    const result = response.data.result;

    console.log("Google API response status:", response.data.status);
    console.log("Google API result:", result);

    if (response.data.status !== "OK") {
      console.error("Google API error:", response.data.error_message);
      return Response.json({ error: `Google API error: ${response.data.error_message}` }, { status: 500 });
    }

    if (!result || !result.geometry || !result.geometry.location) {
      console.error("Invalid result structure:", result);
      return Response.json({ error: "Invalid location data from Google API" }, { status: 500 });
    }

    const output = {
      address: result.formatted_address,
      latitude: Number(result.geometry.location.lat),
      longitude: Number(result.geometry.location.lng),
    };

    console.log("Place details output:", output);
    return Response.json(output);
  } catch (error) {
    console.error("Place details API error:", error);
    return Response.json({ error: "Failed to fetch place details" }, { status: 500 });
  }
}
