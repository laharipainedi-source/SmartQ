import { usePushNotifications } from "@/hooks/use-push-notifications";
import { Bell, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

const NotificationBanner = () => {
  const { permission, requestPermission } = usePushNotifications();

  // Show for "default" (not yet decided) AND "denied" (blocked — tell user how to fix)
  if (permission === "granted" || permission === "unsupported") return null;

  const isDenied = permission === "denied";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -20, opacity: 0 }}
        className={`w-full border-b ${isDenied
          ? "bg-gradient-to-r from-destructive/10 via-warning/10 to-destructive/10 border-destructive/20"
          : "bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 border-primary/20"
          }`}
      >
        <div className="container max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${isDenied ? "bg-destructive/15" : "bg-primary/15"
              }`}>
              {isDenied ? (
                <ShieldAlert className="w-4.5 h-4.5 text-destructive" />
              ) : (
                <Bell className="w-4.5 h-4.5 text-primary animate-bounce" />
              )}
            </div>
            <div className="min-w-0">
              {isDenied ? (
                <>
                  <p className="text-sm font-semibold text-destructive">
                    ⚠️ Notifications are blocked
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Click the 🔒 icon in your browser address bar → Allow notifications → Refresh
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-foreground">
                    🔔 Enable notifications for SmartQ
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Required for booking confirmations & queue reminders
                  </p>
                </>
              )}
            </div>
          </div>
          {!isDenied && (
            <Button
              size="sm"
              onClick={requestPermission}
              className="h-9 px-5 text-xs font-semibold gradient-primary text-primary-foreground shadow-glow animate-pulse"
            >
              Enable Now
            </Button>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default NotificationBanner;
