import { useState } from "react";
import jsPDF from "jspdf";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TableCell } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { 
  Landmark, Settings, CheckCircle, FileDown, Users, History, 
  Info, Search, ShieldCheck,
  Sparkles, Zap } from "lucide-react";
import {
  transformStudentToMEC, transformStudentAEE, validateStudentMEC,
  exportStudentsMECCsv, type StudentMEC, type } from "@/lib/mecTransformers";
import { PageHelp } from "@/components/help/PageHelp";
import { PageTransition } from "@/components/ui/page-transition";
import { cn } from "@/lib/utils";

// --- Ofício Generator ---
interface OficioParams {
  municipalityName: string;
  municipalityCode: string;
  stateCode: string;
  operatorName: string;
  operatorCpf: string;
  operatorEmail: string;
}

function generateOficioMEC(params: OficioParams) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 25;
  const textWidth = pageWidth - margin * 2;
  let y = 30;

  const mun = params.municipalityName || "[PREENCHER]";
  const ibge = params.municipalityCode || "[PREENCHER]";
  const uf = params.stateCode || "[PREENCHER]";
  const opName = params.operatorName || "[PREENCHER]";
  const opCpf = params.operatorCpf || "[PREENCHER]";
  const opEmail = params.operatorEmail || "[PREENCHER]";
  const today = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("PREFEITURA MUNICIPAL DE " + mun.toUpperCase(), pageWidth / 2, y, { align: "center" });
  y += 5;
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Secretaria Municipal de Educação", pageWidth / 2, y, { align: "center" });
  y += 3;
  doc.setDrawColor(27, 79, 114);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 12;

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text(`OFÍCIO Nº ____/${new Date().getFullYear()} — SME`, margin, y);
  y += 10;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`${mun}/${uf}, ${today}.`, pageWidth - margin, y, { align: "right" });
  y += 12;

  doc.setFont("helvetica", "bold");
  doc.text("À Coordenação-Geral de Gestão Escolar (CGGE/SEB/MEC)", margin, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.text("E-mail: cgge-seb@mec.gov.br", margin, y);
  y += 10;

  doc.setFont("helvetica", "bold");
  doc.text("Assunto: ", margin, y);
  doc.setFont("helvetica", "normal");
  doc.text("Solicitação de chave de acesso à API do Sistema de Gestão Presente", margin + doc.getTextWidth("Assunto: "), y);
  y += 5;
  doc.setFont("helvetica", "bold");
  doc.text("Ref.: ", margin, y);
  doc.setFont("helvetica", "normal");
  doc.text("Portaria MEC nº 234/2025", margin + doc.getTextWidth("Ref.: "), y);
  y += 12;

  doc.setFontSize(10);
  const paragraphs = [
    `Senhor(a) Coordenador(a),`,
    `O Município de ${mun}, Estado do(a) ${uf}, código IBGE ${ibge}, por intermédio da Secretaria Municipal de Educação, vem respeitosamente solicitar a concessão de chave de acesso (API Key) para integração com o Sistema de Gestão Presente (SGP), conforme disposto na Portaria MEC nº 234, de 2025.`,
    `O município dispõe de sistema de gestão escolar informatizado (SigEscolar) e deseja realizar o envio automatizado dos dados de estudantes e profissionais da educação via API REST, em conformidade com o layout e especificações técnicas disponibilizados pela CGGE/SEB.`,
    `Informamos os dados do operador técnico responsável pela integração:`,
  ];

  paragraphs.forEach((p, i) => {
    const lines = doc.splitTextToSize(p, textWidth);
    if (i > 0) y += 2;
    doc.text(lines, margin, y);
    y += lines.length * 4.5 + 2;
  });

  y += 2;
  const fields = [
    ["Nome completo:", opName], ["CPF:", opCpf], ["E-mail institucional:", opEmail],
    ["Município:", `${mun} (${uf})`], ["Código IBGE:", ibge],
  ];
  fields.forEach(([label, value]) => {
    doc.setFont("helvetica", "bold"); doc.text(label, margin + 5, y);
    doc.setFont("helvetica", "normal"); doc.text(value, margin + 50, y);
    y += 5;
  });
  y += 5;

  const closing = [
    `Declaramos que os dados enviados via API serão exclusivamente aqueles previstos no layout oficial do SGP, e que o município se compromete a cumprir as normas de proteção de dados (LGPD — Lei nº 13.709/2018).`,
    `Atenciosamente,`,
  ];
  closing.forEach((p) => {
    const lines = doc.splitTextToSize(p, textWidth); doc.text(lines, margin, y);
    y += lines.length * 4.5 + 4;
  });

  y += 15; doc.setDrawColor(0); doc.setLineWidth(0.3); doc.line(margin, y, margin + 80, y);
  y += 5; doc.setFont("helvetica", "bold"); doc.text("Secretário(a) Municipal de Educação", margin, y);
  y += 5; doc.setFont("helvetica", "normal"); doc.text(`${mun}/${uf}`, margin, y);

  const pageH = doc.internal.pageSize.getHeight();
  doc.setFontSize(7); doc.setTextColor(150, 150, 150);
  doc.text("Documento gerado pelo SigEscolar — modelo para impressão e assinatura", pageWidth / 2, pageH - 10, { align: "center" });

  doc.save("oficio-chave-api-mec.pdf");
}

