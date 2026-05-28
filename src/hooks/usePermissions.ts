import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { isMasterRole } from "@/lib/roleHelpers";
import { ROLE_SENSITIVE_ACCESS, type SensitiveDataType } from "@/config/sensitiveDataPermissions";

export interface Permission {
  module: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_export: boolean;
}

export function usePermissions() {
  const { profile, effectiveRole } = useAuth();
  const roleToUse = effectiveRole || profile?.role;
  const isMaster = isMasterRole(roleToUse);
  const isConsultor = roleToUse === "consultor";

  // Para usuários master ou consultores, não precisa buscar permissões granulares do banco
  const { data: rolePermissions = [] } = useQuery({
    queryKey: ["role-permissions", roleToUse],
    queryFn: async () => {
      if (!roleToUse || isMaster || isConsultor) return [];
      const { data, error } = await supabase
        .from("role_permissions")
        .select("*")
        .eq("role", roleToUse);
      if (error) return [];
      return data || [];
    },
    enabled: !!roleToUse && !isMaster && !isConsultor,
    retry: false,
  });

  const { data: userPermissions = [] } = useQuery({
    queryKey: ["user-permissions", profile?.id],
    queryFn: async () => {
      if (!profile?.id || isMaster || isConsultor) return [];
      const { data, error } = await supabase
        .from("user_permissions")
        .select("*")
        .eq("user_id", profile.id);
      if (error) return [];
      return data || [];
    },
    enabled: !!profile?.id && !isMaster && !isConsultor,
    retry: false,
  });

  const getPermission = (module: string): Permission => {
    // LEI VII - Soberania Administrativa
    if (isMaster) {
      return { module, can_view: true, can_create: true, can_edit: true, can_delete: true, can_export: true };
    }

    // Consultores têm visão transversal da sua carteira e relatórios
    if (isConsultor) {
      return { module, can_view: true, can_create: false, can_edit: false, can_delete: false, can_export: true };
    }

    const userPerm = userPermissions.find((p: any) => p.module === module);
    if (userPerm) {
      return {
        module,
        can_view: userPerm.can_view ?? false,
        can_create: userPerm.can_create ?? false,
        can_edit: userPerm.can_edit ?? false,
        can_delete: userPerm.can_delete ?? false,
        can_export: userPerm.can_export ?? false,
      };
    }
    const rolePerm = rolePermissions.find((p: any) => p.module === module);
    if (rolePerm) {
      return {
        module,
        can_view: rolePerm.can_view ?? false,
        can_create: rolePerm.can_create ?? false,
        can_edit: rolePerm.can_edit ?? false,
        can_delete: rolePerm.can_delete ?? false,
        can_export: rolePerm.can_export ?? false,
      };
    }
    return { module, can_view: false, can_create: false, can_edit: false, can_delete: false, can_export: false };
  };

  const canView = (module: string) => isMaster || getPermission(module).can_view;
  const canCreate = (module: string) => isMaster || getPermission(module).can_create;
  const canEdit = (module: string) => isMaster || getPermission(module).can_edit;
  const canDelete = (module: string) => isMaster || getPermission(module).can_delete;
  const canExport = (module: string) => isMaster || getPermission(module).can_export;

  const canViewSensitiveData = (dataType: SensitiveDataType): boolean => {
    if (isMaster || isConsultor) return true;
    const role = roleToUse;
    if (!role) return false;
    const allowed = ROLE_SENSITIVE_ACCESS[role] || [];
    return allowed.includes(dataType);
  };

  return { getPermission, canView, canCreate, canEdit, canDelete, canExport, canViewSensitiveData, rolePermissions, userPermissions };
}
