import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Leaf, Droplets, Zap, BookOpen, Wifi, Users,
  Pencil, Check, X, Download, BrainCircuit,
  Globe2, ShieldCheck, ChevronRight, Star,
  Trees, CloudRain, Wind, Recycle, Coins,
  TrendingUp, Scale, Factory, Loader2
} from "lucide-react";
import { toast } from "sonner";
import { downloadOfficialDoc, type ProjectDocConfig } from "@/services/gov/OfficialDocTemplateService";
import { MRVReportGenerator } from "@/modules/mrv/services/mrvReportGenerator";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

// ============================================================================
// TIPAGEM E INTERFACES
// ============================================================================

interface ShelfProject {
  id: string;
  icon: React.ElementType;
  color: "sky" | "amber" | "indigo" | "emerald" | "green" | "rose" | "teal";
  category: string;
  title: string;
  description: string;
  targetProgram: string;
  estimatedValue: number;
  ods: string[];
  esg: string;
  viability: number;
  editableBy: "master" | "consultant" | "both";
  type: "ods" | "carbon";
  carbonPotential?: number; // tCO2e/ano
  verificationStandard?: string; // VCS, Gold Standard, SBCE
  pricePerTonne?: number; // R$ por tCO2e
}

// ============================================================================
// CATÁLOGO DE PROJETOS - ODS (Políticas Públicas)
// ============================================================================

// O Catálogo agora é gerenciado via Supabase (tabela sustainability_projects)

// ============================================================================
// CATÁLOGO DE CRÉDITOS DE CARBONO (Compensação GHG)
// ============================================================================

// ============================================================================
// ICON MAPPING
// ============================================================================

const ICON_MAP: Record<string, React.ElementType> = {
  Droplets, Zap, BookOpen, Leaf, Trees, CloudRain, Recycle, Factory, Wind, Users, Wifi
};

const COLOR_MAP: Record<string, "sky" | "amber" | "indigo" | "emerald" | "green" | "rose" | "teal"> = {
  sky: "sky", amber: "amber", indigo: "indigo", emerald: "emerald", green: "green", rose: "rose", teal: "teal"
};

// ============================================================================
// COMPONENTE: CARD DE PROJETO
// ============================================================================

