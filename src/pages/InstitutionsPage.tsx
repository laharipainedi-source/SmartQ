import { useParams, useNavigate } from "react-router-dom";
import { useMemo, useState, useEffect } from "react";
import { services, generateSlots } from "@/lib/mock-data";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { ArrowLeft, Clock, MapPin, Star, Users, List, Map, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AppHeader from "@/components/AppHeader";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useLocation as useGeoLocation } from "@/hooks/use-location";

interface PlaceInstitution {
  id: string;
  name: string;
  address: string;
  distance: number;
  lat: number;
  lng: number;
  rating: number;
  queueLength: number;
  estimatedWait: number;
  isOpen?: boolean;
  slots: ReturnType<typeof generateSlots>;
}

const InstitutionsPage = () => {
  const { serviceId } = useParams<{ serviceId: string }>();
  const navigate = useNavigate();
  const [view, setView] = useState<"list" | "map">("list");
  const [institutions, setInstitutions] = useState<PlaceInstitution[]>([]);
  const [loading, setLoading] = useState(true);
  const geoLocation = useGeoLocation();

  const service = services.find(s => s.id === serviceId);
  const userLocation = geoLocation.status !== "loading"
    ? { lat: geoLocation.lat, lng: geoLocation.lng }
    : null;

  useEffect(() => {
    if (!serviceId || geoLocation.status === "loading") return;

    const fetchPlaces = async (lat: number, lng: number) => {
      try {
        const { data, error } = await supabase.functions.invoke('nearby-places', {
          body: { lat, lng, serviceType: serviceId },
        });

        if (error) throw error;

        const places: PlaceInstitution[] = (data.places || []).map((p: any) => ({
          ...p,
          slots: generateSlots(),
        }));

        setInstitutions(places);
      } catch (err: any) {
        console.error('Failed to fetch nearby places:', err);
        toast.error("Could not fetch nearby institutions. Using sample data.");
        // Fallback to mock
        const { generateInstitutions } = await import("@/lib/mock-data");
        setInstitutions(generateInstitutions(serviceId) as any);
      } finally {
        setLoading(false);
      }
    };

    fetchPlaces(geoLocation.lat, geoLocation.lng);
  }, [serviceId, geoLocation.status]);

  if (!service) return null;

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="container max-w-5xl mx-auto px-4 py-8">
        <button onClick={() => navigate("/services")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to services
        </button>

        <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold mb-1 flex items-center gap-3">
              <span className="text-3xl">{service.icon}</span>
              {service.name}
            </h1>
            <p className="text-muted-foreground">
              {loading ? "Finding nearby institutions..." : `Showing ${institutions.length} nearby institutions`}
            </p>
          </div>
          <div className="flex bg-muted rounded-lg p-1">
            <Button variant={view === "list" ? "default" : "ghost"} size="sm" onClick={() => setView("list")} className="gap-1.5">
              <List className="w-4 h-4" /> List
            </Button>
            <Button variant={view === "map" ? "default" : "ghost"} size="sm" onClick={() => setView("map")} className="gap-1.5">
              <Map className="w-4 h-4" /> Map
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-muted-foreground">Searching nearby institutions via Google Maps...</p>
          </div>
        ) : view === "list" ? (
          <div className="space-y-4">
            {institutions.length === 0 && (
              <div className="text-center py-16">
                <p className="text-muted-foreground">No institutions found nearby for this service.</p>
              </div>
            )}
            {institutions.map((inst, i) => (
              <motion.div
                key={inst.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                onClick={() => navigate(`/booking/${serviceId}/${inst.id}`, { state: { institution: inst, service } })}
                className="p-5 rounded-2xl bg-card border border-border hover:border-primary/30 hover:shadow-lg cursor-pointer transition-all duration-300 group"
              >
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-display font-semibold text-lg group-hover:text-primary transition-colors truncate">
                      {inst.name}
                    </h3>
                    <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5" /> {inst.address}
                    </p>
                  </div>
                  <Badge variant="secondary" className="shrink-0">{inst.distance} km</Badge>
                </div>

                <div className="flex items-center gap-6 mt-4 text-sm flex-wrap">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Users className="w-4 h-4" />
                    <span className="font-medium text-foreground">{inst.queueLength}</span> in queue
                  </span>
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    <span className="font-medium text-foreground">~{inst.estimatedWait} min</span> wait
                  </span>
                  <span className="flex items-center gap-1.5 text-warning">
                    <Star className="w-4 h-4 fill-warning" />
                    <span className="font-medium">{inst.rating}</span>
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-card border border-border overflow-hidden h-[500px]">
            {userLocation ? (
              <iframe
                title="Nearby Institutions Map"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${userLocation.lng - 0.05}%2C${userLocation.lat - 0.05}%2C${userLocation.lng + 0.05}%2C${userLocation.lat + 0.05}&layer=mapnik&marker=${userLocation.lat}%2C${userLocation.lng}`}
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground">Map requires location access</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default InstitutionsPage;
