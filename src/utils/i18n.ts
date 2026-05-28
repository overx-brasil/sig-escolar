// i18n Internationalization Service
// Provides translation mappings (PT-BR, EN, ES) for Latin American expansion

export const translations = {
  pt: {
    welcome: "Bem-vindo ao SigEscolar",
    loading: "Carregando...",
    save: "Salvar",
    delete: "Excluir",
    cancel: "Cancelar",
    error: "Erro inesperado",
  },
  en: {
    welcome: "Welcome to SigEscolar",
    loading: "Loading...",
    save: "Save",
    delete: "Delete",
    cancel: "Cancel",
    error: "Unexpected error",
  },
  es: {
    welcome: "Bienvenido a SigEscolar",
    loading: "Cargando...",
    save: "Guardar",
    delete: "Eliminar",
    cancel: "Cancelar",
    error: "Error inesperado",
  }
};

export type Locale = "pt" | "en" | "es";

export function t(key: keyof typeof translations["pt"], locale: Locale = "pt"): string {
  const translationsForLocale = translations[locale] || translations["pt"];
  return translationsForLocale[key] || translations["pt"][key] || String(key);
}