function ConfigTab() {
  const queryClient = useQueryClient();
  const [env, setEnv] = useState<'homologacao' | 'producao'>('homologacao');
  const [municipalityCode, setMunicipalityCode] = useState('');
  const [municipalityName, setMunicipalityName] = useState('');
  const [stateCode, setStateCode] = useState('CE');
  const [operatorName, setOperatorName] = useState('');
  const [operatorEmail, setOperatorEmail] = useState('');
  const [operatorCpf, setOperatorCpf] = useState('');
  const [testing, setTesting] = useState(false);

  const { data: config } = useQuery({
    queryKey: ['mec-config'],
    queryFn: async () => {
      const { data } = await supabase.from('mec_integration_config').select('*').limit(1).maybeSingle();
      if (data) {
        setEnv(data.environment as any); setMunicipalityCode(data.municipality_code || '');
        setMunicipalityName(data.municipality_name || ''); setStateCode(data.state_code || 'CE');
        setOperatorName(data.operator_name || ''); setOperatorEmail(data.operator_email || '');
        setOperatorCpf(data.operator_cpf || '');
      }
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const apiUrl = env === 'producao' ? 'https://api-cmde.gestaopresente.mec.gov.br/v1' : 'https://api-cmde.hmg.gestaopresente.mec.gov.br/v1';
      const payload = {
        environment: env, api_base_url: apiUrl, municipality_code: municipalityCode, municipality_name: municipalityName,
        state_code: stateCode, operator_name: operatorName, operator_email: operatorEmail, operator_cpf: operatorCpf, is_active: true,
      };
      if (config?.id) { await supabase.from('mec_integration_config').update(payload).eq('id', config.id); }
      else { await supabase.from('mec_integration_config').insert(payload); }
    },
    onSuccess: () => { toast.success('Parâmetros MEC atualizados!'); queryClient.invalidateQueries({ queryKey: ['mec-config'] }); },
    onError: () => toast.error('Falha na persistência dos dados'),
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <Card className="border-primary/10 bg-gradient-to-br from-indigo-500/5 to-transparent rounded-[2rem] overflow-hidden shadow-soft">
        <CardHeader className="p-8 pb-4">
          <CardTitle className="text-lg font-black tracking-tight uppercase flex items-center gap-3">
             <Info className="h-5 w-5 text-primary" /> Protocolo de Acesso API
          </CardTitle>
        </CardHeader>
        <CardContent className="px-8 pb-8 space-y-4">
          <p className="text-xs font-bold text-muted-foreground leading-relaxed italic">Para integração via API REST (SGP), encaminhe o ofício assinado via GOV.BR para <strong>cgge-seb@mec.gov.br</strong>. Enquanto aguarda, utilize a exportação CSV.</p>
          <Button variant="outline" size="sm" className="h-10 rounded-xl px-6 font-black text-[10px] uppercase tracking-widest gap-2 bg-white/60 hover:bg-white border-primary/5 shadow-premium" onClick={() => generateOficioMEC({ municipalityName, municipalityCode, stateCode, operatorName, operatorCpf, operatorEmail })}>
            <FileDown className="h-4 w-4" /> Baixar Modelo de Ofício
          </Button>
        </CardContent>
      </Card>

      <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
        <CardHeader className="p-8 border-b border-primary/5 bg-primary/[0.02]">
          <CardTitle className="text-xl font-black tracking-tighter uppercase">Configuração da Instância</CardTitle>
          <CardDescription className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] mt-1">Ambiente de Conexão Federada MEC</CardDescription>
        </CardHeader>
        <CardContent className="p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Ambiente de Execução</Label>
              <Select value={env} onValueChange={(v: any) => setEnv(v)}>
                <SelectTrigger className="h-14 rounded-2xl bg-muted/20 border-primary/5 px-6 font-black text-xs uppercase"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                  <SelectItem value="homologacao" className="font-bold text-xs">🟡 Homologação (Sandbox)</SelectItem>
                  <SelectItem value="producao" className="font-bold text-xs">🟢 Produção (Realtime)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-3">
              <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Código IBGE</Label>
              <Input value={municipalityCode} onChange={e => setMunicipalityCode(e.target.value)} className="h-14 rounded-2xl bg-muted/20 border-primary/5 px-6 font-black text-xs" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-3">
              <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Nome do Município</Label>
              <Input value={municipalityName} onChange={e => setMunicipalityName(e.target.value)} className="h-14 rounded-2xl bg-muted/20 border-primary/5 px-6 font-black text-xs uppercase" />
            </div>
            <div className="space-y-3">
              <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">UF</Label>
              <Input value={stateCode} onChange={e => setStateCode(e.target.value)} className="h-14 rounded-2xl bg-muted/20 border-primary/5 px-6 font-black text-xs uppercase" />
            </div>
          </div>

          <div className="pt-4 border-t border-primary/5">
            <div className="flex items-center gap-3 mb-6">
               <ShieldCheck className="h-4 w-4 text-primary" />
               <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Operador Técnico de Integração</h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Input placeholder="Nome Completo" value={operatorName} onChange={e => setOperatorName(e.target.value)} className="h-12 rounded-2xl bg-muted/20 border-primary/5 px-6 font-bold text-xs" />
              <Input placeholder="E-mail Institucional" value={operatorEmail} onChange={e => setOperatorEmail(e.target.value)} className="h-12 rounded-2xl bg-muted/20 border-primary/5 px-6 font-bold text-xs" />
              <Input placeholder="CPF" value={operatorCpf} onChange={e => setOperatorCpf(e.target.value)} className="h-12 rounded-2xl bg-muted/20 border-primary/5 px-6 font-bold text-xs" />
            </div>
          </div>

          <div className="flex gap-4 pt-4">
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className="flex-1 h-14 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium hover:shadow-xl transition-all">
               {saveMutation.isPending ? 'Sincronizando...' : 'Efetivar Configuração'}
            </Button>
            <Button variant="outline" className="flex-1 h-14 border-primary/5 bg-white/60 hover:bg-white rounded-2xl font-black text-xs uppercase tracking-widest text-primary shadow-sm">
               🔌 Validar Conexão API
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ValidationTab() {
  const [filter, setFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'pronto' | 'parcial' | 'incompleto'>('todos');

  const { data: enrolledStudents = [], isLoading } = useQuery({
    queryKey: ['mec-validation-students'],
    queryFn: async () => {
      const { data } = await supabase.from('enrollments').select(`
          id, academic_year, enrollment_date, school_year_start, enrollment_start,
          student:students!inner(id, full_name, cpf, birth_date, mother_name, nis, mec_sync_status,
            address_street, race_color, rg, email, has_disability, guardian_cpf, social_name, gender,
            address_neighborhood, address_number, address_cep, rg_issuer, mec_enrollment_code
          ),
          class:classes!inner(id, name, grade, education_level, max_students, school:schools!inner(id, name, code_inep))
        `).eq('status', 'Matriculado').eq('academic_year', new Date().getFullYear());
      return (data || []).map((e: any) => ({ ...e, validation: validateStudentMEC(e.student, e.class?.school, e, e.class) }));
    },
  });

  const filtered = enrolledStudents.filter((e: any) => {
    const nameMatch = !filter || e.student?.full_name?.toLowerCase().includes(filter.toLowerCase());
    const statusMatch = statusFilter === 'todos' || e.validation?.status === statusFilter;
    return nameMatch && statusMatch;
  });

  const counts = { pronto: 0, parcial: 0, incompleto: 0 };
  enrolledStudents.forEach((e: any) => { counts[e.validation?.status as keyof typeof counts]++; });
  const total = enrolledStudents.length;
  const pctReady = total > 0 ? Math.round((counts.pronto / total) * 100) : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard label="Matriculados" value={total} icon={Users} />
        <MetricCard label="🟢 Prontos" value={counts.pronto} color="text-emerald-600" />
        <MetricCard label="🟡 Parciais" value={counts.parcial} color="text-amber-600" />
        <MetricCard label="🔴 Incompletos" value={counts.incompleto} color="text-rose-600" />
      </div>

      <div className="p-8 rounded-[2rem] bg-white/50 backdrop-blur-md border border-primary/5 shadow-soft space-y-3">
         <div className="flex justify-between items-end mb-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-primary">Prontidão da Rede para Sincronização</span>
            <span className="text-xl font-black text-primary leading-none">{pctReady}%</span>
         </div>
         <Progress value={pctReady} className="h-4 rounded-full bg-primary/5" />
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-center bg-white/50 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium">
         <div className="flex-1 relative group w-full">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/40 group-focus-within:text-primary transition-all" />
            <Input placeholder="Buscar aluno para auditoria mec..." value={filter} onChange={e => setFilter(e.target.value)} className="h-14 pl-14 bg-white/60 border-primary/5 rounded-2xl font-bold text-xs" />
         </div>
         <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
            <SelectTrigger className="h-14 w-full md:w-64 bg-white/60 border-primary/5 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 shadow-sm"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
               <SelectItem value="todos" className="text-xs font-bold uppercase">Todos os Status</SelectItem>
               <SelectItem value="pronto" className="text-xs font-bold uppercase">🟢 Prontos</SelectItem>
               <SelectItem value="parcial" className="text-xs font-bold uppercase">🟡 Parciais</SelectItem>
               <SelectItem value="incompleto" className="text-xs font-bold uppercase">🔴 Incompletos</SelectItem>
            </SelectContent>
         </Select>
      </div>

      <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
        <CardContent className="p-0 overflow-x-auto scrollbar-hide">
          <table className="w-full text-[11px] font-black border-collapse">
            <thead>
              <tr className="border-b border-primary/5">
                <th className="text-left p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Identidade do Estudante</th>
                <th className="text-left p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Unidade / Etapa</th>
                <th className="text-center p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Integridade MEC</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 100).map((e: any, idx) => (
                <tr key={e.id} className={cn("border-b border-primary/5 hover:bg-primary/[0.04] transition-all", idx % 2 === 0 ? "bg-white/30" : "bg-transparent")}>
                  <td className="p-6">
                    <div className="flex flex-col">
                       <span className="text-sm font-black text-foreground uppercase tracking-tighter">{e.student?.full_name}</span>
                       <span className="text-[9px] text-muted-foreground/60 uppercase tracking-widest">{e.student?.cpf || 'CPF NÃO INFORMADO'}</span>
                    </div>
                  </td>
                  <td className="p-6">
                    <div className="flex flex-col">
                       <span className="text-xs font-black text-foreground uppercase tracking-tight">{e.class?.school?.name}</span>
                       <span className="text-[9px] font-black text-primary/40 uppercase tracking-widest">{e.class?.education_level} - {e.class?.grade}</span>
                    </div>
                  </td>
                  <td className="p-6 text-center">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger>
                          <Badge className={cn("rounded-full px-4 h-7 text-[10px] font-black uppercase border-none shadow-sm", 
                             e.validation?.status === 'pronto' ? 'bg-emerald-500 text-white' : e.validation?.status === 'parcial' ? 'bg-amber-500 text-white' : 'bg-rose-500 text-white')}>
                            {e.validation?.status}
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs rounded-2xl p-4 bg-white shadow-premium border-primary/5">
                          {e.validation?.missingRequired?.length > 0 && <p className="text-[10px] font-black text-rose-600 uppercase tracking-widest mb-1">Faltam Obrigatórios:</p>}
                          <p className="text-[10px] font-bold text-muted-foreground leading-relaxed">{e.validation?.missingRequired?.join(', ') || 'Nenhum campo obrigatório pendente.'}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

function ExportStudentsTab() {
  const [includeAEE, setIncludeAEE] = useState(true);
  const [onlyValid, setOnlyValid] = useState(true);
  const [exporting, setExporting] = useState(false);

  const { data: config } = useQuery({
    queryKey: ['mec-config'], queryFn: async () => { const { data } = await supabase.from('mec_integration_config').select('*').limit(1).maybeSingle(); return data; },
  });

  const { data: enrolledStudents = [] } = useQuery({
    queryKey: ['mec-export-students'],
    queryFn: async () => {
      const { data } = await supabase.from('enrollments').select(`
          id, academic_year, enrollment_date, school_year_start, enrollment_start, status,
          student:students!inner(id, full_name, cpf, birth_date, mother_name, nis, mec_sync_status,
            address_street, race_color, rg, email, has_disability, guardian_cpf, social_name, gender,
            address_neighborhood, address_number, address_cep, rg_issuer, mec_enrollment_code, has_aee
          ),
          class:classes!inner(id, name, grade, education_level, max_students, school:schools!inner(id, name, code_inep))
        `).eq('status', 'Matriculado').eq('academic_year', new Date().getFullYear());
      return data || [];
    },
  });

  const handleExportCSV = () => {
    setExporting(true);
    try {
      const rows: StudentMEC[] = [];
      for (const e of enrolledStudents as any[]) {
        const validation = validateStudentMEC(e.student, e.class?.school, e, e.class);
        if (onlyValid && !validation.isValid) continue;
        rows.push(transformStudentToMEC(e.student, e.class?.school, e, e.class, config?.municipality_code || '2312205'));
        if (includeAEE && e.student?.has_aee) {
          rows.push(transformStudentAEE(e.student, e.class?.school, e, e.class, config?.municipality_code || '2312205'));
        }
      }
      if (rows.length === 0) { toast.error('Nenhum registro apto para exportação'); return; }
      exportStudentsMECCsv(rows, `mec_estudantes_${new Date().toISOString().slice(0, 10)}.csv`);
      toast.success(`${rows.length} registros no formato MEC gerados!`);
    } catch (err) { toast.error('Erro na geração do arquivo'); } finally { setExporting(false); }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard label="Total Estudantes" value={enrolledStudents.length} icon={Users} />
        <MetricCard label="Aptos para Envio" value={enrolledStudents.filter((e: any) => validateStudentMEC(e.student, e.class?.school, e, e.class).isValid).length} color="text-emerald-600" />
        <MetricCard label="Dupla Matrícula AEE" value={enrolledStudents.filter((e: any) => e.student?.has_aee).length} color="text-primary" />
      </div>

      <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
        <CardHeader className="p-8 border-b border-primary/5 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-primary/[0.02]">
           <div>
              <CardTitle className="text-xl font-black tracking-tighter uppercase flex items-center gap-3">
                 <FileDown className="h-6 w-6 text-primary" /> Motor de Exportação CSV
              </CardTitle>
              <CardDescription className="text-[10px] font-black text-primary/40 uppercase tracking-[0.2em] mt-1">43 Colunas Padrão MEC Gestão Presente</CardDescription>
           </div>
           <div className="flex flex-wrap gap-6 items-center">
              <div className="flex items-center gap-3">
                 <Switch checked={onlyValid} onCheckedChange={setOnlyValid} className="data-[state=checked]:bg-emerald-500" />
                 <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Somente Válidos</Label>
              </div>
              <div className="flex items-center gap-3">
                 <Switch checked={includeAEE} onCheckedChange={setIncludeAEE} className="data-[state=checked]:bg-primary" />
                 <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Incluir AEE</Label>
              </div>
           </div>
        </CardHeader>
        <CardContent className="p-10 space-y-8">
           <div className="flex gap-4">
              <Button onClick={handleExportCSV} disabled={exporting} className="flex-[2] h-14 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium hover:shadow-xl transition-all">
                 {exporting ? 'Processando Datamatrix...' : 'Gerar Planilha de Estudantes'}
              </Button>
              <Button variant="outline" disabled className="flex-1 h-14 border-primary/5 bg-white/60 rounded-2xl font-black text-[10px] uppercase tracking-widest text-muted-foreground opacity-50 italic">Sincronismo API (Em breve)</Button>
           </div>
           <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <SpecItem label="Separador" val="Ponto e Vírgula (;)" />
              <SpecItem label="Charset" val="UTF-8 (BOM)" />
              <SpecItem label="Formatação" val="DD/MM/AAAA" />
              <SpecItem label="Schema" val="V. 2025.1" />
           </div>
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({ label, value, icon: Icon, color = "text-foreground" }: any) {
  return (
    <div className="p-6 rounded-[2rem] bg-white border border-primary/5 shadow-soft flex items-center gap-5 transition-all hover:scale-[1.02] hover:shadow-premium group">
       <div className={cn("w-14 h-14 rounded-2xl bg-primary/5 flex items-center justify-center transition-all group-hover:rotate-6", color)}>
          {Icon ? <Icon className="h-7 w-7" /> : <Landmark className="h-7 w-7" />}
       </div>
       <div className="flex flex-col">
          <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{label}</span>
          <span className={cn("text-2xl font-black tracking-tighter leading-none", color)}>{value}</span>
       </div>
    </div>
  );
}

function SpecItem({ label, val }: any) {
  return (
    <div className="p-4 rounded-2xl bg-primary/[0.03] border border-primary/5">
       <p className="text-[8px] font-black text-primary/40 uppercase tracking-widest leading-none mb-1">{label}</p>
       <p className="text-[10px] font-black text-foreground uppercase truncate">{val}</p>
    </div>
  );
}

function HistoryTab() {
  const { data: logs = [] } = useQuery({
    queryKey: ['mec-sync-log'], queryFn: async () => { const { data } = await supabase.from('mec_sync_log').select('*').order('started_at', { ascending: false }).limit(50); return data || []; },
  });
  const typeLabels: Record<string, string> = { planilha_export: 'Planilha CSV', estudantes_cadastro: 'Cadastro via API' };

  return (
    <div className="animate-in fade-in duration-500">
      {logs.length === 0 ? (
        <div className="py-24 text-center space-y-4 bg-white/40 backdrop-blur-md rounded-[2.5rem] border border-dashed border-primary/10">
           <History className="h-10 w-10 mx-auto text-primary/20" />
           <p className="font-black text-muted-foreground uppercase tracking-[0.2em] text-xs">Nenhum registro de auditoria disponível.</p>
        </div>
      ) : (
        <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
          <CardContent className="p-0 overflow-x-auto scrollbar-hide">
            <table className="w-full text-[11px] font-black border-collapse">
              <thead>
                <tr className="border-b border-primary/5">
                  <th className="text-left p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Protocolo / Cronologia</th>
                  <th className="text-left p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Vetor de Sincronia</th>
                  <th className="text-center p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Objetos</th>
                  <th className="text-center p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] bg-primary/[0.02]">Status do Fluxo</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log: any, idx) => (
                  <tr key={log.id} className={cn("border-b border-primary/5 hover:bg-primary/[0.04] transition-all", idx % 2 === 0 ? "bg-white/30" : "bg-transparent")}>
                    <TableCell className="p-6 font-bold text-foreground">{new Date(log.started_at).toLocaleString('pt-BR')}</TableCell>
                    <TableCell className="p-6 font-black uppercase text-primary/60">{typeLabels[log.sync_type] || log.sync_type}</TableCell>
                    <TableCell className="p-6 text-center font-black text-xs">{log.total_records}</TableCell>
                    <TableCell className="p-6 text-center">
                      <Badge className={cn("rounded-full px-4 h-7 text-[9px] font-black uppercase border-none", 
                        log.status === 'concluido' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white')}>
                        {log.status}
                      </Badge>
                    </TableCell>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function MecGestaoPresentePage() {
  return (
    <PageTransition>
      <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-12">
        {/* Superior Header Lucid Art */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
               <Landmark className="h-6 w-6 text-primary" /> Integração Gestão Presente
            </h1>
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-muted-foreground">
                Conectividade federada MEC/SGP (Portaria 234/2025)
              </p>
              <Badge className="bg-primary/5 text-primary border-none rounded-full px-2 py-0 h-5 text-[10px] font-black uppercase tracking-widest shadow-inner">
                 Governança Digital
              </Badge>
            </div>
          </div>
          <div className="hidden md:block">
            <PageHelp />
          </div>
        </div>

        <Tabs defaultValue="config" className="w-full space-y-8">
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-[1.5rem] border border-primary/5 shadow-soft w-fit">
            <TabsList className="bg-transparent h-11 gap-1">
              <TabsTrigger value="config" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <Settings className="h-3.5 w-3.5 mr-2" /> Instalação
              </TabsTrigger>
              <TabsTrigger value="validation" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <CheckCircle className="h-3.5 w-3.5 mr-2" /> Auditoria MEC
              </TabsTrigger>
              <TabsTrigger value="export-students" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <FileDown className="h-3.5 w-3.5 mr-2" /> Estudantes
              </TabsTrigger>
              <TabsTrigger value="history" className="rounded-xl data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-[10px] font-black uppercase tracking-widest transition-all">
                <History className="h-3.5 w-3.5 mr-2" /> Logs
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <TabsContent value="config" className="mt-0 focus-visible:outline-none"><ConfigTab /></TabsContent>
            <TabsContent value="validation" className="mt-0 focus-visible:outline-none"><ValidationTab /></TabsContent>
            <TabsContent value="export-students" className="mt-0 focus-visible:outline-none"><ExportStudentsTab /></TabsContent>
            <TabsContent value="history" className="mt-0 focus-visible:outline-none"><HistoryTab /></TabsContent>
          </div>
        </Tabs>

        {/* Cognitive Footer Insight Lucid Art */}
        <div className="p-10 rounded-[3rem] bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent border border-primary/10 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden group shadow-inner mt-12">
           <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform">
              <Zap className="h-10 w-10 animate-sparkle" />
           </div>
           <div className="space-y-1 relative z-10 text-center md:text-left">
              <h3 className="text-xl font-black text-foreground tracking-tighter uppercase leading-none mb-2">Sincronismo Federado & Transparência</h3>
              <p className="text-sm text-muted-foreground font-medium max-w-4xl leading-relaxed italic">
                 A integração com o <strong>MEC Gestão Presente</strong> é fundamental para o monitoramento da frequência escolar e otimização dos repasses do <strong>FUNDEB</strong> (VAAT e VAAF). Este módulo garante que os dados enviados estejam em conformidade absoluta com os regulamentos federais, assegurando transparência e eficiência na gestão pública.
              </p>
           </div>
           <Sparkles className="absolute -right-12 -top-12 h-64 w-64 text-primary/5 group-hover:rotate-45 transition-transform duration-1000" />
        </div>
      </div>
    </PageTransition>
  );
}
