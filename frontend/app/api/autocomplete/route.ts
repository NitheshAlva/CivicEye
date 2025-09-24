import axios from "axios";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const input = searchParams.get("input");

  if (!input) {
    return Response.json({ error: "Input parameter is required" }, { status: 400 });
  }

  const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
    input
  )}&key=${process.env.GOOGLE_MAPS_KEY}`;

  try {
    const response = await axios.get(url);
    return Response.json(response.data);
  } catch (error) {
    console.error("Autocomplete API error:", error);
    return Response.json({ error: "Failed to fetch autocomplete suggestions" }, { status: 500 });
  }
}
