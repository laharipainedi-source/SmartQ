import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useState, useMemo } from "react";
import { services, generateSlots } from "@/lib/mock-data";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useISTClock } from "@/hooks/use-ist-clock";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Calendar, Clock, Zap, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AppHeader from "@/components/AppHeader";
import { toast } from "sonner";

const BookingPage = () => {
  const { serviceId, institutionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const clock = useISTClock();
  const { sendLocalNotification } = usePushNotifications();

  const service = location.state?.service || services.find(s => s.id === serviceId)!;
  const institution = location.state?.institution;

  const slots = useMemo(() => institution?.slots || generateSlots(), [institution]);

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [isBooked, setIsBooked] = useState(false);
  const [tokenNumber, setTokenNumber] = useState("");
  const [booking, setBooking] = useState(false);

  const dates = useMemo(() => {
    const d: string[] = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      d.push(date.toISOString().split("T")[0]);
    }
    return d;
  }, []);

  // Live IST time from the clock hook
  const getISTString = () => `${clock.formattedDate}, ${clock.formattedTime}`;

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const today = new Date().toISOString().split("T")[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];
    if (dateStr === today) return "Today";
    if (dateStr === tomorrow) return "Tomorrow";
    return d.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" });
  };

  const handleBook = async () => {
    if (!user || !service || !institution) return;

    setBooking(true);
    const prefix = service.name.substring(0, 3).toUpperCase();
    const num = String(Math.floor(Math.random() * 9000) + 1000);
    const token = `${prefix}-${num}`;

    try {
      // Save booking to database
      const { error } = await supabase.from('bookings').insert({
        user_id: user.id,
        token_number: token,
        service_name: service.name,
        institution_name: institution.name,
        institution_address: institution.address,
        booking_date: selectedDate,
        booking_time: selectedSlotData!.time,
        estimated_wait: selectedSlotData!.predictedWait,
        phone: user.phone,
        status: 'upcoming',
      });

      if (error) throw error;

      setTokenNumber(token);
      setIsBooked(true);
      toast.success("Token booked successfully!");

      // Send push notification
      sendLocalNotification(
        "Booking Confirmed! 🎉",
        `Token ${token} for ${service.name} at ${institution.name} on ${formatDate(selectedDate)} at ${selectedSlotData!.time} IST`
      );

      // Send immediate confirmation SMS
      try {
        await supabase.functions.invoke('send-sms', {
          body: {
            phone: user.phone,
            message: `SmartQ Booking Confirmed! Token: ${token}. ${service.name} at ${institution.name} on ${formatDate(selectedDate)} at ${selectedSlotData!.time} IST. Est. wait: ~${selectedSlotData!.predictedWait} min. You'll receive reminders at 1hr, 30min & 15min before your appointment.`,
          },
        });
      } catch (smsErr) {
        console.error('SMS send failed:', smsErr);
        // Non-blocking - booking is still saved
      }
    } catch (err: any) {
      toast.error(err.message || "Booking failed");
    } finally {
      setBooking(false);
    }
  };

  const selectedSlotData = slots.find((s: any) => s.id === selectedSlot);

  if (!service || !institution) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <main className="container max-w-3xl mx-auto px-4 py-20 text-center">
          <p className="text-muted-foreground">Institution not found. Please go back and select one.</p>
          <Button className="mt-4" onClick={() => navigate(-1)}>Go Back</Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="container max-w-3xl mx-auto px-4 py-8">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <AnimatePresence mode="wait">
          {!isBooked ? (
            <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="mb-8">
                <h1 className="font-display text-3xl font-bold mb-1">{institution.name}</h1>
                <p className="text-muted-foreground">{service.name} · {institution.distance} km away</p>
                <p className="text-xs text-muted-foreground mt-1">Current IST: {getISTString()}</p>
              </div>

              {/* Date picker */}
              <div className="mb-8">
                <h2 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" /> Select Date
                </h2>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {dates.map(d => (
                    <button
                      key={d}
                      onClick={() => { setSelectedDate(d); setSelectedSlot(null); }}
                      className={`shrink-0 px-5 py-3 rounded-xl text-sm font-medium transition-all border ${selectedDate === d
                        ? "gradient-primary text-primary-foreground border-transparent shadow-glow"
                        : "bg-card border-border hover:border-primary/30"
                        }`}
                    >
                      {formatDate(d)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time slots */}
              {selectedDate && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                  <h2 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-primary" /> Available Time Slots (IST)
                  </h2>

                  <div className="p-3 rounded-xl bg-accent/10 border border-accent/20 mb-4 flex items-start gap-2">
                    <Zap className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                    <p className="text-sm text-accent">
                      <span className="font-semibold">AI Suggestion:</span> Slots at 09:00 and 15:30 IST have the shortest predicted wait times.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                    {slots.map((slot: any) => (
                      <button
                        key={slot.id}
                        disabled={!slot.available}
                        onClick={() => setSelectedSlot(slot.id)}
                        className={`p-3 rounded-xl text-center transition-all border relative ${!slot.available
                          ? "opacity-40 cursor-not-allowed bg-muted border-border"
                          : selectedSlot === slot.id
                            ? "gradient-primary text-primary-foreground border-transparent shadow-glow"
                            : "bg-card border-border hover:border-primary/30"
                          }`}
                      >
                        <div className="font-semibold text-sm">{slot.time}</div>
                        <div className={`text-xs mt-1 ${selectedSlot === slot.id ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                          ~{slot.predictedWait} min wait
                        </div>
                        {slot.isPeak && slot.available && (
                          <div className="absolute -top-1.5 -right-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 text-warning" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Summary */}
              {selectedSlot && selectedSlotData && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="p-6 rounded-2xl bg-card border border-border mb-6">
                    <h3 className="font-display font-semibold mb-4">Booking Summary</h3>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">Service</span><span className="font-medium">{service.name}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Institution</span><span className="font-medium">{institution.name}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Date</span><span className="font-medium">{formatDate(selectedDate)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Time (IST)</span><span className="font-medium">{selectedSlotData.time}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Est. Wait</span><span className="font-medium">~{selectedSlotData.predictedWait} min</span></div>
                      {user?.phone && <div className="flex justify-between"><span className="text-muted-foreground">SMS Notifications</span><span className="font-medium text-success">Enabled ({user.phone})</span></div>}
                    </div>
                  </div>
                  <Button onClick={handleBook} disabled={booking} className="w-full h-12 gradient-primary text-primary-foreground text-base font-semibold shadow-glow">
                    {booking ? "Booking..." : "Confirm Booking"}
                  </Button>
                </motion.div>
              )}
            </motion.div>
          ) : (
            <motion.div key="token" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-12">
              <div className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-10 h-10 text-success" />
              </div>
              <h2 className="font-display text-3xl font-bold mb-2">Booking Confirmed!</h2>
              <p className="text-muted-foreground mb-8">Your digital queue token has been generated</p>

              <div className="max-w-sm mx-auto p-8 rounded-2xl bg-card border-2 border-primary/20 shadow-lg">
                <div className="text-sm text-muted-foreground mb-1">Token Number</div>
                <div className="font-display text-5xl font-bold text-gradient mb-6">{tokenNumber}</div>
                <div className="space-y-3 text-sm text-left">
                  <div className="flex justify-between"><span className="text-muted-foreground">Service</span><span className="font-medium">{service.name}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Institution</span><span className="font-medium">{institution.name}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Date</span><span className="font-medium">{formatDate(selectedDate)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Time (IST)</span><span className="font-medium">{selectedSlotData?.time}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Est. Wait</span><span className="font-medium">~{selectedSlotData?.predictedWait} min</span></div>
                </div>
                <div className="mt-6 p-3 rounded-xl bg-info/10 text-info text-xs">
                  📱 SMS reminders will be sent 1hr, 30min, and 15min before your appointment (IST).
                </div>
              </div>

              <div className="flex gap-3 mt-8 justify-center">
                <Button onClick={() => navigate("/dashboard")} className="gradient-primary text-primary-foreground shadow-glow">
                  Go to Dashboard
                </Button>
                <Button variant="outline" onClick={() => navigate("/services")}>
                  Book Another
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default BookingPage;
