import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

export function QueryErrorHandler() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Listen for auth state changes — detect session expiration
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" || event === "TOKEN_REFRESHED") {
        if (event === "SIGNED_OUT") {
          queryClient.clear();
          toast.info("Sua sessão expirou. Faça login novamente.");
          navigate("/login", { replace: true });
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [queryClient, navigate]);

  return null;
}