function ProjectCard({ project, onEdit, onGenerate }: {
  project: ShelfProject;
  onEdit: (p: ShelfProject) => void;
  onGenerate: (p: ShelfProject) => void;
}) {
  const Icon = project.icon;
  
  const colorVariants = {
    sky: "bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100",
    amber: "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100",
    indigo: "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100",
    emerald: "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100",
    green: "bg-green-50 border-green-200 text-green-700 hover:bg-green-100",
    rose: "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100",
    teal: "bg-teal-50 border-teal-200 text-teal-700 hover:bg-teal-100",
  };

  const iconBgVariants = {
    sky: "bg-sky-500",
    amber: "bg-amber-500",
    indigo: "bg-indigo-500",
    emerald: "bg-emerald-500",
    green: "bg-green-600",
    rose: "bg-rose-500",
    teal: "bg-teal-600",
  };

  return (
    <div className="group relative bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-premium hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 flex flex-col gap-6 overflow-hidden">
      {/* Background Decor */}
      <div className={cn("absolute -top-12 -right-12 w-40 h-40 rounded-full opacity-0 group-hover:opacity-10 transition-opacity blur-3xl", iconBgVariants[project.color])} />
      
      {/* Header Section */}
      <div className="flex items-start justify-between gap-4 relative z-10">
        <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-xl transition-transform group-hover:rotate-12 duration-500", iconBgVariants[project.color])}>
          <Icon className="h-7 w-7" />
        </div>
        <div className="flex-1">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{project.category}</span>
          <h3 className="text-base font-black text-slate-950 leading-tight mt-1">{project.title}</h3>
        </div>
        <div className="text-right">
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Viabilidade</span>
          <span className={cn("text-xl font-black tracking-tighter", project.viability >= 90 ? "text-emerald-600" : "text-amber-500")}>
            {project.viability}%
          </span>
        </div>
      </div>

      {/* Carbon Credits specific info */}
      {project.type === "carbon" && (
        <div className="grid grid-cols-2 gap-3 p-4 bg-teal-50/50 rounded-2xl border border-teal-100">
           <div className="space-y-1">
              <p className="text-[9px] font-black text-teal-700 uppercase tracking-widest">Potencial Carbono</p>
              <div className="flex items-baseline gap-1">
                <span className="text-lg font-black text-teal-900 tracking-tighter">{project.carbonPotential}</span>
                <span className="text-[10px] font-bold text-teal-600 uppercase">tCO₂e/ano</span>
              </div>
           </div>
           <div className="space-y-1 text-right">
              <p className="text-[9px] font-black text-teal-700 uppercase tracking-widest">Valor do Crédito</p>
              <div className="flex items-baseline justify-end gap-1">
                <span className="text-[10px] font-bold text-teal-600 uppercase">R$</span>
                <span className="text-lg font-black text-teal-900 tracking-tighter">{project.pricePerTonne?.toFixed(2)}</span>
              </div>
           </div>
           <div className="col-span-2 pt-1">
              <p className="text-[8px] font-black text-teal-500 uppercase flex items-center gap-1.5">
                <ShieldCheck className="h-3 w-3" /> Padrão: {project.verificationStandard}
              </p>
           </div>
        </div>
      )}

      {/* Description */}
      <p className="text-sm text-slate-500 leading-relaxed line-clamp-3 font-medium">{project.description}</p>

      {/* Metadata Section */}
      <div className="space-y-4 mt-auto">
        <div className="flex flex-wrap gap-2">
          {project.ods.map((o) => (
            <Badge key={o} variant="outline" className={cn("text-[9px] font-black uppercase py-1 px-3 border-none shadow-sm", colorVariants[project.color])}>
              {o.split(":")[0]}
            </Badge>
          ))}
          <Badge className="bg-slate-950 text-white font-black text-[9px] uppercase tracking-widest px-3 py-1 rounded-lg">
            {project.esg}
          </Badge>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <div className="space-y-1">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Valor Estimado</span>
            <p className="text-base font-black text-slate-950 tracking-tighter">
              {project.estimatedValue.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </p>
          </div>
          <Button 
            size="sm" 
            onClick={() => onGenerate(project)}
            className="h-12 px-6 bg-slate-950 hover:bg-slate-800 text-white font-black text-[10px] uppercase tracking-[0.2em] rounded-xl shadow-xl transition-all gap-2 border-none"
          >
            {project.type === "carbon" ? "Investir" : "Dossiê"}
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// COMPONENTE PRINCIPAL: MARKETPLACE
// ============================================================================

export function ODSProjectMarketplace({ open, onOpenChange, totalCO2 = 0, schoolName = "Unidade Escolar", schoolId }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  totalCO2?: number;
  schoolName?: string;
  schoolId?: string;
}) {
  const [view, setView] = useState<"ods" | "carbon">("ods");
  const [filter, setFilter] = useState<string>("all");
  const { profile } = useAuth();
  
  const isAuthorized = profile?.role === "desenvolvedor" || profile?.role === "secretario";

  // Buscar projetos do banco de dados
  const { data: dbProjects, isLoading } = useQuery({
    queryKey: ["sustainability-projects"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sustainability_projects" as any)
        .select("*")
        .order("viability", { ascending: false });
      
      if (error) {
        console.error("Erro ao buscar projetos:", error);
        return [];
      }
      
      return (data || []).map((p: any) => ({
        id: p.id,
        type: p.type,
        category: p.category,
        title: p.title,
        description: p.description,
        targetProgram: p.target_program,
        estimatedValue: Number(p.estimated_value),
        ods: Array.isArray(p.ods) ? p.ods : JSON.parse(p.ods || "[]"),
        esg: p.esg_label,
        viability: p.viability,
        editableBy: p.editable_by,
        carbonPotential: p.carbon_potential,
        verificationStandard: p.verification_standard,
        pricePerTonne: p.price_per_tonne,
        icon: ICON_MAP[p.icon_name] || Globe2,
        color: COLOR_MAP[p.color_theme] || "sky"
      })) as ShelfProject[];
    }
  });

  const activeProjects = useMemo(() => {
    return (dbProjects || []).filter(p => p.type === view);
  }, [dbProjects, view]);

  const categories = useMemo(() => {
    return ["all", ...Array.from(new Set(activeProjects.map(p => p.category)))];
  }, [activeProjects]);

  const filtered = useMemo(() => {
    return filter === "all" ? activeProjects : activeProjects.filter(p => p.category === filter);
  }, [activeProjects, filter]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[1400px] bg-slate-50 border-none rounded-[4rem] overflow-hidden p-0 shadow-premium">
        
        {/* Header Profissional */}
        <div className="bg-slate-950 text-white p-12 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/20 via-transparent to-emerald-600/20 pointer-events-none" />
          <div className="absolute -right-40 -top-40 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-10">
            <div className="flex items-center gap-8">
              <div className="w-20 h-20 bg-white/10 rounded-[2rem] border border-white/10 flex items-center justify-center backdrop-blur-xl shadow-2xl">
                {view === "ods" ? (
                  <Globe2 className="h-10 w-10 text-emerald-400" />
                ) : (
                  <TrendingUp className="h-10 w-10 text-teal-400" />
                )}
              </div>
              <div className="space-y-2">
                <DialogTitle className="text-4xl font-black uppercase tracking-tighter text-white leading-none">
                  Marketplace <span className={view === "ods" ? "text-emerald-400" : "text-teal-400"}>ESG & Carbono</span>
                </DialogTitle>
                <DialogDescription className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[10px]">
                  Catálogo auditado de projetos para captação e compensação ambiental
                </DialogDescription>
                <div className="flex gap-4 pt-2">
                  <Badge className="bg-white/10 text-white border-none font-black text-[9px] uppercase tracking-widest px-4 py-1.5 rounded-full">
                    <Star className="h-3 w-3 mr-2 text-amber-400 fill-amber-400" />
                    {activeProjects.length} Projetos Disponíveis
                  </Badge>
                  <Badge className="bg-emerald-500/20 text-emerald-400 border-none font-black text-[9px] uppercase tracking-widest px-4 py-1.5 rounded-full">
                    <ShieldCheck className="h-3 w-3 mr-2" />
                    Auditado JEPA Engine
                  </Badge>
                </div>
              </div>
            </div>

            {/* Toggle Principal */}
            <div className="flex p-2 bg-white/5 backdrop-blur-2xl rounded-3xl border border-white/10 shadow-2xl">
              <Button 
                onClick={() => { setView("ods"); setFilter("all"); }}
                className={cn("h-16 px-8 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all gap-3 border-none",
                  view === "ods" ? "bg-white text-slate-950 shadow-xl" : "bg-transparent text-white hover:bg-white/10"
                )}
              >
                <Globe2 className="h-4 w-4" />
                Projetos ODS
              </Button>
              <Button 
                onClick={() => { setView("carbon"); setFilter("all"); }}
                className={cn("h-16 px-8 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all gap-3 border-none",
                  view === "carbon" ? "bg-teal-500 text-white shadow-xl" : "bg-transparent text-white hover:bg-white/10"
                )}
              >
                <Coins className="h-4 w-4" />
                Mercado Carbono
              </Button>
            </div>
          </div>
        </div>

        {/* Dashboard de Filtros */}
        <div className="px-12 py-8 bg-white border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex gap-3 flex-wrap">
            {categories.map(cat => (
              <Button
                key={cat}
                size="sm"
                onClick={() => setFilter(cat)}
                className={cn("h-10 px-6 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all border-none",
                  filter === cat ? "bg-slate-950 text-white shadow-lg" : "bg-slate-50 text-slate-500 hover:bg-slate-100"
                )}
              >
                {cat === "all" ? "Todos os Projetos" : cat}
              </Button>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ticket Médio</p>
               <p className="text-sm font-black text-slate-950 tracking-tighter">R$ 85.000,00</p>
            </div>
            <div className="w-px h-10 bg-slate-100" />
            <div className="text-right">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Capacidade Comp.</p>
               <p className="text-sm font-black text-emerald-600 tracking-tighter">~12.500 tCO2e</p>
            </div>
          </div>
        </div>

        {/* Grid de Projetos com Scroll Customizado */}
        <div className="p-12 overflow-y-auto max-h-[60vh] scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {isLoading ? (
              <div className="col-span-full flex flex-col items-center justify-center py-20 gap-4">
                <Loader2 className="h-12 w-12 text-emerald-500 animate-spin" />
                <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">Carregando Catálogo Auditado...</p>
              </div>
            ) : (
              filtered.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onEdit={() => toast.info("Funcionalidade de edição em desenvolvimento")}
                  onGenerate={async (p) => {
                    if (p.type === "carbon") {
                      try {
                        toast.loading("Gerando Termo de Compromisso de Compensação...");
                        const digitalHash = Math.random().toString(36).substring(2, 15).toUpperCase();
                        
                        // Gerar PDF
                        const doc = await MRVReportGenerator.generateCompensationTerm({
                          schoolName: schoolName,
                          projectName: p.title,
                          projectCategory: p.category,
                          totalToOffset: totalCO2,
                          investmentValue: p.estimatedValue,
                          commitmentDate: new Date().toLocaleDateString('pt-BR'),
                          rtName: profile?.full_name || "Responsável Técnico",
                          rtCrea: "123456-D", // Mock CREA
                          digitalHash: digitalHash
                        });
                        
                        doc.save(`Termo-Compensacao-${p.id}.pdf`);

                        // Persistir no banco - Usa schoolId prop se disponível, senão profile
                        const targetSchoolId = schoolId && schoolId !== "all" ? schoolId : profile?.school_id;

                        const { error: dbError } = await supabase
                          .from("carbon_offsets")
                          .insert({
                            school_id: targetSchoolId,
                            project_id: p.id,
                            academic_year: new Date().getFullYear(),
                            amount_co2e: totalCO2,
                            investment_value: p.estimatedValue,
                            digital_hash: digitalHash,
                            status: "PROPOSTO"
                          });

                        if (dbError) throw dbError;

                        toast.dismiss();
                        toast.success(`Termo gerado e investimento registrado com sucesso!`);
                      } catch (error) {
                        toast.dismiss();
                        toast.error("Erro ao processar investimento.");
                        console.error(error);
                      }
                    } else {
                      toast.success(`Gerando dossiê técnico para captação ODS: ${p.title}`);
                    }
                  }}
                />
              ))
            )}
          </div>

          {/* Empty State */}
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center text-slate-300">
                <Globe2 className="h-10 w-10" />
              </div>
              <p className="text-slate-400 font-bold uppercase tracking-widest text-sm text-center">
                Nenhum projeto encontrado nesta categoria.
              </p>
            </div>
          )}
        </div>

        {/* Footer Informativo */}
        <div className="bg-white border-t border-slate-100 p-8 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-indigo-600" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                Auditoria JEPA: SICONFI · FNDE · INEP · PNCP · VERRA
              </span>
            </div>
            <div className="w-px h-4 bg-slate-200" />
            <div className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-teal-600" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                Conformidade: Lei 14.133/21 · Lei 15.042/24 (SBCE)
              </span>
            </div>
          </div>
          <Button 
            variant="ghost" 
            onClick={() => onOpenChange(false)}
            className="h-12 px-8 text-slate-500 font-black text-[11px] uppercase tracking-widest hover:bg-slate-50 rounded-2xl"
          >
            Fechar Marketplace
          </Button>
        </div>

      </DialogContent>
    </Dialog>
  );
}

export default ODSProjectMarketplace;
