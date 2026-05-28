import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Bell, Save } from "lucide-react";

export default function AlertConfigTab() {
  const queryClient = useQueryClient();
  const [consecutive, setConsecutive] = useState(3);
  const [monthly, setMonthly] = useState(5);

  const { data: config, isLoading } = useQuery({
    queryKey: ["alert-config-global"],
    queryFn: async () => {
      const { data } = await supabase
        .from("alert_configs")
        .select("*")
        .is("school_id", null)
        .eq("is_active", true)
        .maybeSingle();
      if (data) {
        setConsecutive(data.consecutive_absences_threshold);
        setMonthly(data.monthly_absences_threshold);
      }
      return data;
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      if (config?.id) {
        const { error } = await supabase
          .from("alert_configs")
          .update({ consecutive_absences_threshold: consecutive, monthly_absences_threshold: monthly })
          .eq("id", config.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("alert_configs")
          .insert({ consecutive_absences_threshold: consecutive, monthly_absences_threshold: monthly, school_id: null });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alert-config-global"] });
      toast.success("Configuração de alertas salva!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Bell className="h-5 w-5" />Alertas de Infrequência</CardTitle>
        <CardDescription>Defina os limiares para geração automática de casos de Busca Ativa</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Faltas consecutivas (padrão: 3)</label>
            <Input type="number" min={1} max={30} value={consecutive} onChange={e => setConsecutive(Number(e.target.value))} />
            <p className="text-xs text-muted-foreground">Aluno com X faltas seguidas gera caso automaticamente</p>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Faltas no mês (padrão: 5)</label>
            <Input type="number" min={1} max={30} value={monthly} onChange={e => setMonthly(Number(e.target.value))} />
            <p className="text-xs text-muted-foreground">Aluno com X faltas alternadas no mês gera alerta</p>
          </div>
        </div>
        <Button onClick={() => save.mutate()} disabled={save.isPending}>
          <Save className="h-4 w-4 mr-2" />Salvar Configuração
        </Button>
      </CardContent>
    </Card>
  );
}
