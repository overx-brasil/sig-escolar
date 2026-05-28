import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { SIDEBAR_MENUS, MenuGroup } from "@/config/sidebarMenus";

const ESCOLA_ROLES = ["diretor", "secretario_escolar", "coordenador_pedagogico"];

export function useSidebarMenu(): MenuGroup[] {
  const { profile, effectiveRole } = useAuth();
  const role = effectiveRole || profile?.role || "professor";

  return useMemo(() => {
    if (SIDEBAR_MENUS[role]) return SIDEBAR_MENUS[role];
    if (ESCOLA_ROLES.includes(role)) return SIDEBAR_MENUS["secretaria_educacao"] || [];
    return SIDEBAR_MENUS["professor"]; // fallback seguro
  }, [role]);
}
