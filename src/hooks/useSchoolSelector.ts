import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { isMasterRole } from "@/lib/roleHelpers";

export function useSchoolSelector() {
  const { profile } = useAuth();
  const isMaster = isMasterRole(profile?.role);
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>("");

  const { data: schools } = useQuery({
    queryKey: ["all-schools-selector"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("schools")
        .select("id, name")
        .order("name");
      if (error) throw error;
      return data;
    },
    enabled: isMaster,
  });

  const effectiveSchoolId = isMaster ? selectedSchoolId : profile?.school_id;

  return {
    isMaster,
    schools,
    selectedSchoolId,
    setSelectedSchoolId,
    effectiveSchoolId,
    hasSchool: !!effectiveSchoolId,
  };
}
