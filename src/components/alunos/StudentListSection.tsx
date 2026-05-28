import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Search, GraduationCap, Plus, Download, FileText, 
  Copy, ShieldCheck, Filter, List as ArrowRight, UserCheck, UserMinus, 
  UserX, Sparkles, Building2, Fingerprint, CreditCard
} from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";
import { cn } from "@/lib/utils";
import React, { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";


const situationColors: Record<string, { bg: string, text: string, icon: any }> = {
  Ativo: { bg: "bg-emerald-500/10", text: "text-emerald-600", icon: UserCheck },
  Transferido: { bg: "bg-amber-500/10", text: "text-amber-600", icon: UserMinus },
  Evadido: { bg: "bg-rose-500/10", text: "text-rose-600", icon: UserX },
  Desistente: { bg: "bg-rose-500/10", text: "text-rose-600", icon: UserX },
  Aprovado: { bg: "bg-emerald-500/10", text: "text-emerald-600", icon: UserCheck },
  Reprovado: { bg: "bg-rose-500/10", text: "text-rose-600", icon: UserX },
};

interface StudentListSectionProps {
  students: any[] | undefined;
  schools: { id: string; name: string }[];
  search: string;
  onSearchChange: (value: string) => void;
  schoolFilter: string;
  onSchoolFilterChange: (value: string) => void;
  situationFilter: string;
  onSituationFilterChange: (value: string) => void;
  canManage: boolean;
  dupLoading: boolean;
  onDetectDuplicates: () => void;
  onOpenNew: () => void;
  onOpenEdit: (student: any) => void;
  onLgpdRequest: (student: any) => void;
  onEnrollFace: (student: any) => void;
}

export function StudentListSection({
  students, schools, search, onSearchChange, schoolFilter, onSchoolFilterChange,
  situationFilter, onSituationFilterChange, canManage, dupLoading,
  onDetectDuplicates, onOpenNew, onOpenEdit, onLgpdRequest, onEnrollFace, onShowCard
}: StudentListSectionProps) {
  const filtered = students?.filter(s =>
    s.full_name.toLowerCase().includes(search.toLowerCase()) || (s.cpf && s.cpf.includes(search))
  );

  const handleExportCsv = () => {
    if (!filtered?.length) return;
    exportToCsv("alunos.csv", ["Nome", "CPF", "Escola", "Situação", "Data Nascimento", "Matrícula", "Gênero", "Mãe", "Pai"],
      filtered.map(s => [s.full_name, s.cpf, (s as any).schools?.name, s.situation, s.birth_date, s.enrollment_number, s.gender, s.mother_name, s.father_name]));
  };

  const handleExportPdf = () => {
    if (!filtered?.length) return;
    const totalAtivos = filtered.filter(s => s.situation === "Ativo").length;
    exportToPdf({
      title: "Relatório de Alunos",
      subtitle: schoolFilter !== "all" ? `Escola: ${schools?.find(s => s.id === schoolFilter)?.name}` : "Todas as escolas",
      filename: "relatorio_alunos.pdf", orientation: "landscape",
      headers: ["Nome", "CPF", "Escola", "Situação", "Nascimento", "Matrícula", "Gênero", "Mãe"],
      rows: filtered.map(s => [s.full_name, s.cpf, (s as any).schools?.name, s.situation, s.birth_date, s.enrollment_number, s.gender, s.mother_name]),
      summary: [{ label: "Total", value: filtered.length }, { label: "Ativos", value: totalAtivos }, { label: "Inativos", value: filtered.length - totalAtivos }],
    });
  };

  const parentRef = useRef<HTMLDivElement>(null);

  const rowVirtualizer = useVirtualizer({
    count: filtered?.length || 0,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 85,
    overscan: 5,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();

  return (
    <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-12">
      {/* Dynamic Header Lucid Art */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
             <GraduationCap className="h-6 w-6 text-primary" /> Lista de Alunos
          </h1>
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-muted-foreground">
              Aqui você vê todos os alunos da nossa cidade.
            </p>
            <Badge className="bg-primary/5 text-primary border-none rounded-full px-2 py-0 h-5 text-[10px] font-black uppercase tracking-widest shadow-inner">
               {filtered?.length} Alunos Catalogados
            </Badge>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {canManage && (
            <Button 
              variant="ghost" 
              onClick={onDetectDuplicates} 
              disabled={dupLoading} 
              className="h-12 bg-white/40 backdrop-blur-md border border-primary/5 rounded-2xl px-6 text-[10px] font-black uppercase tracking-[0.2em] hover:bg-white transition-all flex gap-3 text-primary"
            >
              <Copy className="h-4 w-4" /> 
              {dupLoading ? "Processando..." : "Procurar Alunos Repetidos"}
            </Button>
          )}

          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-2xl border border-primary/5 shadow-premium h-12 ml-2">
             <button onClick={handleExportPdf} className="p-2.5 hover:bg-white rounded-xl transition-all text-primary/60 hover:text-primary active:scale-95" title="Exportar PDF">
                <FileText className="h-5 w-5" />
             </button>
             <button onClick={handleExportCsv} className="p-2.5 hover:bg-white rounded-xl transition-all text-primary/60 hover:text-primary active:scale-95" title="Exportar CSV">
                <Download className="h-5 w-5" />
             </button>
          </div>

          <Button 
            onClick={onOpenNew} 
            className="h-12 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium hover:shadow-xl active:scale-95 transition-all px-8 ml-2"
          >
            <Plus className="h-4 w-4 mr-2" /> 
            Cadastrar Novo Aluno
          </Button>
        </div>
      </div>

      {/* Modern Filter Station Lucid Art */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-white/50 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium">
         <div className="lg:col-span-6 relative group" data-tour="search-students">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/40 group-focus-within:text-primary transition-all" />
            <Input 
               placeholder="Consultar por nome completo ou CPF..." 
               value={search} 
               onChange={e => onSearchChange(e.target.value)} 
               className="h-14 pl-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-bold text-xs transition-all hover:bg-white" 
            />
         </div>
         
         <div className="lg:col-span-3">
            <Select value={schoolFilter} onValueChange={onSchoolFilterChange}>
               <SelectTrigger className="h-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 shadow-sm hover:bg-white transition-all text-foreground">
                  <SelectValue placeholder="Todas as Unidades" />
               </SelectTrigger>
               <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                  <SelectItem value="all" className="text-xs font-bold uppercase tracking-widest">Todas as Unidades</SelectItem>
                  {schools?.map(s => <SelectItem key={s.id} value={s.id} className="text-xs font-bold">{s.name}</SelectItem>)}
               </SelectContent>
            </Select>
         </div>

         <div className="lg:col-span-3 flex gap-3">
            <Select value={situationFilter} onValueChange={onSituationFilterChange}>
               <SelectTrigger className="h-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 shadow-sm hover:bg-white transition-all text-foreground">
                  <SelectValue placeholder="Situação" />
               </SelectTrigger>
               <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                  <SelectItem value="all" className="text-xs font-bold uppercase tracking-widest">Todas as Situações</SelectItem>
                  <SelectItem value="Ativo" className="text-xs font-bold uppercase">Ativo</SelectItem>
                  <SelectItem value="Transferido" className="text-xs font-bold uppercase">Transferido</SelectItem>
                  <SelectItem value="Evadido" className="text-xs font-bold uppercase">Evadido</SelectItem>
               </SelectContent>
            </Select>
            <Button variant="ghost" className="h-14 w-14 bg-white/60 border border-primary/5 rounded-2xl px-0 hover:bg-white transition-all text-primary/60">
               <Filter className="h-5 w-5" />
            </Button>
         </div>
      </div>

      {/* Main Content Area Lucid Art */}
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
         <Card className="border-primary/5 shadow-premium overflow-hidden bg-white/70 backdrop-blur-md rounded-[2.5rem]">
           <CardContent ref={parentRef} className="p-0 overflow-auto scrollbar-hide max-h-[600px]">
             <table className="w-full text-[11px] font-black border-collapse">
               <thead className="sticky top-0 z-10 bg-white/90 backdrop-blur-md shadow-sm">
                 <tr className="border-b border-primary/5">
                   <th className="text-left p-6 text-muted-foreground uppercase tracking-widest">Nome do Aluno</th>
                   <th className="text-left p-6 text-muted-foreground uppercase tracking-widest hidden md:table-cell">Escola</th>
                   <th className="text-center p-6 text-muted-foreground uppercase tracking-widest">Como ele está hoje?</th>
                   <th className="text-right p-6 text-muted-foreground uppercase tracking-widest">Mais Opções</th>
                 </tr>
               </thead>
               <tbody>
                 {virtualItems.length > 0 && virtualItems[0].start > 0 ? (
                   <tr>
                     <td style={{ height: `${virtualItems[0].start}px` }} colSpan={4} />
                   </tr>
                 ) : null}

                 {virtualItems.map((virtualRow) => {
                   const idx = virtualRow.index;
                   const s = filtered[idx];
                   const sit = situationColors[s.situation || "Ativo"] || { bg: "bg-muted", text: "text-muted-foreground", icon: UserCheck };
                   const SitIcon = sit.icon;
                   return (
                     <tr 
                       key={s.id} 
                       data-index={virtualRow.index}
                       ref={rowVirtualizer.measureElement}
                       className={`group border-b border-primary/5 hover:bg-primary/[0.04] transition-all duration-300 cursor-pointer ${idx % 2 === 0 ? 'bg-white/30' : 'bg-transparent'}`}
                       onClick={() => onOpenEdit(s)}
                     >
                       <td className="p-6">
                         <div className="flex items-center gap-4">
                           <div className="w-12 h-12 rounded-[1.2rem] bg-white flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all shadow-sm border border-primary/5 group-hover:rotate-6 shrink-0">
                             <GraduationCap className="h-6 w-6" />
                           </div>
                           <div className="flex flex-col">
                              <span className="text-sm font-black text-foreground tracking-tighter group-hover:text-primary transition-colors uppercase truncate max-w-[200px] md:max-w-[300px]">{s.full_name}</span>
                              <div className="flex items-center gap-2 mt-0.5">
                                 <Fingerprint className="h-3 w-3 text-muted-foreground/40 shrink-0" />
                                 <span className="text-[9px] text-muted-foreground/60 uppercase tracking-[0.2em]">{s.cpf || "SEM DOCUMENTO CPF"}</span>
                              </div>
                           </div>
                         </div>
                       </td>
                       <td className="p-6 hidden md:table-cell font-bold text-muted-foreground italic">
                         <div className="flex items-center gap-2">
                            <Building2 className="h-3.5 w-3.5 opacity-40 shrink-0" />
                            <span className="truncate max-w-[200px] lg:max-w-[240px]">{(s as any).schools?.name || "Unidade não vinculada"}</span>
                         </div>
                       </td>
                       <td className="p-6 text-center">
                         <Badge className={cn("rounded-full px-4 h-7 text-[9px] font-black uppercase tracking-tight border-none shadow-sm gap-2", sit.bg, sit.text)}>
                           <SitIcon className="h-3 w-3 shrink-0" />
                           {s.situation || "Ativo"}
                         </Badge>
                       </td>
                       <td className="p-6 text-right">
                         <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300">
                            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onShowCard(s); }} className="h-10 w-10 hover:bg-emerald-500/10 hover:text-emerald-600 rounded-xl transition-all" title="Ver Carteirinha Digital">
                               <CreditCard className="h-4.5 w-4.5" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onEnrollFace(s); }} className="h-10 w-10 hover:bg-primary/10 hover:text-primary rounded-xl transition-all" title="Ver Biometria Facial">
                               <Fingerprint className="h-4.5 w-4.5" />
                            </Button>
                           <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onOpenEdit(s); }} className="h-10 w-10 hover:bg-primary/10 hover:text-primary rounded-xl transition-all" title="Ver Prontuário">
                             <FileText className="h-4.5 w-4.5" />
                           </Button>
                           {canManage && (
                             <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onLgpdRequest(s); }} className="h-10 w-10 hover:bg-rose-500/10 hover:text-rose-600 rounded-xl transition-all" title="Proteção LGPD">
                               <ShieldCheck className="h-4.5 w-4.5" />
                             </Button>
                           )}
                           <Button variant="ghost" size="icon" className="h-10 w-10 hover:bg-indigo-500/10 hover:text-indigo-600 rounded-xl transition-all">
                              <ArrowRight className="h-5 w-5" />
                           </Button>
                         </div>
                       </td>
                     </tr>
                   );
                 })}

                 {virtualItems.length > 0 && virtualItems[virtualItems.length - 1].end < rowVirtualizer.getTotalSize() ? (
                   <tr>
                     <td style={{ height: `${rowVirtualizer.getTotalSize() - virtualItems[virtualItems.length - 1].end}px` }} colSpan={4} />
                   </tr>
                 ) : null}
               </tbody>
             </table>
           </CardContent>
         </Card>


         {filtered?.length === 0 && (
           <div className="py-24 text-center space-y-4 bg-white/40 backdrop-blur-md rounded-[2.5rem] border border-dashed border-primary/10">
              <div className="w-20 h-20 rounded-full bg-primary/5 mx-auto flex items-center justify-center text-primary/20">
                 <GraduationCap className="h-10 w-10" />
              </div>
              <p className="font-black text-muted-foreground uppercase tracking-[0.2em] text-xs">Não encontramos nenhum aluno com esse nome.</p>
              <Button variant="ghost" onClick={() => onSearchChange("")} className="text-primary font-black text-[10px] uppercase tracking-widest hover:bg-primary/5">Limpar Busca</Button>
           </div>
         )}
      </div>

      {/* Institutional Insight Lucid Art */}
      <div className="p-10 rounded-[3rem] bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent border border-primary/10 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden group shadow-inner mt-12">
         <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform">
            <UserCheck className="h-10 w-10 animate-sparkle" />
         </div>
         <div className="space-y-1 relative z-10 text-center md:text-left">
            <h3 className="text-xl font-black text-foreground tracking-tighter uppercase leading-none mb-2">Informações dos Alunos</h3>
            <p className="text-sm text-muted-foreground font-medium max-w-4xl leading-relaxed italic">
               Cuidar bem das informações dos nossos alunos garante que eles tenham tudo o que precisam para aprender bem. Isso também ajuda a cidade a receber os recursos para merenda e transporte escolar de forma correta.
            </p>
         </div>
         <Sparkles className="absolute -right-12 -top-12 h-64 w-64 text-primary/5 group-hover:rotate-45 transition-transform duration-1000" />
      </div>
    </div>
  );
}
