import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface Badge {
  id: string;
  name: string;
  emoji: string;
  description: string;
  earned_at: string;
}

interface GamificationData {
  id: string;
  teacher_user_id: string;
  points: number;
  level: number;
  streak_days: number;
  last_activity_date: string | null;
  badges: Badge[];
  updated_at: string;
}

const BADGE_DEFINITIONS = [
  { id: "dedicado", name: "Dedicado", emoji: "🔥", description: "5 dias consecutivos", threshold: { streak: 5 } },
  { id: "mestre_consistencia", name: "Mestre da Consistência", emoji: "⭐", description: "30 dias consecutivos", threshold: { streak: 30 } },
  { id: "olho_atento", name: "Olho Atento", emoji: "👁️", description: "100 observações registradas", threshold: { observations: 100 } },
  { id: "mestre_relatorio", name: "Mestre do Relatório", emoji: "📊", description: "Gerou 10 relatórios consolidados", threshold: { reports: 10 } },
  { id: "pontualidade_fnde", name: "Selo FNDE de Pontualidade", emoji: "⚡", description: "Frequências fechadas em tempo recorde", threshold: { punctuality: 10 } },
  { id: "educador_nota_10", name: "Educador Nota 10", emoji: "🏆", description: "Alcançou nível 10", threshold: { level: 10 } },
];

export function useTeacherGamification() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const userId = session?.user?.id;

  const { data: gamification, isLoading } = useQuery({
    queryKey: ["teacher-gamification", userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from("teacher_gamification")
        .select("*")
        .eq("teacher_user_id", userId)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        // Create initial record
        const { data: newData, error: insertError } = await supabase
          .from("teacher_gamification")
          .insert({ teacher_user_id: userId })
          .select()
          .single();
        if (insertError) throw insertError;
        return { ...newData, badges: [] as Badge[] } as GamificationData;
      }
      return { ...data, badges: (data.badges || []) as unknown as Badge[] } as GamificationData;
    },
    enabled: !!userId,
  });

  const addPoints = useMutation({
    mutationFn: async ({ points, action }: { points: number; action: string }) => {
      if (!userId || !gamification) return;

      const today = new Date().toISOString().split("T")[0];
      const lastDate = gamification.last_activity_date;
      const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];

      let newStreak = gamification.streak_days;
      if (lastDate === yesterday) {
        newStreak += 1;
      } else if (lastDate !== today) {
        newStreak = 1;
      }

      const newPoints = gamification.points + points;
      const newLevel = Math.floor(newPoints / 100) + 1;

      // Check for new badges
      const currentBadges = [...gamification.badges];
      const earnedIds = new Set(currentBadges.map((b) => b.id));

      for (const def of BADGE_DEFINITIONS) {
        if (earnedIds.has(def.id)) continue;
        const t = def.threshold;
        if (
          ("streak" in t && newStreak >= t.streak) ||
          ("points" in t && newPoints >= t.points) ||
          ("level" in t && newLevel >= t.level)
        ) {
          currentBadges.push({
            id: def.id,
            name: def.name,
            emoji: def.emoji,
            description: def.description,
            earned_at: new Date().toISOString(),
          });
        }
      }

      const { error } = await supabase
        .from("teacher_gamification")
        .update({
          points: newPoints,
          level: newLevel,
          streak_days: newStreak,
          last_activity_date: today,
          badges: currentBadges as any,
          updated_at: new Date().toISOString(),
        })
        .eq("teacher_user_id", userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teacher-gamification"] });
    },
  });

  return {
    gamification,
    isLoading,
    addPoints: addPoints.mutate,
    badgeDefinitions: BADGE_DEFINITIONS,
    xpToNextLevel: gamification ? 100 - (gamification.points % 100) : 100,
    xpProgress: gamification ? gamification.points % 100 : 0,
  };
}
