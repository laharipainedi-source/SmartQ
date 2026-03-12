import { useState, useEffect } from "react";

export interface LocationData {
  lat: number;
  lng: number;
  cityName: string;
  status: "loading" | "success" | "error";
}

const DEFAULT_LAT = 28.6139;
const DEFAULT_LNG = 77.209;
const DEFAULT_CITY = "New Delhi, India";

async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=en`,
      { headers: { "User-Agent": "SmartQ-QueueApp/1.0" } }
    );
    if (!res.ok) throw new Error("Geocode failed");
    const data = await res.json();
    const addr = data.address || {};
    const city =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.suburb ||
      addr.county ||
      addr.state_district ||
      "";
    const state = addr.state || "";
    const country = addr.country || "";
    if (city && state) return `${city}, ${state}`;
    if (city && country) return `${city}, ${country}`;
    if (state && country) return `${state}, ${country}`;
    return data.display_name?.split(",").slice(0, 3).join(",").trim() || DEFAULT_CITY;
  } catch {
    return DEFAULT_CITY;
  }
}

export function useLocation(): LocationData {
  const [location, setLocation] = useState<LocationData>({
    lat: DEFAULT_LAT,
    lng: DEFAULT_LNG,
    cityName: "",
    status: "loading",
  });

  useEffect(() => {
    let cancelled = false;

    const handlePosition = async (lat: number, lng: number) => {
      const cityName = await reverseGeocode(lat, lng);
      if (!cancelled) {
        setLocation({ lat, lng, cityName, status: "success" });
      }
    };

    if (!navigator.geolocation) {
      setLocation({ lat: DEFAULT_LAT, lng: DEFAULT_LNG, cityName: DEFAULT_CITY, status: "error" });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        handlePosition(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        if (!cancelled) {
          setLocation({ lat: DEFAULT_LAT, lng: DEFAULT_LNG, cityName: `${DEFAULT_CITY} (default)`, status: "error" });
        }
      },
      { timeout: 8000, enableHighAccuracy: false }
    );

    return () => {
      cancelled = true;
    };
  }, []);

  return location;
}
