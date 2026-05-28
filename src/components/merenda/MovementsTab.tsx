import { useState } from "react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { ArrowUpDown, ArrowDownRight, ArrowUpRight, ShieldCheck, BoxSelect, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  stockMovements: any[];
}

export default function MovementsTab({ stockMovements }: Props) {
  const [filterType, setFilterType] = useState("todos");

  const filtered = filterType === "todos"
    ? stockMovements
    : stockMovements.filter((m: any) => m.movement_type === filterType);

  const getTypeBadge = (type: string) => {
    switch (type?.toLowerCase()) {
      case "entrada": return (
        <Badge className="bg-emerald-50 text-emerald-600 border-emerald-100 gap-1 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center">
          <ArrowDownRight className="h-3 w-3" /> Entrada
        </Badge>
      );
      case "saída": case "saida": return (
        <Badge className="bg-rose-50 text-rose-600 border-rose-100 gap-1 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center">
          <ArrowUpRight className="h-3 w-3" /> Saída
        </Badge>
      );
      case "ajuste": return (
        <Badge className="bg-indigo-50 text-indigo-600 border-indigo-100 gap-1 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center">
          <ShieldCheck className="h-3 w-3" /> Ajuste CGE
        </Badge>
      );
      default: return <Badge variant="outline" className="rounded-full px-3 py-1 text-[9px] font-black uppercase tracking-widest">{type}</Badge>;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
        <div className="p-8 bg-primary/5 border-b border-primary/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
           <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-[1.5rem] bg-white flex items-center justify-center text-primary shadow-sm border border-primary/10 group-hover:rotate-6 transition-transform">
                 <ArrowUpDown className="h-8 w-8" />
              </div>
              <div>
                 <CardTitle className="text-2xl font-black tracking-tighter text-indigo-950 uppercase">Rastreamento de Insumos</CardTitle>
                 <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-1">Audit Trail de Movimentações Físicas</p>
              </div>
           </div>
           
           <div className="relative">
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-48 h-14 bg-white border-none rounded-xl font-bold text-xs uppercase px-4 shadow-sm">
                  <SelectValue placeholder="Filtro Operacional" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-none shadow-premium">
                  <SelectItem value="todos" className="font-bold text-[10px] uppercase py-2">Visão Holística</SelectItem>
                  <SelectItem value="entrada" className="font-bold text-[10px] uppercase py-2">Apenas Entradas</SelectItem>
                  <SelectItem value="saida" className="font-bold text-[10px] uppercase py-2">Apenas Saídas</SelectItem>
                  <SelectItem value="ajuste" className="font-bold text-[10px] uppercase py-2">Ajustes Auditados</SelectItem>
                </SelectContent>
              </Select>
           </div>
        </div>
        
        <CardContent className="p-0">
          <div className="overflow-x-auto min-h-[400px]">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-primary/[0.03] border-b border-primary/5">
                <tr>
                  <th className="h-16 px-8 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Data/Hora (Registro)</th>
                  <th className="h-16 px-6 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Ativo Logístico</th>
                  <th className="h-16 px-6 text-center text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Classificação</th>
                  <th className="h-16 px-6 text-right text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Volume</th>
                  <th className="h-16 px-8 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground w-1/3">Descrição / Motivo Físico</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/5">
                {filtered.map((m: any, i: number) => {
                  const isSaida = m.movement_type === "saida" || m.movement_type === "saída";
                  return (
                    <tr key={m.id} className={cn("hover:bg-primary/[0.02] transition-colors group", i % 2 === 0 ? "bg-transparent" : "bg-primary/[0.01]")}>
                      <td className="h-16 px-8 font-black text-slate-500 text-[11px] tracking-widest flex items-center gap-3">
                         <Clock className="h-4 w-4 text-emerald-500/50" />
                         {format(new Date(m.created_at), "dd/MM/yyyy • HH:mm")}
                      </td>
                      <td className="h-16 px-6">
                         <span className="font-black text-indigo-950 text-xs uppercase">{m.meal_inventory?.item_name || "—"}</span>
                      </td>
                      <td className="h-16 px-6 flex justify-center mt-3">
                         {getTypeBadge(m.movement_type)}
                      </td>
                      <td className={cn("h-16 px-6 text-right font-black text-sm", isSaida ? "text-rose-500" : "text-emerald-500")}>
                         {isSaida ? "-" : "+"}{m.quantity} <span className="text-[10px] opacity-40 uppercase">{m.meal_inventory?.unit || ""}</span>
                      </td>
                      <td className="h-16 px-8 text-[10px] font-bold text-slate-400 max-w-[200px] truncate uppercase tracking-wider">
                         {m.reason || "—"}
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                     <td colSpan={5} className="py-24 text-center">
                        <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 mx-auto mb-4">
                           <BoxSelect className="h-8 w-8" />
                        </div>
                        <p className="text-sm font-black text-slate-900 uppercase tracking-widest">Gabinete Vazio</p>
                        <p className="text-[10px] text-slate-400 font-medium uppercase tracking-[0.2em] mt-1">O filtro não retornou nenhuma alteração de caixa.</p>
                     </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
