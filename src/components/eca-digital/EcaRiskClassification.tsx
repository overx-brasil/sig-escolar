import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import QueryStateHandler from "@/components/QueryStateHandler";
import { useAuth } from "@/contexts/AuthContext";
import { logAudit } from "@/lib/auditLog";
import { toast } from "sonner";
import { Plus, ShieldAlert, ShieldCheck, Shield } from "lucide-react";
import { SelectGroup, SelectLabel } from "@/components/ui/select";
import { useState } from "react";
import { useSchoolSelector } from "@/hooks/useSchoolSelector";
import { SchoolSelector } from "@/components/professor/SchoolSelector";

const BASES_LEGAIS = [
  { group: "Lei 15.211/2025 (ECA Digital)", value: "Art. 3º, Lei 15.211/2025 — Direitos fundamentais digitais", label: "Art. 3º — Direitos fundamentais digitais" },
  { group: "Lei 15.211/2025 (ECA Digital)", value: "Art. 5º, Lei 15.211/2025 — Proteção contra exploração comercial", label: "Art. 5º — Proteção contra exploração comercial" },
  { group: "Lei 15.211/2025 (ECA Digital)", value: "Art. 7º, Lei 15.211/2025 — Verificação de idade", label: "Art. 7º — Verificação de idade" },
  { group: "Lei 15.211/2025 (ECA Digital)", value: "Art. 10, Lei 15.211/2025 — Transparência algorítmica", label: "Art. 10 — Transparência algorítmica" },
  { group: "Lei 15.211/2025 (ECA Digital)", value: "Art. 12, Lei 15.211/2025 — Design apropriado à idade", label: "Art. 12 — Design apropriado à idade" },
  { group: "Lei 15.211/2025 (ECA Digital)", value: "Art. 15, Lei 15.211/2025 — Relatório de impacto", label: "Art. 15 — Relatório de impacto" },
  { group: "Decreto 12.880/2026", value: "Art. 4º, Decreto 12.880/2026 — Classificação de risco", label: "Art. 4º — Classificação de risco" },
  { group: "Decreto 12.880/2026", value: "Art. 8º, Decreto 12.880/2026 — Proporcionalidade no tratamento", label: "Art. 8º — Proporcionalidade no tratamento" },
  { group: "Decreto 12.880/2026", value: "Art. 12, Decreto 12.880/2026 — Medidas de mitigação", label: "Art. 12 — Medidas de mitigação" },
  { group: "Decreto 12.880/2026", value: "Art. 18, Decreto 12.880/2026 — Auditoria de conformidade", label: "Art. 18 — Auditoria de conformidade" },
  { group: "Decreto 12.880/2026", value: "Art. 24, I, Decreto 12.880/2026 — Obrigações dos provedores", label: "Art. 24, I — Obrigações dos provedores" },
  { group: "Decreto 12.880/2026", value: "Art. 30, Decreto 12.880/2026 — Sanções administrativas", label: "Art. 30 — Sanções administrativas" },
  { group: "LGPD (Lei 13.709/2018)", value: "Art. 14, LGPD — Tratamento de dados de crianças", label: "Art. 14 — Tratamento de dados de crianças" },
  { group: "LGPD (Lei 13.709/2018)", value: "Art. 7º, LGPD — Bases legais de tratamento", label: "Art. 7º — Bases legais de tratamento" },
  { group: "LGPD (Lei 13.709/2018)", value: "Art. 46, LGPD — Segurança e boas práticas", label: "Art. 46 — Segurança e boas práticas" },
  { group: "CF/1988", value: "Art. 227, CF/1988 — Proteção integral", label: "Art. 227 — Proteção integral" },
];

const BASES_LEGAIS_GROUPS = [...new Set(BASES_LEGAIS.map(b => b.group))];

