export const MASTER_ROLES = ["secretaria_educacao", "desenvolvedor"];

export const isMasterRole = (role?: string | null): boolean =>
  MASTER_ROLES.includes(role || "");
