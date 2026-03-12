import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const GOOGLE_MAPS_API_KEY = Deno.env.get('GOOGLE_MAPS_API_KEY');
    if (!GOOGLE_MAPS_API_KEY) {
      throw new Error('GOOGLE_MAPS_API_KEY is not configured');
    }

    const { lat, lng, serviceType } = await req.json();

    if (!lat || !lng || !serviceType) {
      throw new Error('Missing required parameters: lat, lng, serviceType');
    }

    // Map service types to Google Places search keywords
    const searchKeywords: Record<string, string> = {
      banking: 'bank',
      hospital: 'hospital clinic',
      passport: 'passport office seva kendra',
      loan: 'loan finance bank',
      government: 'government office collectorate municipal',
      public: 'CSC center aadhaar seva kendra',
    };

    const keyword = searchKeywords[serviceType] || serviceType;

    // Use Google Places Nearby Search API
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=15000&keyword=${encodeURIComponent(keyword)}&key=${GOOGLE_MAPS_API_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      throw new Error(`Google Places API error: ${data.status} - ${data.error_message || ''}`);
    }

    const places = (data.results || []).map((place: any, index: number) => {
      // Calculate distance using Haversine formula
      const R = 6371;
      const dLat = ((place.geometry.location.lat - lat) * Math.PI) / 180;
      const dLon = ((place.geometry.location.lng - lng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat * Math.PI) / 180) *
          Math.cos((place.geometry.location.lat * Math.PI) / 180) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = +(R * c).toFixed(1);

      return {
        id: place.place_id,
        name: place.name,
        address: place.vicinity || place.formatted_address || '',
        distance,
        lat: place.geometry.location.lat,
        lng: place.geometry.location.lng,
        rating: place.rating || 4.0,
        queueLength: Math.floor(Math.random() * 25) + 2,
        estimatedWait: Math.floor(Math.random() * 40) + 5,
        isOpen: place.opening_hours?.open_now ?? true,
      };
    });

    // Sort by distance
    places.sort((a: any, b: any) => a.distance - b.distance);

    return new Response(JSON.stringify({ places }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Nearby places error:', message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