const RISK_CONFIG = {
  baixo: { label: "Baixo", icon: ShieldCheck, color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400" },
  medio: { label: "Médio", icon: Shield, color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" },
  alto: { label: "Alto", icon: ShieldAlert, color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" },
};

const MODULES = [
  "Aulas Remotas",
  "Biblioteca Digital",
  "Avaliações Online",
  "Comunicados",
  "Portal do Responsável",
  "Matrícula Online",
  "Agente IA",
];

const STATUS_LABELS: Record<string, string> = { conforme: "Conforme", em_andamento: "Em andamento", pendente: "Pendente" };

export default function EcaRiskClassification() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [baseLegalOutro, setBaseLegalOutro] = useState("");
  const [form, setForm] = useState({ module_name: "", requirement: "", category: "privacidade", risk_level: "medio", base_legal: "", evidence_notes: "" });

  const { isMaster, schools, selectedSchoolId, setSelectedSchoolId, effectiveSchoolId, hasSchool } = useSchoolSelector();

  const isSecretaria = profile?.role === "secretaria_educacao" || profile?.role === "desenvolvedor";

  const { data = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["eca-compliance-items", effectiveSchoolId],
    queryFn: async () => {
      let query = supabase.from("eca_compliance_items").select("*, schools(name)").order("risk_level", { ascending: false });
      if (effectiveSchoolId) {
        query = query.eq("school_id", effectiveSchoolId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
  });

  const getBaseLegalForSave = () => form.base_legal === "outro" ? baseLegalOutro : form.base_legal;

  const insertMutation = useMutation({
    mutationFn: async (values: typeof form) => {
      if (!effectiveSchoolId) throw new Error("Selecione uma escola");
      const { error } = await supabase.from("eca_compliance_items").insert({
        ...values,
        base_legal: getBaseLegalForSave(),
        responsible_user_id: profile?.id,
        status: "pendente",
        school_id: effectiveSchoolId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["eca-compliance-items"] });
      logAudit({ action: "CREATE", table_name: "eca_compliance_items", module: "eca_digital", new_values: { ...form, base_legal: getBaseLegalForSave(), school_id: effectiveSchoolId } });
      toast.success("Avaliação de risco registrada!");
      setOpen(false);
      setBaseLegalOutro("");
      setForm({ module_name: "", requirement: "", category: "privacidade", risk_level: "medio", base_legal: "", evidence_notes: "" });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao registrar avaliação."),
  });

  return (
    <div className="space-y-6">
      {isMaster && (
        <SchoolSelector schools={schools} value={selectedSchoolId} onChange={setSelectedSchoolId} />
      )}

      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Classificação de Risco por Módulo</h3>
        {isSecretaria && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" disabled={!hasSchool}><Plus className="h-4 w-4 mr-1" /> Nova Avaliação</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Registrar Avaliação de Risco</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Módulo</Label>
                  <Select value={form.module_name} onValueChange={v => setForm(f => ({ ...f, module_name: v }))}>
                    <SelectTrigger><SelectValue placeholder="Selecione o módulo" /></SelectTrigger>
                    <SelectContent>
                      {MODULES.map(m => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Requisito</Label><Input value={form.requirement} onChange={e => setForm(f => ({ ...f, requirement: e.target.value }))} placeholder="Descrição do requisito" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Categoria</Label>
                    <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="proporcionalidade">Proporcionalidade</SelectItem>
                        <SelectItem value="acuracia">Acurácia</SelectItem>
                        <SelectItem value="privacidade">Privacidade</SelectItem>
                        <SelectItem value="inclusao">Inclusão</SelectItem>
                        <SelectItem value="transparencia">Transparência</SelectItem>
                        <SelectItem value="interoperabilidade">Interoperabilidade</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Nível de Risco</Label>
                    <Select value={form.risk_level} onValueChange={v => setForm(f => ({ ...f, risk_level: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="baixo">Baixo</SelectItem>
                        <SelectItem value="medio">Médio</SelectItem>
                        <SelectItem value="alto">Alto</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Base Legal</Label>
                  <Select value={form.base_legal === "outro" || (!BASES_LEGAIS.some(b => b.value === form.base_legal) && form.base_legal) ? "outro" : form.base_legal} onValueChange={v => {
                    if (v === "outro") {
                      setForm(f => ({ ...f, base_legal: "outro" }));
                    } else {
                      setForm(f => ({ ...f, base_legal: v }));
                    }
                  }}>
                    <SelectTrigger><SelectValue placeholder="Selecione a base legal" /></SelectTrigger>
                    <SelectContent>
                      {BASES_LEGAIS_GROUPS.map(group => (
                        <SelectGroup key={group}>
                          <SelectLabel className="font-bold text-xs text-muted-foreground">{group}</SelectLabel>
                          {BASES_LEGAIS.filter(b => b.group === group).map(b => (
                            <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>
                          ))}
                        </SelectGroup>
                      ))}
                      <SelectItem value="outro">Outro (especificar)</SelectItem>
                    </SelectContent>
                  </Select>
                  {form.base_legal === "outro" && (
                    <Input className="mt-2" value={baseLegalOutro} onChange={e => setBaseLegalOutro(e.target.value)} placeholder="Especifique a base legal..." />
                  )}
                </div>
                <div><Label>Evidências / Justificativa</Label><Textarea value={form.evidence_notes} onChange={e => setForm(f => ({ ...f, evidence_notes: e.target.value }))} /></div>
                <Button onClick={() => insertMutation.mutate(form)} disabled={!form.module_name || !form.requirement || insertMutation.isPending} className="w-full">
                  {insertMutation.isPending ? "Salvando..." : "Registrar"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <QueryStateHandler isLoading={isLoading} isError={isError} error={error} onRetry={() => refetch()} isEmpty={data.length === 0} emptyMessage="Nenhuma avaliação de risco cadastrada">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  {isMaster && <TableHead>Escola</TableHead>}
                  <TableHead>Módulo</TableHead>
                  <TableHead>Requisito</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Risco</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Base Legal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((item: any) => {
                  const risk = RISK_CONFIG[item.risk_level as keyof typeof RISK_CONFIG] || RISK_CONFIG.medio;
                  const RiskIcon = risk.icon;
                  return (
                    <TableRow key={item.id}>
                      {isMaster && <TableCell className="text-sm">{(item.schools as any)?.name || "—"}</TableCell>}
                      <TableCell className="font-medium">{item.module_name}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{item.requirement}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs capitalize">{item.category}</Badge></TableCell>
                      <TableCell><Badge className={`${risk.color} border-0`}><RiskIcon className="h-3 w-3 mr-1" />{risk.label}</Badge></TableCell>
                      <TableCell><Badge variant="secondary" className="text-xs">{STATUS_LABELS[item.status] || item.status}</Badge></TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[150px] truncate">{item.base_legal || "—"}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </QueryStateHandler>
    </div>
  );
}
