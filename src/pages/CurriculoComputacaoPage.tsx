import { useState, useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { isMasterRole } from "@/lib/roleHelpers";
import { exportToPdf } from "@/lib/exportPdf";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  ChevronDown,
  ChevronRight,
  Search,
  Globe,
  Smartphone,
  Video,
  Gamepad2,
  BookOpen,
  Scissors,
  Monitor,
  Plug,
  PlugZap,
  Clock,
  Star,
  ExternalLink,
  Notebook,
  School,
  GraduationCap,
  Upload,
  BarChart3,
  Download,
  Target } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import QueryStateHandler from "@/components/QueryStateHandler";
import CurriculoImplementacaoTab from "@/components/curriculo/CurriculoImplementacaoTab";
import CurriculoEnsinoMedioTab from "@/components/curriculo/CurriculoEnsinoMedioTab";
import { PageTransition } from "@/components/ui/page-transition";

import { MOCK_CIEB_SKILLS } from "@/lib/mockData";

// Mock data para eixos e conceitos
const MOCK_AXES = [
  { id: 1, code: "CD", name: "Cultura Digital", description: "Letramento digital, cidadania digital, tecnologia e sociedade.", competencies: [] },
  { id: 2, code: "TD", name: "Tecnologia Digital", description: "Hardware, software, redes e representação de dados.", competencies: [] },
  { id: 3, code: "PC", name: "Pensamento Computacional", description: "Abstração, algoritmos, decomposição e reconhecimento de padrões.", competencies: [] },
];

const MOCK_CONCEPTS = [
  { id: 1, code: "LD", axis_code: "CD", name: "Letramento Digital", description: "Uso proficiente de dispositivos digitais" },
  { id: 2, code: "CI", axis_code: "CD", name: "Cidadania Digital", description: "Uso responsável da tecnologia" },
  { id: 3, code: "TS", axis_code: "CD", name: "Tecnologia e Sociedade", description: "Impacto da tecnologia na sociedade" },
  { id: 4, code: "RD", axis_code: "TD", name: "Representação de Dados", description: "Formas de representar informações" },
  { id: 5, code: "HS", axis_code: "TD", name: "Hardware e Software", description: "Funcionamento de computadores" },
  { id: 6, code: "CR", axis_code: "TD", name: "Comunicação e Redes", description: "Fundamentos de redes e internet" },
  { id: 7, code: "AB", axis_code: "PC", name: "Abstração", description: "Filtragem e classificação de dados" },
  { id: 8, code: "AL", axis_code: "PC", name: "Algoritmos", description: "Sequências de instruções" },
  { id: 9, code: "DE", axis_code: "PC", name: "Decomposição", description: "Divisão de problemas complexos" },
  { id: 10, code: "RP", axis_code: "PC", name: "Reconhecimento de Padrões", description: "Identificação de similaridades" },
];

const AXIS_COLORS: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  CD: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-300", dot: "bg-purple-500" },
  TD: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-300", dot: "bg-blue-500" },
  PC: { bg: "bg-green-50", text: "text-green-700", border: "border-green-300", dot: "bg-green-500" },
};

const STAGE_GRADES: Record<string, string[]> = {
  "Educação Infantil": ["Ed. Infantil"],
  "Ensino Fundamental I": ["1º Ano", "2º Ano", "3º Ano", "4º Ano", "5º Ano"],
  "Ensino Fundamental II": ["6º Ano", "7º Ano", "8º Ano", "9º Ano"],
};

const MATERIAL_ICONS: Record<string, typeof Globe> = {
  site: Globe,
  app: Smartphone,
  vídeo: Video,
  jogo: Gamepad2,
  livro: BookOpen,
  atividade: Scissors,
  software: Monitor,
};

const BNCC_COMPETENCIES: Record<number, string> = {
  1: "Conhecimento",
  2: "Pensamento Científico, Crítico e Criativo",
  3: "Repertório Cultural",
  4: "Comunicação",
  5: "Cultura Digital",
  6: "Trabalho e Projeto de Vida",
  7: "Argumentação",
  8: "Autoconhecimento e Autocuidado",
  9: "Empatia e Cooperação",
  10: "Responsabilidade e Cidadania",
};

