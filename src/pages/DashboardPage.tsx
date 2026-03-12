import { motion } from "framer-motion";
import { Calendar, Clock, Hash, Building2, XCircle, RefreshCw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import AppHeader from "@/components/AppHeader";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

interface Booking {
  id: string;
  token_number: string;
  service_name: string;
  institution_name: string;
  booking_date: string;
  booking_time: string;
  estimated_wait: number;
  status: string;
  created_at: string;
}

const DashboardPage = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBookings = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .order('booking_date', { ascending: false });

    if (error) {
      console.error('Fetch bookings error:', error);
    } else {
      setBookings(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchBookings();
  }, [user]);

  const upcoming = bookings.filter(b => b.status === "upcoming");
  const past = bookings.filter(b => b.status !== "upcoming");

  const cancel = async (id: string) => {
    const { error } = await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', id);

    if (error) {
      toast.error("Failed to cancel");
    } else {
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: "cancelled" } : b));
      toast.info("Booking cancelled");
    }
  };

  const statusColor: Record<string, string> = {
    upcoming: "bg-info/10 text-info border-info/20",
    completed: "bg-success/10 text-success border-success/20",
    cancelled: "bg-destructive/10 text-destructive border-destructive/20",
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      weekday: "short", month: "short", day: "numeric",
    });
  };

  const BookingCard = ({ booking }: { booking: Booking }) => (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-5 rounded-2xl bg-card border border-border"
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <div className="font-display text-2xl font-bold text-gradient">{booking.token_number}</div>
          <div className="text-sm text-muted-foreground mt-1">{booking.service_name}</div>
        </div>
        <Badge className={`${statusColor[booking.status] || ""} border`}>
          {booking.status}
        </Badge>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Building2 className="w-4 h-4" />
          <span>{booking.institution_name}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Calendar className="w-4 h-4" />
          <span>{formatDate(booking.booking_date)}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Clock className="w-4 h-4" />
          <span>{booking.booking_time} IST</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Hash className="w-4 h-4" />
          <span>~{booking.estimated_wait} min wait</span>
        </div>
      </div>
      {booking.status === "upcoming" && (
        <div className="flex gap-2 mt-4">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => toast.info("Reschedule coming soon!")}>
            <RefreshCw className="w-3.5 h-3.5" /> Reschedule
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5 text-destructive hover:text-destructive" onClick={() => cancel(booking.id)}>
            <XCircle className="w-3.5 h-3.5" /> Cancel
          </Button>
        </div>
      )}
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="container max-w-3xl mx-auto px-4 py-8">
        <h1 className="font-display text-3xl font-bold mb-2">Your Dashboard</h1>
        <p className="text-muted-foreground mb-8">Manage your bookings and tokens</p>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : (
          <>
            {upcoming.length > 0 && (
              <section className="mb-10">
                <h2 className="font-display font-semibold text-lg mb-4">Upcoming</h2>
                <div className="space-y-4">
                  {upcoming.map(b => <BookingCard key={b.id} booking={b} />)}
                </div>
              </section>
            )}

            {past.length > 0 && (
              <section>
                <h2 className="font-display font-semibold text-lg mb-4">History</h2>
                <div className="space-y-4">
                  {past.map(b => <BookingCard key={b.id} booking={b} />)}
                </div>
              </section>
            )}

            {bookings.length === 0 && (
              <div className="text-center py-20">
                <p className="text-muted-foreground">No bookings yet. Book your first token!</p>
                <Button className="mt-4 gradient-primary text-primary-foreground" onClick={() => window.location.href = "/services"}>
                  Browse Services
                </Button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default DashboardPage;
