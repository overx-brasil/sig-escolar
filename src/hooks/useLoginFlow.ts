import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const REDIRECT_MAP: Record<string, string> = {
  super_master: "/", // Mudado temporariamente do super-admin
  desenvolvedor: "/", // Redirecionando para Dashboard da Secretaria ao invés do Super Admin
  consultor: "/", // Temporário
  secretaria_educacao: "/",
  diretor: "/",
  secretario_escolar: "/",
  coordenador_pedagogico: "/",
  professor: "/professor/turmas",
  pai_responsavel: "/responsavel/filhos",
  nutricionista: "/merenda",
  bibliotecario: "/biblioteca",
  coordenador_transporte: "/transporte",
  contador: "/financeiro",
  monitor: "/frequencia",
  presidente_cae: "/merenda",
  conselheiro_fundeb: "/fundeb",
};

export function useLoginFlow() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const location = useLocation();

  useEffect(() => {
    if (!user || !profile) return;

    // 1. Registrar sessão (apenas se não for mock)
    const isMock = user.id.startsWith("mock");
    if (!isMock) {
      // Evita registrar a mesma sessão várias vezes no mesmo reload
      const sessionKey = `session_logged_${user.id}`;
      if (!sessionStorage.getItem(sessionKey)) {
        registrarSessao(user.id, profile.role);
        sessionStorage.setItem(sessionKey, "true");

        // 2. Incrementar login_count
        supabase.from("profiles").update({
          last_login_at: new Date().toISOString(),
          login_count: (profile?.login_count || 0) + 1
        }).eq("id", profile?.id);
      }
    }

    // 3. Redirect por perfil (APENAS se estiver na raiz ou no login, para não prender o usuário)
    if (location.pathname === "/" || location.pathname === "/login") {
      const destino = REDIRECT_MAP[profile.role] || "/";
      if (location.pathname !== destino) {
        navigate(destino, { replace: true });
      }
    }

  }, [user, profile, navigate, location.pathname]);

  return {
    isFirstLogin: profile?.first_login === true,
    needsTwoFactor: ["super_master", "desenvolvedor"].includes(profile?.role || "")
      && !profile?.two_factor_enabled,
    role: profile?.role,
  };
}

async function registrarSessao(userId: string, role: string) {
  try {
    await supabase.from("login_sessions").insert({
      user_id: userId,
      login_method: "email",
      portal: ["super_master", "desenvolvedor", "consultor"].includes(role)
        ? "admin" : "municipal",
    });
  } catch (err) {
    console.error("Erro ao registrar sessão:", err);
  }
}
