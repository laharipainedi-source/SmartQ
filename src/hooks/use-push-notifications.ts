import { useState, useEffect, useCallback, useRef } from "react";

export interface PushNotificationState {
  permission: NotificationPermission | "unsupported";
  isSubscribed: boolean;
  requestPermission: () => Promise<void>;
  sendLocalNotification: (title: string, body?: string) => void;
}

export function usePushNotifications(): PushNotificationState {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const hasAutoRequested = useRef(false);

  // Check support & current permission on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("Notification" in window)) {
      setPermission("unsupported");
      return;
    }
    setPermission(Notification.permission);
    if (Notification.permission === "granted") {
      setIsSubscribed(true);
    }
  }, []);

  // Auto-request permission 2 seconds after mount (if not yet granted/denied)
  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "default") return;
    if (hasAutoRequested.current) return;

    const timer = setTimeout(() => {
      hasAutoRequested.current = true;
      Notification.requestPermission().then((result) => {
        setPermission(result);
        if (result === "granted") {
          setIsSubscribed(true);
          // Confirm with a test notification
          try {
            new Notification("SmartQ Notifications Active! 🔔", {
              body: "You'll get booking confirmations & queue reminders.",
              icon: "/icons/icon-192x192.png",
              tag: "welcome-auto",
            });
          } catch { /* ignore */ }
        }
      }).catch(() => { /* browser blocked auto-request */ });
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  const requestPermission = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPermission("unsupported");
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === "granted") {
        setIsSubscribed(true);
        // Send confirmation notification
        try {
          new Notification("SmartQ Notifications Enabled! 🎉", {
            body: "You'll receive booking reminders and queue updates.",
            icon: "/icons/icon-192x192.png",
            tag: "welcome",
          });
        } catch { /* ignore */ }
      }
    } catch (err) {
      console.error("Notification permission error:", err);
    }
  }, []);

  const sendLocalNotification = useCallback(
    (title: string, body?: string) => {
      // Try to send regardless, re-check permission
      if (typeof window === "undefined" || !("Notification" in window)) return;

      const currentPerm = Notification.permission;
      if (currentPerm !== "granted") {
        // Try requesting again
        Notification.requestPermission().then((result) => {
          setPermission(result);
          if (result === "granted") {
            setIsSubscribed(true);
            fireNotification(title, body);
          }
        });
        return;
      }

      fireNotification(title, body);
    },
    []
  );

  return { permission, isSubscribed, requestPermission, sendLocalNotification };
}

function fireNotification(title: string, body?: string) {
  const options: NotificationOptions = {
    body: body || "",
    icon: "/icons/icon-192x192.png",
    tag: `smartq-${Date.now()}`,
    requireInteraction: true,
  };

  // Try service worker first (works in background)
  if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.ready
      .then((reg) => reg.showNotification(title, options))
      .catch(() => {
        // Fallback to Notification API
        try { new Notification(title, options); } catch { /* ignore */ }
      });
  } else {
    // Direct Notification API
    try { new Notification(title, options); } catch { /* ignore */ }
  }
}
