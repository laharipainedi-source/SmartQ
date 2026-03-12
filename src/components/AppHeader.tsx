import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { LogOut, User, Zap } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import LocationTimeBar from "@/components/LocationTimeBar";
import NotificationBanner from "@/components/NotificationBanner";

const AppHeader = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return null;

  return (
    <>
      <header className="sticky top-0 z-50 glass border-b border-border/50">
        <div className="container flex items-center justify-between h-16 px-4 mx-auto max-w-5xl">
          <button onClick={() => navigate("/services")} className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center shadow-glow">
              <Zap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-lg text-foreground">SmartQ</span>
          </button>

          <nav className="hidden md:flex items-center gap-1">
            {[
              { path: "/services", label: "Services" },
              { path: "/dashboard", label: "Dashboard" },
            ].map(({ path, label }) => (
              <button
                key={path}
                onClick={() => navigate(path)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${location.pathname === path
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
              <User className="w-4 h-4" />
              <span>{user.name}</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => { logout(); navigate("/"); }}
              className="text-muted-foreground hover:text-destructive"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
        <LocationTimeBar />
      </header>
      <NotificationBanner />
    </>
  );
};

export default AppHeader;