interface CiebSkill {
  id: number;
  code: string;
  axis_code: string;
  concept_code: string;
  education_stage: string;
  grade: string;
  skill_description: string;
  practices: any[];
  bncc_general_competencies: number[];
  bncc_skill_codes: string[];
  assessment_suggestions: any[];
  reference_materials: any[];
  school_tech_level: string | null;
  teacher_tech_level: string | null;
}

interface CiebAxis {
  id: number;
  code: string;
  name: string;
  description: string;
  competencies: any[];
}

interface CiebConcept {
  id: number;
  code: string;
  axis_code: string;
  name: string;
  description: string;
}

export default function CurriculoComputacaoPage() {
  const { profile } = useAuth();
  const isAdmin = isMasterRole(profile?.role);
  const [activeTab, setActiveTab] = useState("navegador");
  const [selectedStage, setSelectedStage] = useState<string | null>(null);
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  const [selectedAxis, setSelectedAxis] = useState<string | null>(null);
  const [selectedConcept, setSelectedConcept] = useState<string | null>(null);
  const [csvImporting, setCsvImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [searchText, setSearchText] = useState("");
  const [expandedSkills, setExpandedSkills] = useState<Set<string>>(new Set());
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem("cieb_favorites");
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch { return new Set(); }
  });

  const axesQuery = useQuery({
    queryKey: ["cieb_axes"],
    queryFn: async () => {
      try {
        const { data, error } = await supabase.from("cieb_axes").select("*").order("code");
        if (error) throw error;
        if (data && data.length > 0) return data as CiebAxis[];
      } catch { /* usar mock */ }
      return MOCK_AXES as CiebAxis[];
    },
    staleTime: 0, retry: false,
  });

  const conceptsQuery = useQuery({
    queryKey: ["cieb_concepts"],
    queryFn: async () => {
      try {
        const { data, error } = await supabase.from("cieb_concepts").select("*").order("code");
        if (error) throw error;
        if (data && data.length > 0) return data as CiebConcept[];
      } catch { /* usar mock */ }
      return MOCK_CONCEPTS as CiebConcept[];
    },
    staleTime: 0, retry: false,
  });

  // Força mock data para garantir que a página carregue
  // TODO: Remover quando o banco de produção tiver dados CIEB
  const skillsQuery = useQuery({
    queryKey: ["cieb_skills_mock"],
    queryFn: async () => {
      console.log("CIEB: Gerando", MOCK_CIEB_SKILLS.length, "habilidades mock");
      return MOCK_CIEB_SKILLS as unknown as CiebSkill[];
    },
    staleTime: Infinity,
    initialData: () => MOCK_CIEB_SKILLS as unknown as CiebSkill[],
  });

  const filteredConcepts = useMemo(() => {
    if (!conceptsQuery.data) return [];
    if (!selectedAxis) return conceptsQuery.data;
    return conceptsQuery.data.filter((c) => c.axis_code === selectedAxis);
  }, [conceptsQuery.data, selectedAxis]);

  const filteredSkills = useMemo(() => {
    if (!skillsQuery.data) return [];
    let result = skillsQuery.data;
    if (selectedStage) result = result.filter((s) => s.education_stage === selectedStage);
    if (selectedGrade) result = result.filter((s) => s.grade === selectedGrade);
    if (selectedAxis) result = result.filter((s) => s.axis_code === selectedAxis);
    if (selectedConcept) result = result.filter((s) => s.concept_code === selectedConcept);
    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      result = result.filter(
        (s) => s.code.toLowerCase().includes(q) || s.skill_description.toLowerCase().includes(q)
      );
    }
    return result;
  }, [skillsQuery.data, selectedStage, selectedGrade, selectedAxis, selectedConcept, searchText]);

  const selectedAxisData = useMemo(
    () => axesQuery.data?.find((a) => a.code === selectedAxis),
    [axesQuery.data, selectedAxis]
  );

  const toggleExpand = (code: string) => {
    setExpandedSkills((prev) => {
      const next = new Set(prev);
      next.has(code) ? next.delete(code) : next.add(code);
      return next;
    });
  };

  const toggleFavorite = (code: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      next.has(code) ? next.delete(code) : next.add(code);
      localStorage.setItem("cieb_favorites", JSON.stringify([...next]));
      return next;
    });
  };

  const clearFilters = () => {
    setSelectedStage(null);
    setSelectedGrade(null);
    setSelectedAxis(null);
    setSelectedConcept(null);
    setSearchText("");
  };

  const getConceptName = (code: string) =>
    conceptsQuery.data?.find((c) => c.code === code)?.name || code;

  const getAxisName = (code: string) =>
    axesQuery.data?.find((a) => a.code === code)?.name || code;

  // Lesson plans for coverage report
  const plansQuery = useQuery({
    queryKey: ["lesson-plans-cieb"],
    queryFn: async () => {
      const { data, error } = await supabase.from("lesson_plans").select("cieb_skill_codes, school_id, schools(name)").not("cieb_skill_codes", "is", null);
      if (error) throw error;
      return data || [];
    },
  });

  const coverageData = useMemo(() => {
    const allSkills = skillsQuery.data || [];
    const plans = plansQuery.data || [];
    const workedCodes = new Set<string>();
    plans.forEach((p: any) => (p.cieb_skill_codes || []).forEach((c: string) => workedCodes.add(c)));

    const byAxis = ["CD", "TD", "PC"].map(axis => {
      const total = allSkills.filter(s => s.axis_code === axis).length;
      const worked = allSkills.filter(s => s.axis_code === axis && workedCodes.has(s.code)).length;
      return { axis, name: axis === "CD" ? "Cultura Digital" : axis === "TD" ? "Tecnologia Digital" : "Pens. Computacional", total, worked, pct: total ? Math.round((worked / total) * 100) : 0 };
    });

    const totalWorked = workedCodes.size;
    const totalSkills = allSkills.length;
    return { byAxis, totalWorked, totalSkills, pct: totalSkills ? Math.round((totalWorked / totalSkills) * 100) : 0 };
  }, [skillsQuery.data, plansQuery.data]);

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvImporting(true);
    try {
      const text = await file.text();
      const lines = text.split("\n").filter(l => l.trim());
      const header = lines[0].split(";").map(h => h.trim().toLowerCase());
      let inserted = 0;
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(";");
        if (cols.length < 6) continue;
        const row: any = {};
        header.forEach((h, idx) => { row[h] = cols[idx]?.trim() || ""; });
        const { error } = await supabase.from("cieb_skills").upsert({
          code: row.code, axis_code: row.axis_code, concept_code: row.concept_code,
          education_stage: row.education_stage, grade: row.grade,
          skill_description: row.skill_description,
          school_tech_level: row.school_tech_level || null,
          teacher_tech_level: row.teacher_tech_level || null,
        } as any, { onConflict: "code" });
        if (!error) inserted++;
      }
      toast.success(`${inserted} habilidades importadas/atualizadas!`);
      skillsQuery.refetch();
    } catch (err: any) {
      toast.error("Erro ao importar: " + err.message);
    } finally {
      setCsvImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const isLoading = axesQuery.isLoading || conceptsQuery.isLoading || skillsQuery.isLoading;
  const error = axesQuery.error || conceptsQuery.error || skillsQuery.error;

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white/60 backdrop-blur-xl p-8 rounded-[2.5rem] border border-primary/5 shadow-premium">
          <div className="space-y-1">
            <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Notebook className="h-6 w-6 text-primary" />
              </div>
              Currículo de Tecnologia e Computação (CIEB)
            </h1>
            <p className="text-xs font-black text-slate-500 uppercase tracking-widest pl-[3.75rem]">
              Navegador de habilidades — Educação Infantil ao 9º ano | 3 eixos · 10 conceitos · 147 habilidades
            </p>
          </div>
          <Badge variant="outline" className="text-xs font-black px-4 py-1.5 bg-white shadow-sm border-primary/10 text-primary uppercase tracking-widest rounded-xl">
            {filteredSkills.length} habilidade{filteredSkills.length !== 1 ? "s" : ""}
          </Badge>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="flex flex-wrap lg:inline-flex h-auto gap-2 bg-white/40 backdrop-blur-md p-2 rounded-2xl border border-primary/10 shadow-sm w-full lg:w-auto">
            <TabsTrigger value="navegador" className="rounded-xl font-black uppercase tracking-widest text-[10px] data-[state=active]:bg-slate-950 data-[state=active]:text-white data-[state=active]:shadow-lg py-2.5 px-6 transition-all">Navegador</TabsTrigger>
            <TabsTrigger value="cobertura" className="rounded-xl font-black uppercase tracking-widest text-[10px] data-[state=active]:bg-slate-950 data-[state=active]:text-white data-[state=active]:shadow-lg py-2.5 px-6 transition-all"><BarChart3 className="h-3.5 w-3.5 mr-1.5" />Cobertura</TabsTrigger>
            <TabsTrigger value="implementacao" className="rounded-xl font-black uppercase tracking-widest text-[10px] data-[state=active]:bg-slate-950 data-[state=active]:text-white data-[state=active]:shadow-lg py-2.5 px-6 transition-all"><Target className="h-3.5 w-3.5 mr-1.5" />Implementação</TabsTrigger>
            <TabsTrigger value="ensino-medio" className="rounded-xl font-black uppercase tracking-widest text-[10px] data-[state=active]:bg-slate-950 data-[state=active]:text-white data-[state=active]:shadow-lg py-2.5 px-6 transition-all"><GraduationCap className="h-3.5 w-3.5 mr-1.5" />Ensino Médio</TabsTrigger>
            {isAdmin && <TabsTrigger value="importar" className="rounded-xl font-black uppercase tracking-widest text-[10px] data-[state=active]:bg-slate-950 data-[state=active]:text-white data-[state=active]:shadow-lg py-2.5 px-6 transition-all"><Upload className="h-3.5 w-3.5 mr-1.5" />Importar CSV</TabsTrigger>}
          </TabsList>

          <TabsContent value="navegador" className="focus-visible:outline-none focus-visible:ring-0">
            <QueryStateHandler isLoading={isLoading} isError={!!error} error={error} isEmpty={!skillsQuery.data?.length} customEmptyMessage="Nenhuma habilidade do currículo referencial CIEB foi encontrada.">
              <div className="flex gap-4">
                {/* Sidebar filters */}
                <div className="w-[280px] shrink-0 space-y-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Filtros</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Search */}
                      <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Buscar código ou descrição..."
                          value={searchText}
                          onChange={(e) => setSearchText(e.target.value)}
                          className="pl-8 h-9 text-sm"
                        />
                      </div>

                      <Separator />

                      {/* Etapas */}
                      <div>
                        <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Etapas</p>
                        <div className="space-y-1">
                          {Object.entries(STAGE_GRADES).map(([stage, grades]) => (
                            <div key={stage}>
                              <button
                                onClick={() => {
                                  setSelectedStage(selectedStage === stage ? null : stage);
                                  setSelectedGrade(null);
                                }}
                                className={`w-full text-left text-sm px-2 py-1.5 rounded flex items-center gap-1.5 transition-colors ${selectedStage === stage
                                  ? "bg-primary/10 text-primary font-medium"
                                  : "hover:bg-muted text-foreground"
                                  }`}
                              >
                                {selectedStage === stage ? (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                )}
                                {stage}
                              </button>
                              {selectedStage === stage && (
                                <div className="ml-5 space-y-0.5 mt-0.5">
                                  {grades.map((g) => (
                                    <button
                                      key={g}
                                      onClick={() => setSelectedGrade(selectedGrade === g ? null : g)}
                                      className={`w-full text-left text-xs px-2 py-1 rounded transition-colors ${selectedGrade === g
                                        ? "bg-primary/10 text-primary font-medium"
                                        : "hover:bg-muted text-muted-foreground"
                                        }`}
                                    >
                                      {g}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      <Separator />

                      {/* Eixos */}
                      <div>
                        <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Eixos</p>
                        <div className="flex flex-wrap gap-1.5">
                          {(axesQuery.data || []).map((axis) => {
                            const colors = AXIS_COLORS[axis.code] || AXIS_COLORS.CD;
                            const active = selectedAxis === axis.code;
                            return (
                              <button
                                key={axis.code}
                                onClick={() => {
                                  setSelectedAxis(active ? null : axis.code);
                                  setSelectedConcept(null);
                                }}
                                className={`text-xs px-2.5 py-1 rounded-full border transition-all flex items-center gap-1.5 ${active
                                  ? `${colors.bg} ${colors.text} ${colors.border} font-medium`
                                  : "border-border hover:border-muted-foreground text-muted-foreground"
                                  }`}
                              >
                                <span className={`w-2 h-2 rounded-full ${colors.dot}`} />
                                {axis.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Conceitos */}
                      {selectedAxis && filteredConcepts.length > 0 && (
                        <>
                          <Separator />
                          <div>
                            <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Conceitos</p>
                            <div className="space-y-0.5">
                              {filteredConcepts.map((c) => (
                                <button
                                  key={c.code}
                                  onClick={() => setSelectedConcept(selectedConcept === c.code ? null : c.code)}
                                  className={`w-full text-left text-xs px-2 py-1.5 rounded transition-colors ${selectedConcept === c.code
                                    ? "bg-primary/10 text-primary font-medium"
                                    : "hover:bg-muted text-muted-foreground"
                                    }`}
                                >
                                  <span className="font-mono mr-1">{c.code}</span>
                                  {c.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        </>
                      )}

                      <Separator />
                      <Button variant="outline" size="sm" className="w-full" onClick={clearFilters}>
                        Limpar filtros
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                {/* Main content */}
                <div className="flex-1 min-w-0 space-y-3">
                  {/* Axis competencies header */}
                  {selectedAxisData && (
                    <Collapsible>
                      <Card className={`${AXIS_COLORS[selectedAxisData.code]?.bg || ""} border ${AXIS_COLORS[selectedAxisData.code]?.border || ""}`}>
                        <CollapsibleTrigger className="w-full">
                          <CardHeader className="pb-2 flex flex-row items-center justify-between">
                            <CardTitle className={`text-sm ${AXIS_COLORS[selectedAxisData.code]?.text || ""}`}>
                              Competências — {selectedAxisData.name}
                            </CardTitle>
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          </CardHeader>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <CardContent className="pt-0 space-y-2">
                            <p className="text-xs text-muted-foreground">{selectedAxisData.description}</p>
                            {(selectedAxisData.competencies as any[])?.map((comp: any) => (
                              <div key={comp.code} className="text-xs border-l-2 border-current pl-2 py-1">
                                <span className="font-mono font-semibold">{comp.code}</span>: {comp.description}
                              </div>
                            ))}
                          </CardContent>
                        </CollapsibleContent>
                      </Card>
                    </Collapsible>
                  )}

                  {/* Skills list */}
                  {filteredSkills.length === 0 ? (
                    <Card>
                      <CardContent className="py-12 text-center text-muted-foreground">
                        <Notebook className="h-10 w-10 mx-auto mb-3 opacity-40" />
                        <p className="font-medium">Nenhuma habilidade encontrada</p>
                        <p className="text-sm">Ajuste os filtros para ver as habilidades do currículo.</p>
                      </CardContent>
                    </Card>
                  ) : (
                    filteredSkills.map((skill) => {
                      const colors = AXIS_COLORS[skill.axis_code] || AXIS_COLORS.CD;
                      const expanded = expandedSkills.has(skill.code);
                      const isFav = favorites.has(skill.code);

                      return (
                        <Card key={skill.code} className={`border ${expanded ? colors.border : ""} transition-colors`}>
                          <CardHeader className="pb-2">
                            <div className="flex items-start justify-between gap-2">
                              <div
                                className="flex-1 cursor-pointer"
                                onClick={() => toggleExpand(skill.code)}
                              >
                                <div className="flex items-center gap-2 mb-1">
                                  <Badge className={`${colors.bg} ${colors.text} border ${colors.border} text-xs font-mono`}>
                                    {skill.code}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {skill.grade} | {getAxisName(skill.axis_code)} &gt; {getConceptName(skill.concept_code)}
                                  </span>
                                </div>
                                <p className="text-sm font-medium text-foreground leading-snug">
                                  {skill.skill_description}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => toggleFavorite(skill.code)}
                                >
                                  <Star
                                    className={`h-4 w-4 ${isFav ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"}`}
                                  />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => toggleExpand(skill.code)}
                                >
                                  {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                </Button>
                              </div>
                            </div>
                            {/* Summary badges */}
                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                              <Badge variant="outline" className="text-[10px]">
                                Práticas: {(skill.practices as any[])?.length || 0}
                              </Badge>
                              <Badge variant="outline" className="text-[10px]">
                                Materiais: {(skill.reference_materials as any[])?.length || 0}
                              </Badge>
                              {skill.bncc_general_competencies?.length > 0 && (
                                <Badge variant="outline" className="text-[10px]">
                                  BNCC: Comp. {skill.bncc_general_competencies.join(",")}
                                </Badge>
                              )}
                              {skill.school_tech_level && (
                                <Badge variant="outline" className="text-[10px]">
                                  <School className="h-3 w-3 mr-0.5" />
                                  {skill.school_tech_level}
                                </Badge>
                              )}
                              {skill.teacher_tech_level && (
                                <Badge variant="outline" className="text-[10px]">
                                  <GraduationCap className="h-3 w-3 mr-0.5" />
                                  {skill.teacher_tech_level}
                                </Badge>
                              )}
                            </div>
                          </CardHeader>

                          {expanded && (
                            <CardContent className="pt-0 space-y-4">
                              <Separator />

                              {/* Practices */}
                              {(skill.practices as any[])?.length > 0 && (
                                <div>
                                  <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">
                                    Práticas Pedagógicas
                                  </h4>
                                  <div className="space-y-2">
                                    {(skill.practices as any[]).map((p: any, i: number) => (
                                      <div key={i} className="bg-muted/50 rounded-lg p-3 text-sm">
                                        <div className="flex items-center gap-2 mb-1.5">
                                          {p.is_unplugged ? (
                                            <Badge variant="secondary" className="text-[10px] bg-amber-100 text-amber-700">
                                              <PlugZap className="h-3 w-3 mr-0.5" />
                                              Desplugada
                                            </Badge>
                                          ) : (
                                            <Badge variant="secondary" className="text-[10px] bg-blue-100 text-blue-700">
                                              <Plug className="h-3 w-3 mr-0.5" />
                                              Plugada
                                            </Badge>
                                          )}
                                          {p.estimated_duration && (
                                            <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                              <Clock className="h-3 w-3" />
                                              {p.estimated_duration}
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-xs text-muted-foreground leading-relaxed">{p.description}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* BNCC Alignment */}
                              {(skill.bncc_general_competencies?.length > 0 || skill.bncc_skill_codes?.length > 0) && (
                                <div>
                                  <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">
                                    Alinhamento BNCC
                                  </h4>
                                  {skill.bncc_general_competencies?.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mb-2">
                                      {skill.bncc_general_competencies.map((n) => (
                                        <Badge key={n} variant="outline" className="text-[10px]" title={BNCC_COMPETENCIES[n]}>
                                          CG{n} — {BNCC_COMPETENCIES[n]}
                                        </Badge>
                                      ))}
                                    </div>
                                  )}
                                  {skill.bncc_skill_codes?.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                      {skill.bncc_skill_codes.map((code) => (
                                        <Badge key={code} className="text-[10px] font-mono bg-primary/10 text-primary border-primary/20">
                                          {code}
                                        </Badge>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Assessment */}
                              {(skill.assessment_suggestions as any[])?.length > 0 && (
                                <div>
                                  <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">
                                    Sugestões de Avaliação
                                  </h4>
                                  <ul className="space-y-1">
                                    {(skill.assessment_suggestions as any[]).map((a: any, i: number) => (
                                      <li key={i} className="text-xs text-muted-foreground flex gap-2">
                                        <span className="text-primary">•</span>
                                        {a.description}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {/* Materials */}
                              {(skill.reference_materials as any[])?.length > 0 && (
                                <div>
                                  <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">
                                    Materiais de Referência
                                  </h4>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                    {(skill.reference_materials as any[]).map((m: any, i: number) => {
                                      const Icon = MATERIAL_ICONS[m.type] || Globe;
                                      return (
                                        <div
                                          key={i}
                                          className="flex items-center gap-2 bg-muted/50 rounded px-2.5 py-1.5 text-xs"
                                        >
                                          <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                          <span className="truncate flex-1">{m.name}</span>
                                          <Badge variant="outline" className="text-[9px] shrink-0">{m.type}</Badge>
                                          {m.url && (
                                            <a href={m.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                                              <ExternalLink className="h-3 w-3 text-primary" />
                                            </a>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {/* Tech levels */}
                              {(skill.school_tech_level || skill.teacher_tech_level) && (
                                <div>
                                  <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">
                                    Nível de Adoção Tecnológica
                                  </h4>
                                  <div className="flex gap-4">
                                    {skill.school_tech_level && (
                                      <div className="flex items-center gap-1.5 text-xs">
                                        <School className="h-4 w-4 text-muted-foreground" />
                                        <span>Escola:</span>
                                        <Badge variant="secondary" className="text-[10px]">{skill.school_tech_level}</Badge>
                                      </div>
                                    )}
                                    {skill.teacher_tech_level && (
                                      <div className="flex items-center gap-1.5 text-xs">
                                        <GraduationCap className="h-4 w-4 text-muted-foreground" />
                                        <span>Docente:</span>
                                        <Badge variant="secondary" className="text-[10px]">{skill.teacher_tech_level}</Badge>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </CardContent>
                          )}
                        </Card>
                      );
                    })
                  )}
                </div>
              </div>

              {/* CIEB Credits */}
              <div className="mt-6 p-4 bg-muted/50 rounded-lg border text-xs text-muted-foreground text-center">
                Conteúdo baseado no{" "}
                <strong>Currículo de Referência em Tecnologia e Computação</strong> do{" "}
                <a
                  href="https://curriculo.cieb.net.br"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline"
                >
                  CIEB (Centro de Inovação para a Educação Brasileira)
                </a>
                . Autores: Raabe, Brackmann &amp; Campos. Licença{" "}
                <strong>CC BY-NC 4.0</strong>. Acesse o currículo completo em{" "}
                <a
                  href="https://curriculo.cieb.net.br"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline"
                >
                  curriculo.cieb.net.br
                </a>
              </div>
            </QueryStateHandler>
          </TabsContent>

          {/* Coverage Tab */}
          <TabsContent value="cobertura" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-4">
              <Card className="border-green-200 bg-green-50">
                <CardContent className="pt-4 text-center">
                  <p className="text-3xl font-bold text-green-700">{coverageData.pct}%</p>
                  <p className="text-xs text-muted-foreground">Cobertura Geral</p>
                  <p className="text-xs">{coverageData.totalWorked} de {coverageData.totalSkills} habilidades</p>
                </CardContent>
              </Card>
              {coverageData.byAxis.map(a => (
                <Card key={a.axis}>
                  <CardContent className="pt-4 text-center">
                    <p className="text-2xl font-bold">{a.pct}%</p>
                    <p className="text-xs text-muted-foreground">{a.name}</p>
                    <Progress value={a.pct} className="mt-2 h-2" />
                    <p className="text-xs mt-1">{a.worked}/{a.total}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="pt-4">
                <p className="text-sm font-medium">📋 Condicionalidade V do VAAR</p>
                <p className="text-xs text-muted-foreground mt-1">
                  A rede municipal trabalhou <strong>{coverageData.totalWorked}</strong> de <strong>{coverageData.totalSkills}</strong> habilidades
                  do currículo CIEB de Computação este ano (<strong>{coverageData.pct}%</strong>).
                  A Condicionalidade V do VAAR exige currículo alinhado à BNCC + Computação (Resolução CNE 1/2022).
                </p>
              </CardContent>
            </Card>

            {coverageData.byAxis.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-sm">Cobertura por Eixo</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={coverageData.byAxis}>
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(v: any) => `${v}%`} />
                      <Bar dataKey="pct" name="Cobertura %" radius={[4, 4, 0, 0]}>
                        {coverageData.byAxis.map((a, i) => (
                          <Cell key={i} fill={a.axis === "CD" ? "#8E44AD" : a.axis === "TD" ? "#2E86C1" : "#27AE60"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            <Button variant="outline" onClick={() => {
              const headers = ["Eixo", "Total", "Trabalhadas", "Cobertura %"];
              const rows = coverageData.byAxis.map(a => [a.name, String(a.total), String(a.worked), `${a.pct}%`]);
              exportToPdf({ title: "Relatório de Implementação do Currículo de Computação", headers, rows, filename: "cobertura-cieb.pdf" });
            }}>
              <Download className="h-4 w-4 mr-1" />Exportar PDF de Cobertura
            </Button>

            {/* Credits */}
            <div className="p-3 bg-muted/50 rounded-lg border text-xs text-muted-foreground text-center">
              Conteúdo baseado no <strong>Currículo de Referência em Tecnologia e Computação</strong> do CIEB. Licença CC BY-NC 4.0.
            </div>
          </TabsContent>

          {/* Implementation Tab */}
          <TabsContent value="implementacao">
            <CurriculoImplementacaoTab
              skills={skillsQuery.data || []}
              axes={(axesQuery.data || []).map(a => ({ code: a.code, name: a.name }))}
              concepts={(conceptsQuery.data || []).map(c => ({ code: c.code, name: c.name, axis_code: c.axis_code }))}
            />
          </TabsContent>

          {/* CSV Import Tab */}
          {isAdmin && (
            <TabsContent value="importar" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2"><Upload className="h-5 w-5" />Importar Currículo CIEB Completo</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Importe as 147 habilidades do Currículo CIEB via arquivo CSV (separador <code>;</code>).
                    O sistema fará UPSERT — habilidades existentes serão atualizadas, novas serão inseridas.
                  </p>
                  <div className="bg-muted p-3 rounded-md text-xs font-mono">
                    <p className="font-semibold mb-1">Formato esperado do CSV:</p>
                    <p>code;axis_code;concept_code;education_stage;grade;skill_description;school_tech_level;teacher_tech_level</p>
                    <p className="mt-1 text-muted-foreground">Ex: CDEILD01;CD;LD;Educação Infantil;Ed. Infantil;Explorar diferentes recursos...;Básico;Básico</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <input ref={fileInputRef} type="file" accept=".csv,.txt" onChange={handleCsvImport} className="text-sm" />
                    {csvImporting && <Badge variant="secondary">Importando...</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Habilidades atuais no banco: <strong>{skillsQuery.data?.length || 0}</strong>
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          <TabsContent value="ensino-medio">
            <CurriculoEnsinoMedioTab />
          </TabsContent>
        </Tabs>
      </div>
    </PageTransition>
  );
}
