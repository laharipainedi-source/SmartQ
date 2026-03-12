import { useLocation } from "@/hooks/use-location";
import { useISTClock } from "@/hooks/use-ist-clock";
import { MapPin, Clock, Wifi, WifiOff, Loader2 } from "lucide-react";

const LocationTimeBar = () => {
  const location = useLocation();
  const clock = useISTClock();

  return (
    <div className="w-full bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5 border-b border-border/50 backdrop-blur-sm">
      <div className="container max-w-5xl mx-auto px-4 flex items-center justify-between h-10 gap-4">
        {/* Location */}
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`shrink-0 w-6 h-6 rounded-md flex items-center justify-center ${location.status === "success"
                ? "bg-success/15"
                : location.status === "loading"
                  ? "bg-muted"
                  : "bg-warning/15"
              }`}
          >
            {location.status === "loading" ? (
              <Loader2 className="w-3.5 h-3.5 text-muted-foreground animate-spin" />
            ) : (
              <MapPin
                className={`w-3.5 h-3.5 ${location.status === "success" ? "text-success" : "text-warning"
                  }`}
              />
            )}
          </div>
          <span className="text-xs text-muted-foreground truncate">
            {location.status === "loading"
              ? "Detecting location..."
              : location.cityName}
          </span>
        </div>

        {/* IST Clock */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs font-mono font-semibold text-foreground tracking-wide">
              {clock.formattedTime}
            </span>
            <span className="text-[10px] font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
              IST
            </span>
          </div>
          <div
            className={`flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded ${clock.internetSynced
                ? "bg-success/10 text-success"
                : "bg-muted text-muted-foreground"
              }`}
            title={
              clock.internetSynced
                ? "Time synced with internet"
                : "Using device clock"
            }
          >
            {clock.internetSynced ? (
              <Wifi className="w-3 h-3" />
            ) : (
              <WifiOff className="w-3 h-3" />
            )}
            <span className="hidden sm:inline">
              {clock.internetSynced ? "Synced" : "Local"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LocationTimeBar;
