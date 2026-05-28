import { useState, useCallback } from "react";
import { t, Locale, translations } from "@/utils/i18n";

export function useI18n() {
  const [locale, setLocale] = useState<Locale>(() => {
    return (localStorage.getItem("sigc-locale") as Locale) || "pt";
  });

  const translate = useCallback(
    (key: keyof typeof translations["pt"]) => {
      return t(key, locale);
    },
    [locale]
  );

  const changeLocale = useCallback((newLocale: Locale) => {
    setLocale(newLocale);
    localStorage.setItem("sigc-locale", newLocale);
  }, []);

  return { t: translate, locale, changeLocale };
}
