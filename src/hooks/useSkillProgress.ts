import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { MSG } from "@/lib/humanMessages";

export function useSkillProgress() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Buscar progresso do aluno/professor
  const { data: progress, isLoading } = useQuery({
    queryKey: ["skill-progress", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("skill_progress")
        .select(`
          *,
          skill:skill_catalog(*)
        `)
        .eq("user_id", user?.id);

      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
    staleTime: 1000 * 60 * 5, // 5 minutos (Lei IV)
  });

  // Atualizar progresso (Atomic Update)
  const updateProgress = useMutation({
    mutationFn: async ({ skillId, score }: { skillId: string; score: number }) => {
      const { data, error } = await supabase.rpc("update_skill_score", {
        p_user_id: user?.id,
        p_skill_id: skillId,
        p_score: score
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skill-progress"] });
      toast.success(MSG.SAVED);
    },
    onError: () => toast.error(MSG.SAVE_ERROR),
  });

  return {
    progress,
    isLoading,
    updateProgress
  };
}
