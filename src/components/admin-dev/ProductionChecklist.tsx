import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Shield, Server, Database, Scale, Activity, Save, ChevronDown, ChevronUp, Rocket } from "lucide-react";
import { ProductionSeedModal } from "./ProductionSeedModal";

interface ChecklistItemDef {
  key: string;
  title: string;
  description: string;
  category: "seguranca" | "infraestrutura" | "dados" | "compliance" | "monitoring";
  whereToConfig: string;
}

const CHECKLIST_ITEMS: ChecklistItemDef[] = [
  { key: "hibp_check", title: "Password HIBP Check", description: "Protege contra senhas vazadas em bases públicas", category: "seguranca", whereToConfig: "Cloud → Users → Auth Settings → Email" },
  { key: "rate_limiting", title: "Rate Limiting", description: "Limitar tentativas de login para prevenir brute-force", category: "seguranca", whereToConfig: "Cloud → Auth Settings → General" },
  { key: "email_confirm", title: "Confirmação de e-mail ativa", description: "Usuários devem confirmar e-mail antes de acessar", category: "seguranca", whereToConfig: "Cloud → Users → Auth Settings → Email" },
  { key: "rls_all_tables", title: "RLS em todas as tabelas", description: "Verificar que todas as tabelas possuem Row Level Security", category: "seguranca", whereToConfig: "Automático (scan de segurança)" },
  { key: "backups", title: "Backups automáticos", description: "Ativar backup diário do banco de dados", category: "infraestrutura", whereToConfig: "Cloud → Overview → Advanced" },
  { key: "instance_size", title: "Instance size adequado", description: "Verificar se a instância suporta a carga esperada", category: "infraestrutura", whereToConfig: "Cloud → Overview → Advanced" },
  { key: "custom_domain", title: "Domínio customizado", description: "Configurar domínio de produção da aplicação", category: "infraestrutura", whereToConfig: "Project Settings → Domains" },
  { key: "email_domain", title: "E-mail domain configurado", description: "Domínio para envio de e-mails de autenticação", category: "infraestrutura", whereToConfig: "Cloud → Emails" },
  { key: "seed_prod", title: "Seed de produção", description: "Escolas, séries e períodos letivos cadastrados", category: "dados", whereToConfig: "Dados → Escolas" },
  { key: "admin_user", title: "Usuário admin criado", description: "Primeiro usuário secretaria_educacao cadastrado", category: "dados", whereToConfig: "Cloud → Users" },
  { key: "lgpd_modal", title: "LGPD consent modal", description: "Modal de consentimento ativo no primeiro login", category: "compliance", whereToConfig: "Automático (código)" },
  { key: "dpo_defined", title: "DPO definido", description: "Encarregado de dados (DPO) nomeado e registrado", category: "compliance", whereToConfig: "Configurações → LGPD" },
  { key: "health_check", title: "Health-check testado", description: "Endpoint de saúde retornando OK", category: "monitoring", whereToConfig: "Painel Dev → Sistema" },
  { key: "alerts_configured", title: "Alertas configurados", description: "Alertas de estoque, frequência e orçamento ativos", category: "monitoring", whereToConfig: "Configurações → Alertas" },
];

