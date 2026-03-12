import { useState, useEffect, useRef } from "react";

export interface ISTClockData {
  istTime: Date;
  internetSynced: boolean;
  formattedTime: string;
  formattedDate: string;
}

// Convert any Date to IST by formatting
function toIST(date: Date): Date {
  const istString = date.toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
  return new Date(istString);
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function useISTClock(): ISTClockData {
  const [now, setNow] = useState<Date>(new Date());
  const [synced, setSynced] = useState(false);
  const offsetRef = useRef<number>(0); // ms difference: internet - device

  // Fetch internet time on mount
  useEffect(() => {
    let cancelled = false;

    const syncTime = async () => {
      try {
        const before = Date.now();
        const res = await fetch("https://worldtimeapi.org/api/timezone/Asia/Kolkata");
        const after = Date.now();
        if (!res.ok) throw new Error("Time API failed");
        const data = await res.json();
        // data.unixtime is seconds, data.raw_offset and dst_offset already accounted in datetime
        const internetMs = data.unixtime * 1000;
        const roundTrip = (after - before) / 2;
        const deviceMs = before + roundTrip;
        offsetRef.current = internetMs - deviceMs;
        if (!cancelled) setSynced(true);
      } catch {
        // Fallback to device time
        offsetRef.current = 0;
      }
    };

    syncTime();
    return () => { cancelled = true; };
  }, []);

  // Tick every second
  useEffect(() => {
    const interval = setInterval(() => {
      const corrected = new Date(Date.now() + offsetRef.current);
      setNow(corrected);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const istTime = toIST(now);

  return {
    istTime,
    internetSynced: synced,
    formattedTime: formatTime(now),
    formattedDate: formatDate(now),
  };
}
