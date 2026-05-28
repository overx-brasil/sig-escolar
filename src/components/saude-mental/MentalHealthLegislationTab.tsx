import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MetricKPICard } from "@/components/dashboard/MetricKPICard";
import { cn } from "@/lib/utils";
import { 
  Scale, 
  FileText, 
  Building2, 
  GraduationCap, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  MinusCircle, 
  Eye, 
  Download, 
  ClipboardCheck, 
  Loader2, 
  FileDown, 
  ArrowRight 
} from "lucide-react";
import { toast } from "sonner";
import { exportToCsv } from "@/lib/exportCsv";
import { generateCompliancePdf } from "@/lib/pdfComplianceReport";

// ---------- Law definitions with obligation keys ----------
const LAWS = [
  {
    key: "13935_2019",
    icon: Scale,
    title: "Lei nº 13.935/2019",
    status: "Em vigor",
    statusColor: "bg-green-600",
    summary: "Determina que o Poder Público assegure atendimento psicológico e de serviço social aos alunos da rede pública de educação básica.",
    obligations: [
      { key: "has_psychologist", label: "Equipes multiprofissionais com psicólogos e assistentes sociais nas redes de ensino" },
      { key: "implementation_deadline", label: "Prazo de 1 ano para implementação (já expirado)" },
      { key: "individual_collective_care", label: "Atendimento individual e coletivo dos estudantes" },
    ],
    sigescolar: [
      "Módulo de Triagem Socioemocional para detecção precoce",
      "Registro de atendimentos e acompanhamento longitudinal",
      "Relatórios de cobertura profissional por escola",
    ],
  },
  {
    key: "14819_2024",
    icon: FileText,
    title: "Lei nº 14.819/2024",
    status: "Em vigor",
    statusColor: "bg-green-600",
    summary: "Institui a Política Nacional de Atenção Psicossocial nas Comunidades Escolares, com articulação entre educação, saúde (PSE/RAPS) e assistência social (SUAS).",
    obligations: [
      { key: "psychosocial_promotion", label: "Promoção, prevenção e atenção psicossocial nas escolas" },
      { key: "intersectoral_articulation", label: "Articulação com PSE, RAPS/SUS e SUAS" },
      { key: "professional_training", label: "Capacitação de profissionais da educação" },
      { key: "mental_health_monitoring", label: "Monitoramento de indicadores de saúde mental" },
    ],
    sigescolar: [
      "Protocolo interinstitucional (Kanban) escola ↔ UBS/CAPS/CRAS",
      "Dashboard de indicadores em tempo real",
      "Registro de capacitações docentes em saúde mental",
    ],
  },
  {
    key: "pl4057_2023",
    icon: Building2,
    title: "PL 4057/2023",
    status: "Em tramitação",
    statusColor: "bg-yellow-500",
    summary: "Estabelece serviços de psicologia obrigatórios em instituições com 400+ alunos e cria o selo 'Instituição Amiga da Saúde Mental' (validade 3 anos).",
    obligations: [
      { key: "mandatory_psychologist_400", label: "Psicólogo obrigatório em escolas com mais de 400 alunos" },
      { key: "multiprofessional_teams", label: "Equipes multiprofissionais em escolas públicas" },
      { key: "indicator_monitoring", label: "Monitoramento de: desempenho, evasão, bullying, depressão, automutilação e suicídio" },
      { key: "mental_health_seal", label: "Selo 'Instituição Amiga da Saúde Mental' com critérios verificáveis" },
    ],
    sigescolar: [
      "Checklist de 12 itens detecta todos os indicadores exigidos pelo PL",
      "Painel do Selo com critérios verificáveis e score por escola",
      "Alertas automáticos para casos críticos",
      "Comparativo entre escolas para planejamento da rede",
    ],
  },
  {
    key: "14254_2021",
    icon: GraduationCap,
    title: "Lei nº 14.254/2021",
    status: "Em vigor",
    statusColor: "bg-green-600",
    summary: "Institui acompanhamento integral para educandos com dislexia, TDAH ou outro transtorno de aprendizagem, pela escola em articulação com a rede de saúde.",
    obligations: [
      { key: "early_identification", label: "Identificação precoce de sinais de transtornos de aprendizagem" },
      { key: "specialized_referral", label: "Encaminhamento do educando para diagnóstico especializado" },
      { key: "school_therapeutic_support", label: "Apoio educacional e terapêutico especializado na escola" },
      { key: "teacher_training", label: "Capacitação continuada de professores para detecção e manejo" },
      { key: "school_health_articulation", label: "Articulação entre escola e rede de saúde (PSE/SUS)" },
    ],
    sigescolar: [
      "Triagem socioemocional com indicadores específicos de TDAH e dislexia",
      "Protocolo de encaminhamento escola–saúde via Kanban interinstitucional",
      "Registro de intervenções terapêuticas e acompanhamento longitudinal",
      "Relatórios de capacitação docente em transtornos de aprendizagem",
    ],
  },
];

