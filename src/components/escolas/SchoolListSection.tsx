import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Search, School, Pencil, Download, FileText, Plus, 
  MapPin, Phone, User, Building2, 
  Sparkles, Filter, LayoutGrid, List as ListIcon,
  Fingerprint, GraduationCap
} from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";
import { cn } from "@/lib/utils";

interface SchoolListSectionProps {
  schools: any[];
  canManage: boolean;
  onEdit: (school: any) => void;
  onNew: () => void;
}

export default function SchoolListSection({ schools, canManage, onEdit, onNew }: SchoolListSectionProps) {
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const filtered = schools?.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.principal_name || "").toLowerCase().includes(search.toLowerCase()) ||
    (s.code_inep || "").toLowerCase().includes(search.toLowerCase())
  );

  const handleExportCsv = () => {
    const headers = ["Nome", "INEP", "Endereço", "Telefone", "Email", "Diretor(a)"];
    const rows = filtered?.map(s => [s.name, s.code_inep, s.address, s.phone, s.email, s.principal_name]) || [];
    exportToCsv("escolas.csv", headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ["Nome", "INEP", "Endereço", "Telefone", "Email", "Diretor(a)"];
    const rows = filtered?.map(s => [s.name, s.code_inep, s.address, s.phone, s.email, s.principal_name]) || [];
    exportToPdf({ title: "Relatório de Escolas", headers, rows, filename: "escolas.pdf" });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-12">
      {/* Dynamic Header Lucid Art */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-black text-foreground tracking-tighter uppercase flex items-center gap-3">
             <Building2 className="h-6 w-6 text-primary" /> Unidades Relevantes
          </h1>
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-muted-foreground">
              Ecossistema Educacional de Santa Quitéria
            </p>
            <Badge className="bg-primary/5 text-primary border-none rounded-full px-2 py-0 h-5 text-[10px] font-black uppercase tracking-widest shadow-inner">
               {filtered?.length} Registros
            </Badge>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-2xl border border-primary/5 shadow-premium">
             <button onClick={handleExportPdf} className="p-2.5 hover:bg-white rounded-xl transition-all text-primary/60 hover:text-primary active:scale-95" title="Exportar PDF">
                <FileText className="h-5 w-5" />
             </button>
             <button onClick={handleExportCsv} className="p-2.5 hover:bg-white rounded-xl transition-all text-primary/60 hover:text-primary active:scale-95" title="Exportar CSV">
                <Download className="h-5 w-5" />
             </button>
             <div className="w-px h-6 bg-primary/10 mx-2 self-center" />
             <button 
               onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")} 
               className="p-2.5 hover:bg-white rounded-xl transition-all text-primary/60 hover:text-primary active:scale-95"
               title={viewMode === "grid" ? "Ver em Lista" : "Ver em Grade"}
             >
                {viewMode === "grid" ? <ListIcon className="h-5 w-5" /> : <LayoutGrid className="h-5 w-5" />}
             </button>
          </div>

          {canManage && (
            <Button 
              onClick={onNew} 
              className="h-12 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium hover:shadow-xl active:scale-95 transition-all px-8 ml-2"
            >
              <Plus className="h-4 w-4 mr-2" /> 
              Nova Escola
            </Button>
          )}
        </div>
      </div>

      {/* Modern Filter Glass Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-white/50 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium">
         <div className="lg:col-span-9 relative group" data-tour="search-schools">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/40 group-focus-within:text-primary transition-all" />
            <Input 
               placeholder="Consultar por nome, código INEP ou diretor(a)..." 
               value={search} 
               onChange={(e) => setSearch(e.target.value)} 
               className="h-14 pl-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-bold text-xs transition-all hover:bg-white" 
            />
         </div>
         <div className="lg:col-span-3">
            <Button variant="ghost" className="w-full h-14 bg-white/60 border border-primary/5 rounded-2xl px-6 text-[10px] font-black uppercase tracking-[0.2em] hover:bg-white transition-all flex gap-3 text-primary/60 hover:text-primary">
               <Filter className="h-5 w-5" /> Filtros Deep
            </Button>
         </div>
      </div>

      <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
        {viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered?.map((s) => (
              <Card 
                key={s.id} 
                className="group border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-8 hover:bg-white transition-all cursor-pointer relative overflow-hidden"
                onClick={() => canManage && onEdit(s)}
              >
                <div className="absolute top-0 right-0 p-8 flex flex-col items-end gap-2 z-10 translate-x-4 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all duration-500">
                   {canManage && (
                      <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl bg-white border-primary/10 text-primary shadow-lg hover:bg-primary hover:text-white transition-all">
                         <Pencil className="h-4 w-4" />
                      </Button>
                   )}
                </div>

                <div className="space-y-6 relative z-10">
                   <div className="flex items-start gap-6">
                      <div className="w-16 h-16 rounded-[1.5rem] bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all duration-500 shadow-inner group-hover:rotate-6">
                         <School className="h-8 w-8" />
                      </div>
                      <div className="space-y-1">
                         <Badge className={cn("rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase tracking-widest border-none mb-1 shadow-sm", 
                           s.is_active ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600")}>
                           {s.is_active ? "Inativa" : "Inativa"}
                         </Badge>
                         <h3 className="text-xl font-black text-foreground tracking-tight leading-tight group-hover:text-primary transition-colors">{s.name}</h3>
                         <div className="flex items-center gap-1.5 text-[10px] font-black text-muted-foreground uppercase opacity-60">
                            <Fingerprint className="h-3 w-3" /> INEP: {s.code_inep || "N/A"}
                         </div>
                      </div>
                   </div>

                   <div className="grid grid-cols-1 gap-3 pt-6 border-t border-primary/5">
                      <div className="flex items-center gap-3 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors group/item">
                         <div className="h-8 w-8 rounded-xl bg-slate-50 flex items-center justify-center group-hover/item:bg-primary/5 group-hover/item:text-primary transition-all">
                            <User className="h-4 w-4" />
                         </div>
                         <div className="flex flex-col">
                            <span className="text-[9px] font-black uppercase tracking-wider opacity-40 leading-none mb-0.5">Gestão Atual</span>
                            <span className="truncate">{s.principal_name || "Não atribuído"}</span>
                         </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors group/item">
                         <div className="h-8 w-8 rounded-xl bg-slate-50 flex items-center justify-center group-hover/item:bg-primary/5 group-hover/item:text-primary transition-all">
                            <MapPin className="h-4 w-4" />
                         </div>
                         <div className="flex flex-col">
                            <span className="text-[9px] font-black uppercase tracking-wider opacity-40 leading-none mb-0.5">Localização</span>
                            <span className="truncate">{s.address || "Endereço indisponível"}</span>
                         </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors group/item">
                         <div className="h-8 w-8 rounded-xl bg-slate-50 flex items-center justify-center group-hover/item:bg-primary/5 group-hover/item:text-primary transition-all">
                            <Phone className="h-4 w-4" />
                         </div>
                         <div className="flex flex-col flex-1">
                            <span className="text-[9px] font-black uppercase tracking-wider opacity-40 leading-none mb-0.5">Contato Direto</span>
                            <span className="truncate">{s.phone || "Sem telefone"}</span>
                         </div>
                         <Badge variant="outline" className="ml-auto rounded-lg text-[10px] font-black bg-white border-primary/5">Ativo</Badge>
                      </div>
                   </div>
                </div>

                <div className="absolute -left-4 -bottom-4 opacity-[0.03] pointer-events-none group-hover:scale-110 transition-transform duration-700">
                   <Building2 className="h-40 w-40" />
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-primary/5 shadow-premium overflow-hidden bg-white/70 backdrop-blur-md rounded-[2.5rem]">
            <CardContent className="p-0 overflow-x-auto scrollbar-hide">
              <table className="w-full text-[11px] font-bold border-collapse">
                <thead>
                  <tr className="bg-primary/[0.02] border-b border-primary/5">
                    <th className="text-left p-6 font-black text-muted-foreground uppercase tracking-widest">Unidade Escolar</th>
                    <th className="text-left p-6 font-black text-muted-foreground uppercase tracking-widest">Código INEP</th>
                    <th className="text-left p-6 font-black text-muted-foreground uppercase tracking-widest hidden md:table-cell">Direção</th>
                    <th className="text-left p-6 font-black text-muted-foreground uppercase tracking-widest hidden lg:table-cell">Região</th>
                    <th className="text-center p-6 font-black text-muted-foreground uppercase tracking-widest">Status</th>
                    {canManage && <th className="text-right p-6 font-black text-muted-foreground uppercase tracking-widest">Ações</th>}
                  </tr>
                </thead>
                <tbody>
                  {filtered?.map((s, idx) => (
                    <tr 
                      key={s.id} 
                      className={`group border-b border-primary/5 hover:bg-primary/[0.04] transition-all duration-300 cursor-pointer ${idx % 2 === 0 ? 'bg-white/30' : 'bg-transparent'}`}
                      onClick={() => canManage && onEdit(s)}
                    >
                      <td className="p-6">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all shadow-sm border border-primary/5 group-hover:rotate-6">
                            <Building2 className="h-5 w-5" />
                          </div>
                          <div className="flex flex-col">
                             <span className="text-[13px] font-black text-foreground tracking-tight group-hover:text-primary transition-colors">{s.name}</span>
                             <span className="text-[9px] text-muted-foreground/60 uppercase tracking-widest">{s.email || "sem email institucional"}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-6 text-muted-foreground font-black tracking-widest">{s.code_inep || "—"}</td>
                      <td className="p-6 hidden md:table-cell text-foreground font-black">{s.principal_name || "—"}</td>
                      <td className="p-6 hidden lg:table-cell text-muted-foreground max-w-[200px] truncate">{s.neighborhood || s.city || "—"}</td>
                      <td className="p-6 text-center">
                        <Badge className={cn("rounded-full px-3 py-0.5 h-6 text-[10px] font-black uppercase tracking-tighter border-none shadow-sm", 
                           s.is_active ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600")}>
                          {s.is_active ? "Operacional" : "Inativa"}
                        </Badge>
                      </td>
                      {canManage && (
                        <td className="p-6 text-right">
                          <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onEdit(s); }} className="h-9 w-9 hover:bg-primary/10 hover:text-primary rounded-xl transition-all">
                             <Pencil className="h-4 w-4" />
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}

        {filtered?.length === 0 && (
          <div className="py-24 text-center space-y-4 bg-white/40 backdrop-blur-md rounded-[2.5rem] border border-dashed border-primary/10">
             <div className="w-20 h-20 rounded-full bg-primary/5 mx-auto flex items-center justify-center text-primary/20">
                <LayoutGrid className="h-10 w-10" />
             </div>
             <p className="font-black text-muted-foreground uppercase tracking-[0.2em] text-xs">Nenhum registro localizado nestes filtros.</p>
             <Button variant="ghost" onClick={() => setSearch("")} className="text-primary font-black text-[10px] uppercase tracking-widest hover:bg-primary/5">Limpar Filtros</Button>
          </div>
        )}
      </div>

      {/* Modern Contextual Footer Insight */}
      <div className="p-10 rounded-[3rem] bg-gradient-to-br from-indigo-600/5 via-primary/5 to-transparent border border-primary/10 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden group shadow-inner mt-12">
         <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-indigo-600 shadow-2xl border border-indigo-600/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform">
            <GraduationCap className="h-10 w-10 animate-sparkle" />
         </div>
         <div className="space-y-1 relative z-10 text-center md:text-left">
            <h3 className="text-xl font-black text-indigo-950 tracking-tighter uppercase leading-none mb-2">Protocolo de Unidade Escolar</h3>
            <p className="text-sm text-indigo-700/60 font-medium max-w-4xl leading-relaxed italic">
               As unidades escolares constituem o núcleo vital da rede municipal. O monitoramento centralizado de dados <strong>INEP</strong>, governança administrativa e fluxo pedagógico garante que cada escola receba os recursos necessários para atingir as metas do <strong>PDE</strong> local.
            </p>
         </div>
         <Sparkles className="absolute -right-12 -top-12 h-64 w-64 text-indigo-600/5 group-hover:rotate-45 transition-transform duration-1000" />
      </div>
    </div>
  );
}
