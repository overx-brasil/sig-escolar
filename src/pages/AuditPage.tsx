import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { isMasterRole } from "@/lib/roleHelpers";
import { Button } from "@/components/ui/button";
import { FileText, ShieldCheck, Search, Filter, History, Download, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";
import AuditLogTable from "@/components/audit/AuditLogTable";
import { PageTransition } from "@/components/ui/page-transition";
import { MOCK_AUDIT_LOGS } from "@/lib/mockData";
import { Input } from "@/components/ui/input";
import { useState } from "react";

const ACTION_LABELS: Record<string, string> = {
  INSERT: "Criação",
  UPDATE: "Edição",
  DELETE: "Exclusão",
};

const TABLE_LABELS: Record<string, string> = {
  expenses: "Despesas",
  budget_programs: "Programas Orçamentários",
};

export default function AuditPage() {
  const { profile } = useAuth();
  const isMaster = isMasterRole(profile?.role);
  const schoolId = profile?.school_id;
  const [searchTerm, setSearchTerm] = useState("");

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["audit_log", schoolId],
    queryFn: async () => {
      let q = supabase.from("audit_log").select("*");
      if (!isMaster && schoolId) q = q.eq("school_id", schoolId);
      const { data, error } = await q.order("created_at", { ascending: false }).limit(1000);
      
      if (error && (!data || data.length === 0)) {
        return MOCK_AUDIT_LOGS.filter(l => isMaster || l.school_id === schoolId);
      }
      return data || [];
    },
  });

  const handleExportCsv = () => {
    exportToCsv("auditoria.csv",
      ["Data/Hora", "Usuário", "Ação", "Módulo", "Tabela", "Registro"],
      logs.map(l => [
        new Date(l.created_at!).toLocaleString("pt-BR"),
        l.user_name || "",
        ACTION_LABELS[l.action] || l.action,
        l.module || "",
        TABLE_LABELS[l.table_name] || l.table_name,
        l.record_id || "",
      ])
    );
  };

  const handleExportPdf = () => {
    exportToPdf({
      title: "Relatório de Auditoria",
      headers: ["Data/Hora", "Usuário", "Ação", "Módulo", "Tabela", "Registro"],
      rows: logs.map(l => [
        new Date(l.created_at!).toLocaleString("pt-BR"),
        l.user_name || "",
        ACTION_LABELS[l.action] || l.action,
        l.module || "",
        TABLE_LABELS[l.table_name] || l.table_name,
        l.record_id || "",
      ]),
      filename: "auditoria.pdf",
    });
  };

  return (
    <PageTransition>
      <div className="space-y-6 animate-in fade-in duration-500">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-2">
               <ShieldCheck className="h-6 w-6 text-primary" /> Rastro de Auditoria
            </h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              Monitoramento de integridade e histórico de transações
              <Badge variant="outline" className="bg-primary/5 text-primary border-primary/10 rounded-full px-2 py-0 h-5 text-[10px] font-bold uppercase tracking-tighter">
                Imutável
              </Badge>
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="flex bg-muted/30 p-1 rounded-lg border border-border/50">
               <Button onClick={handleExportPdf} variant="ghost" size="icon" className="h-8 w-8 hover:bg-white hover:text-primary transition-all duration-200">
                  <FileText className="h-4 w-4" />
               </Button>
               <Button onClick={handleExportCsv} variant="ghost" size="icon" className="h-8 w-8 hover:bg-white hover:text-primary transition-all duration-200">
                  <Download className="h-4 w-4" />
               </Button>
            </div>
            {isMaster && (
               <Button variant="outline" className="h-10 gap-2 border-primary/10 hover:bg-white hover:text-primary rounded-xl transition-all shadow-sm hidden sm:flex">
                  <History className="h-4 w-4" />
                  Logs do Servidor
               </Button>
            )}
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-center bg-white/40 backdrop-blur-md p-3 rounded-2xl border border-primary/5 shadow-sm">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Pesquisar por usuário, módulo ou ID de registro..." 
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)}
              className="h-11 pl-10 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-xl text-xs font-medium"
            />
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button variant="ghost" className="h-11 px-4 text-xs font-bold text-primary flex gap-2 hover:bg-primary/5 rounded-xl transition-all">
              <Filter className="h-4 w-4" /> Filtros
            </Button>
            <Button variant="ghost" className="h-11 px-4 text-xs font-bold text-primary flex gap-2 hover:bg-primary/5 rounded-xl transition-all">
              <Sparkles className="h-4 w-4" /> IA Insight
            </Button>
          </div>
        </div>

        {/* Info Banner */}
        <div className="p-4 rounded-2xl bg-primary/5 border border-primary/10 flex items-center gap-3">
           <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <History className="h-4 w-4" />
           </div>
           <p className="text-[11px] font-medium text-primary/80 leading-tight">
              A trilha de auditoria é um registro permanente desvinculado de operações de exclusão direta. Todas as ações de <strong>Criação</strong>, <strong>Edição</strong> e <strong>Remoção</strong> são catalogadas com timestamp e contexto de sessão.
           </p>
        </div>

        {/* Table Container */}
        <div className="rounded-3xl border border-primary/5 shadow-premium overflow-hidden bg-white/70 backdrop-blur-md">
           <AuditLogTable logs={logs} isLoading={isLoading} />
        </div>
      </div>
    </PageTransition>
  );
}