type ComplianceStatus = "nao_iniciado" | "em_andamento" | "implementado" | "nao_aplicavel";

interface ComplianceRow {
  id: string;
  school_id: string;
  law_key: string;
  obligation_key: string;
  obligation_label: string;
  status: ComplianceStatus;
  evidence_note: string | null;
  responsible_name: string | null;
  updated_at: string | null;
}

const STATUS_CONFIG: Record<ComplianceStatus, { label: string; icon: typeof CheckCircle2; color: string }> = {
  nao_iniciado: { label: "Não Iniciado", icon: XCircle, color: "text-destructive" },
  em_andamento: { label: "Em Andamento", icon: Clock, color: "text-yellow-600" },
  implementado: { label: "Implementado", icon: CheckCircle2, color: "text-green-600" },
  nao_aplicavel: { label: "N/A", icon: MinusCircle, color: "text-muted-foreground" },
};

// ---------- Hook for compliance data ----------
function useComplianceData() {
  return useQuery({
    queryKey: ["mental-health-compliance"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mental_health_law_compliance")
        .select("*, schools!inner(name)");
      if (error) throw error;
      return data as (ComplianceRow & { schools: { name: string } })[];
    },
  });
}

function useSchoolsList() {
  return useQuery({
    queryKey: ["schools-list-compact"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("schools")
        .select("id, name")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
  });
}

// ---------- Consolidated Panel ----------
function ComplianceOverviewPanel({
  complianceData,
  schools,
  onViewLaw,
}: {
  complianceData: (ComplianceRow & { schools: { name: string } })[];
  schools: { id: string; name: string }[];
  onViewLaw: (lawKey: string) => void;
}) {
  const totalSchools = schools.length;

  const getLawStats = (lawKey: string) => {
    const law = LAWS.find((l) => l.key === lawKey)!;
    const obligationKeys = law.obligations.map((o) => o.key);
    let compliantSchools = 0;

    for (const school of schools) {
      const schoolRecords = complianceData.filter(
        (r) => r.school_id === school.id && r.law_key === lawKey
      );
      const allImplemented = obligationKeys.every((ok) => {
        const rec = schoolRecords.find((r) => r.obligation_key === ok);
        return rec && (rec.status === "implementado" || rec.status === "nao_aplicavel");
      });
      if (allImplemented && schoolRecords.length > 0) compliantSchools++;
    }

    const pct = totalSchools > 0 ? Math.round((compliantSchools / totalSchools) * 100) : 0;
    return { compliantSchools, pct };
  };

  const _getTrafficColor = (pct: number) => {
    if (pct >= 75) return "text-green-600";
    if (pct >= 40) return "text-yellow-600";
    return "text-destructive";
  };

  const _getTrafficBg = (pct: number) => {
    if (pct >= 75) return "bg-green-50 border-green-200";
    if (pct >= 40) return "bg-yellow-50 border-yellow-200";
    return "bg-red-50 border-red-200";
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {LAWS.map((law) => {
        const { compliantSchools, pct } = getLawStats(law.key);
        const color = pct >= 75 ? "emerald" : pct >= 40 ? "amber" : "rose";
        return (
          <div key={law.key} onClick={() => onViewLaw(law.key)} className="cursor-pointer group">
            <MetricKPICard
              label={law.title}
              value={`${pct}%`}
              icon={law.icon}
              trend={{ value: pct, isPositive: pct >= 50 }}
              color={color as any}
              className="bg-white/50 backdrop-blur-md rounded-[2rem] hover:bg-white transition-all shadow-premium"
            />
          </div>
        );
      })}
    </div>
  );
}

// ---------- Detail Dialog (per law, all schools) ----------
function LawDetailDialog({
  lawKey,
  open,
  onOpenChange,
  complianceData,
  schools,
}: {
  lawKey: string | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  complianceData: (ComplianceRow & { schools: { name: string } })[];
  schools: { id: string; name: string }[];
}) {
  if (!lawKey) return null;
  const law = LAWS.find((l) => l.key === lawKey)!;

  const handleExportCsv = () => {
    const headers = ["Escola", ...law.obligations.map((o) => o.label), "% Conformidade"];
    const rows = schools.map((school) => {
      const cols = law.obligations.map((ob) => {
        const rec = complianceData.find(
          (r) => r.school_id === school.id && r.law_key === lawKey && r.obligation_key === ob.key
        );
        return rec ? STATUS_CONFIG[rec.status as ComplianceStatus]?.label ?? "Não Iniciado" : "Não Iniciado";
      });
      const implemented = law.obligations.filter((ob) => {
        const rec = complianceData.find(
          (r) => r.school_id === school.id && r.law_key === lawKey && r.obligation_key === ob.key
        );
        return rec && (rec.status === "implementado" || rec.status === "nao_aplicavel");
      }).length;
      const pct = Math.round((implemented / law.obligations.length) * 100);
      return [school.name, ...cols, `${pct}%`];
    });
    exportToCsv(`conformidade_${lawKey}.csv`, headers, rows);
    toast.success("CSV exportado com sucesso!");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Conformidade — {law.title}
          </DialogTitle>
        </DialogHeader>
        <div className="flex justify-end mb-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4 mr-1" /> Exportar CSV
          </Button>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[180px]">Escola</TableHead>
                {law.obligations.map((ob) => (
                  <TableHead key={ob.key} className="text-center min-w-[100px] text-xs">
                    {ob.label.length > 40 ? ob.label.slice(0, 40) + "…" : ob.label}
                  </TableHead>
                ))}
                <TableHead className="text-center">%</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {schools.map((school) => {
                const implemented = law.obligations.filter((ob) => {
                  const rec = complianceData.find(
                    (r) => r.school_id === school.id && r.law_key === lawKey && r.obligation_key === ob.key
                  );
                  return rec && (rec.status === "implementado" || rec.status === "nao_aplicavel");
                }).length;
                const pct = Math.round((implemented / law.obligations.length) * 100);
                return (
                  <TableRow key={school.id}>
                    <TableCell className="font-medium text-sm">{school.name}</TableCell>
                    {law.obligations.map((ob) => {
                      const rec = complianceData.find(
                        (r) => r.school_id === school.id && r.law_key === lawKey && r.obligation_key === ob.key
                      );
                      const st = (rec?.status ?? "nao_iniciado") as ComplianceStatus;
                      const cfg = STATUS_CONFIG[st];
                      const Icon = cfg.icon;
                      return (
                        <TableCell key={ob.key} className="text-center">
                          <Icon className={`h-5 w-5 mx-auto ${cfg.color}`} />
                        </TableCell>
                      );
                    })}
                    <TableCell className="text-center font-semibold text-sm">{pct}%</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Compliance Form Dialog ----------
function ComplianceFormDialog({
  open,
  onOpenChange,
  complianceData,
  userSchoolId,
  userId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  complianceData: (ComplianceRow & { schools: { name: string } })[];
  userSchoolId: string | null;
  userId: string | null;
}) {
  const queryClient = useQueryClient();
  const [selectedLaw, setSelectedLaw] = useState<string>(LAWS[0].key);
  const law = LAWS.find((l) => l.key === selectedLaw)!;

  type FormEntry = { status: ComplianceStatus; evidence_note: string; responsible_name: string };
  const [formEntries, setFormEntries] = useState<Record<string, FormEntry>>({});

  // Initialize form when law changes
  const initForm = (lawKey: string) => {
    const l = LAWS.find((la) => la.key === lawKey)!;
    const entries: Record<string, FormEntry> = {};
    for (const ob of l.obligations) {
      const existing = complianceData.find(
        (r) => r.school_id === userSchoolId && r.law_key === lawKey && r.obligation_key === ob.key
      );
      entries[ob.key] = {
        status: (existing?.status as ComplianceStatus) ?? "nao_iniciado",
        evidence_note: existing?.evidence_note ?? "",
        responsible_name: existing?.responsible_name ?? "",
      };
    }
    setFormEntries(entries);
  };

  const handleLawChange = (v: string) => {
    setSelectedLaw(v);
    initForm(v);
  };

  // Init on open
  const handleOpenChange = (v: boolean) => {
    if (v) initForm(selectedLaw);
    onOpenChange(v);
  };

  const mutation = useMutation({
    mutationFn: async () => {
      if (!userSchoolId || !userId) throw new Error("Escola não vinculada ao perfil");
      const rows = law.obligations.map((ob) => ({
        school_id: userSchoolId,
        law_key: selectedLaw,
        obligation_key: ob.key,
        obligation_label: ob.label,
        status: formEntries[ob.key]?.status ?? "nao_iniciado",
        evidence_note: formEntries[ob.key]?.evidence_note || null,
        responsible_name: formEntries[ob.key]?.responsible_name || null,
        updated_by: userId,
        updated_at: new Date().toISOString(),
      }));

      const { error } = await supabase
        .from("mental_health_law_compliance")
        .upsert(rows, { onConflict: "school_id,law_key,obligation_key" });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mental-health-compliance"] });
      toast.success("Conformidade atualizada com sucesso!");
      onOpenChange(false);
    },
    onError: (err: Error) => {
      toast.error("Erro ao salvar: " + err.message);
    },
  });

  const updateEntry = (obKey: string, field: keyof FormEntry, value: string) => {
    setFormEntries((prev) => ({
      ...prev,
      [obKey]: { ...prev[obKey], [field]: value },
    }));
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5" />
            Registrar Conformidade da Escola
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Selecione a Lei</label>
            <Select value={selectedLaw} onValueChange={handleLawChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LAWS.map((l) => (
                  <SelectItem key={l.key} value={l.key}>{l.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-4">
            {law.obligations.map((ob) => (
              <Card key={ob.key} className="p-4">
                <p className="text-sm font-medium mb-3">{ob.label}</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground">Status</label>
                    <Select
                      value={formEntries[ob.key]?.status ?? "nao_iniciado"}
                      onValueChange={(v) => updateEntry(ob.key, "status", v)}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                          <SelectItem key={k} value={k}>{v.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Responsável</label>
                    <Input
                      className="mt-1"
                      placeholder="Nome do responsável"
                      value={formEntries[ob.key]?.responsible_name ?? ""}
                      onChange={(e) => updateEntry(ob.key, "responsible_name", e.target.value)}
                      maxLength={100}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Evidência / Observação</label>
                    <Textarea
                      className="mt-1"
                      placeholder="Descreva ações ou evidências..."
                      rows={2}
                      value={formEntries[ob.key]?.evidence_note ?? ""}
                      onChange={(e) => updateEntry(ob.key, "evidence_note", e.target.value)}
                      maxLength={500}
                    />
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              Salvar Conformidade
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Main Tab ----------
export function MentalHealthLegislationTab() {
  const { profile, user } = useAuth();
  const { data: complianceData = [], isLoading } = useComplianceData();
  const { data: schools = [] } = useSchoolsList();

  const [detailLaw, setDetailLaw] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const isMaster = profile?.role === "secretaria_educacao" || profile?.role === "desenvolvedor";
  const canReport = isMaster || profile?.role === "diretor" || profile?.role === "coordenador_pedagogico";

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Consolidated Overview */}
      <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[3rem] p-6 group hover:bg-white transition-all overflow-hidden relative border border-primary/5">
        <CardHeader className="pb-8">
          <div className="flex items-center justify-between flex-wrap gap-6">
            <div className="space-y-1">
              <CardTitle className="text-xl font-black text-slate-950 tracking-tighter uppercase">Painel de Conformidade Jurídica</CardTitle>
              <p className="text-[10px] font-bold text-indigo-600/40 uppercase tracking-widest leading-none italic">Status Global da Rede de Santa Quitéria</p>
            </div>
            <div className="flex gap-3 flex-wrap">
              {isMaster && schools.length > 0 && (
                <Button
                  className="h-12 rounded-xl bg-white border-slate-100 text-slate-600 font-black text-[9px] uppercase tracking-widest px-6 shadow-sm hover:bg-slate-50 transition-all"
                  onClick={() => {
                    generateCompliancePdf(
                      complianceData as any,
                      schools,
                      LAWS.map((l) => ({ key: l.key, title: l.title, obligations: l.obligations }))
                    );
                    toast.success("PDF gerado com sucesso!");
                  }}
                >
                  <FileDown className="h-4 w-4 mr-2" /> Relatório PDF
                </Button>
              )}
              {canReport && (
                <Button className="h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[9px] uppercase tracking-widest px-6 shadow-lg shadow-indigo-100" onClick={() => setFormOpen(true)}>
                  <ClipboardCheck className="h-4 w-4 mr-2" /> Registrar Conformidade
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center gap-3 text-slate-400 p-12 justify-center">
              <Loader2 className="h-6 w-6 animate-spin" /> 
              <span className="text-[10px] font-black uppercase tracking-widest">Sincronizando Base Legal...</span>
            </div>
          ) : (
            <ComplianceOverviewPanel
              complianceData={complianceData}
              schools={schools}
              onViewLaw={(k) => setDetailLaw(k)}
            />
          )}
        </CardContent>
      </Card>

      {/* Intro */}
      <div className="p-10 rounded-[3rem] bg-slate-900 text-white relative overflow-hidden group shadow-xl border border-slate-800">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-transparent to-transparent pointer-events-none" />
        <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
           <div className="w-20 h-20 rounded-[1.5rem] bg-white/10 flex items-center justify-center text-white backdrop-blur-md shrink-0">
              <Building2 className="h-10 w-10" />
           </div>
           <div className="space-y-2 flex-1 text-center md:text-left">
              <h3 className="text-xl font-black tracking-tighter uppercase mb-1">Marco Legal da Saúde Mental Escolar</h3>
              <p className="text-xs text-slate-400 font-medium leading-relaxed italic max-w-4xl">
                O SigEscolar foi projetado para atender integralmente às exigências legais de saúde mental escolar, articulando educação, saúde (PSE/RAPS) e assistência social (SUAS) em uma plataforma única conforme as leis federais vigentes.
              </p>
           </div>
        </div>
      </div>

      {/* Law Cards */}
      <div className="grid grid-cols-1 gap-8">
        {LAWS.map((law) => {
          const lawCompliance = complianceData.filter((r) => r.law_key === law.key);
          const totalObligations = law.obligations.length * schools.length;
          const implemented = lawCompliance.filter(
            (r) => r.status === "implementado" || r.status === "nao_aplicavel"
          ).length;
          const pct = totalObligations > 0 ? Math.round((implemented / totalObligations) * 100) : 0;

          return (
            <Card key={law.key} className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[3rem] p-4 group hover:bg-white transition-all overflow-hidden relative border border-primary/5">
              <CardHeader className="pb-8">
                <div className="flex items-start gap-6">
                  <div className="w-16 h-16 rounded-[1.5rem] bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 shadow-sm border border-indigo-100/50 group-hover:rotate-6 transition-transform">
                    <law.icon className="h-8 w-8" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-4 flex-wrap">
                      <CardTitle className="text-2xl font-black text-slate-950 tracking-tighter uppercase">{law.title}</CardTitle>
                      <Badge className={cn("rounded-lg px-4 py-1 text-[9px] font-black uppercase tracking-widest border-none text-white", law.statusColor)}>{law.status}</Badge>
                    </div>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed italic max-w-4xl">{law.summary}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-10">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  <div className="space-y-6 bg-slate-50/50 p-8 rounded-[2.5rem] border border-slate-100">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4 flex items-center gap-2">
                       <Scale className="h-4 w-4" /> Obrigações Legais
                    </h4>
                    <ul className="space-y-4">
                      {law.obligations.map((ob) => (
                        <li key={ob.key} className="flex items-start gap-3 group/item">
                          <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0 opacity-40 group-hover/item:opacity-100 transition-opacity" />
                          <span className="text-xs font-bold text-slate-700 leading-relaxed uppercase tracking-tight">{ob.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-6 bg-emerald-50/30 p-8 rounded-[2.5rem] border border-emerald-100/50">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600/60 mb-4 flex items-center gap-2">
                       <ClipboardCheck className="h-4 w-4" /> Solução SigEscolar
                    </h4>
                    <ul className="space-y-4">
                      {law.sigescolar.map((item, j) => (
                        <li key={j} className="flex items-start gap-3 group/item">
                          <div className="w-5 h-5 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                             <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          </div>
                          <span className="text-xs font-black text-emerald-950 leading-relaxed uppercase tracking-tight">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Compliance footer */}
                {schools.length > 0 && (
                  <div className="pt-8 border-t border-slate-50">
                    <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest mb-3">
                      <span className="text-slate-400">Conformidade da Rede Municipal</span>
                      <span className="text-indigo-600">{pct}%</span>
                    </div>
                    <div className="h-3 w-full bg-slate-50 rounded-full overflow-hidden shadow-inner mb-3">
                       <div className="h-full bg-indigo-600 rounded-full transition-all duration-1000 shadow-lg" style={{ width: `${pct}%` }} />
                    </div>
                    <button
                      onClick={() => setDetailLaw(law.key)}
                      className="text-[9px] font-black uppercase tracking-[0.2em] text-indigo-500 hover:text-indigo-700 transition-colors flex items-center gap-2"
                    >
                      Ver detalhamento por unidade escolar <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Dialogs */}
      <LawDetailDialog
        lawKey={detailLaw}
        open={!!detailLaw}
        onOpenChange={(v) => { if (!v) setDetailLaw(null); }}
        complianceData={complianceData}
        schools={schools}
      />

      <ComplianceFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        complianceData={complianceData}
        userSchoolId={profile?.school_id ?? null}
        userId={user?.id ?? null}
      />
    </div>
  );
}
