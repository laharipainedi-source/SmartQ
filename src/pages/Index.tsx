import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";
import { useEffect } from "react";

const Index = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  useEffect(() => {
    if (user) navigate("/services", { replace: true });
    else navigate("/", { replace: true });
  }, [user, navigate]);

  return null;
};

export default Index;
