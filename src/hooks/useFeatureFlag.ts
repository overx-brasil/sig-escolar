import { useState, useEffect } from "react";

export type FeatureFlag = "isAiAgentEnabled" | "isEsgEnabled" | "isPwaEnabled" | "isAuditTrailEnabled";

export function useFeatureFlag(flag: FeatureFlag): boolean {
  const [enabled, setEnabled] = useState<boolean>(true);

  useEffect(() => {
    // 1. Check environment variables
    const envKey = `VITE_FEATURE_FLAG_${flag.toUpperCase()}`;
    const envVal = import.meta.env[envKey];
    if (envVal !== undefined) {
      setEnabled(envVal === "true" || envVal === "1");
      return;
    }

    // 2. Check localStorage (for developer toggles)
    const localVal = localStorage.getItem(`feature_flag_${flag}`);
    if (localVal !== null) {
      setEnabled(localVal === "true");
      return;
    }

    // Default fallbacks
    setEnabled(true);
  }, [flag]);

  return enabled;
}