const CATEGORY_CONFIG: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  seguranca: { label: "Segurança", icon: <Shield className="h-3.5 w-3.5" />, color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300" },
  infraestrutura: { label: "Infraestrutura", icon: <Server className="h-3.5 w-3.5" />, color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300" },
  dados: { label: "Dados", icon: <Database className="h-3.5 w-3.5" />, color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300" },
  compliance: { label: "Compliance", icon: <Scale className="h-3.5 w-3.5" />, color: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300" },
  monitoring: { label: "Monitoring", icon: <Activity className="h-3.5 w-3.5" />, color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300" },
};

interface DbChecklistItem {
  id: string;
  item_key: string;
  completed: boolean;
  completed_by: string | null;
  completed_at: string | null;
  notes: string | null;
  updated_at: string | null;
}

export function ProductionChecklist() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [seedModalOpen, setSeedModalOpen] = useState(false);

  const { data: dbItems = [], isLoading } = useQuery({
    queryKey: ["production-checklist"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("production_checklist")
        .select("*");
      if (error) throw error;
      return data as DbChecklistItem[];
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ key, completed }: { key: string; completed: boolean }) => {
      const existing = dbItems.find((i) => i.item_key === key);
      if (existing) {
        const { error } = await supabase
          .from("production_checklist")
          .update({
            completed,
            completed_by: completed ? profile?.id : null,
            completed_at: completed ? new Date().toISOString() : null,
          })
          .eq("item_key", key);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("production_checklist")
          .insert({
            item_key: key,
            completed,
            completed_by: completed ? profile?.id : null,
            completed_at: completed ? new Date().toISOString() : null,
          });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["production-checklist"] });
      toast.success("Checklist atualizada!");
    },
    onError: () => toast.error("Erro ao atualizar checklist"),
  });

  const saveNoteMutation = useMutation({
    mutationFn: async ({ key, notes }: { key: string; notes: string }) => {
      const existing = dbItems.find((i) => i.item_key === key);
      if (existing) {
        const { error } = await supabase
          .from("production_checklist")
          .update({ notes })
          .eq("item_key", key);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("production_checklist")
          .insert({ item_key: key, notes });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["production-checklist"] });
      toast.success("Nota salva!");
    },
    onError: () => toast.error("Erro ao salvar nota"),
  });

  const getItemStatus = (key: string) => dbItems.find((i) => i.item_key === key);
  const completedCount = CHECKLIST_ITEMS.filter((item) => getItemStatus(item.key)?.completed).length;
  const progress = Math.round((completedCount / CHECKLIST_ITEMS.length) * 100);

  const categories = ["seguranca", "infraestrutura", "dados", "compliance", "monitoring"] as const;

  if (isLoading) {
    return <div className="text-muted-foreground text-sm py-8 text-center">Carregando checklist...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Progress */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Progresso para Produção</CardTitle>
          <CardDescription>
            {completedCount} de {CHECKLIST_ITEMS.length} itens concluídos ({progress}%)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Progress value={progress} className="h-3" />
        </CardContent>
      </Card>

      {/* Seed Button */}
      {!getItemStatus("seed_prod")?.completed && (
        <Card className="border-dashed border-primary/40">
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">Dados iniciais não populados</p>
              <p className="text-xs text-muted-foreground">Execute o seed para criar admin, disciplinas e calendário</p>
            </div>
            <Button onClick={() => setSeedModalOpen(true)} className="gap-2">
              <Rocket className="h-4 w-4" /> Executar Seed de Produção
            </Button>
          </CardContent>
        </Card>
      )}

      <ProductionSeedModal
        open={seedModalOpen}
        onOpenChange={setSeedModalOpen}
        onSuccess={() => {
          setSeedModalOpen(false);
          queryClient.invalidateQueries({ queryKey: ["production-checklist"] });
        }}
      />

      {/* Items by category */}
      {categories.map((cat) => {
        const catItems = CHECKLIST_ITEMS.filter((i) => i.category === cat);
        const catConfig = CATEGORY_CONFIG[cat];
        return (
          <Card key={cat}>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                {catConfig.icon}
                <CardTitle className="text-base">{catConfig.label}</CardTitle>
                <Badge variant="outline" className="ml-auto text-xs">
                  {catItems.filter((i) => getItemStatus(i.key)?.completed).length}/{catItems.length}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-1 pt-0">
              {catItems.map((item) => {
                const status = getItemStatus(item.key);
                const isCompleted = status?.completed ?? false;
                const isExpanded = expandedItem === item.key;
                const currentNote = noteDrafts[item.key] ?? status?.notes ?? "";

                return (
                  <div key={item.key} className="border rounded-lg p-3">
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={isCompleted}
                        onCheckedChange={(checked) =>
                          toggleMutation.mutate({ key: item.key, completed: !!checked })
                        }
                        className="mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`font-medium text-sm ${isCompleted ? "line-through text-muted-foreground" : ""}`}>
                            {item.title}
                          </span>
                          <Badge className={`text-[10px] px-1.5 py-0 ${catConfig.color} border-0`}>
                            {item.whereToConfig}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                        {isCompleted && status?.completed_at && (
                          <p className="text-[10px] text-muted-foreground mt-1">
                            ✅ Concluído em {format(new Date(status.completed_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0 shrink-0"
                        onClick={() => setExpandedItem(isExpanded ? null : item.key)}
                      >
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </Button>
                    </div>
                    {isExpanded && (
                      <div className="mt-3 ml-7 space-y-2">
                        <Textarea
                          placeholder="Adicionar notas sobre esta configuração..."
                          value={currentNote}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [item.key]: e.target.value }))
                          }
                          className="text-xs min-h-[60px]"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs gap-1"
                          onClick={() => saveNoteMutation.mutate({ key: item.key, notes: currentNote })}
                        >
                          <Save className="h-3 w-3" /> Salvar nota
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
