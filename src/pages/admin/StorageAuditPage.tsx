import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Database, Trash2, Link as LinkIcon, AlertTriangle, FileCheck, Search, ShieldCheck } from "lucide-react";
import { PageTransition } from "@/components/ui/page-transition";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";

export default function StorageAuditPage() {
  const [auditResults, setAuditResults] = useState<{
    orphans: any[];
    valid: any[];
    totalSize: number;
    progress: number;
  }>({
    orphans: [],
    valid: [],
    totalSize: 0,
    progress: 0
  });

  const [isAuditing, setIsAuditing] = useState(false);
  const _queryClient = useQueryClient();

  const performAudit = async () => {
    setIsAuditing(true);
    setAuditResults({ orphans: [], valid: [], totalSize: 0, progress: 10 });
    
    try {
      // 1. List all files in 'documents' bucket
      const { data: files, error: storageError } = await supabase.storage.from("documents").list("", {
         limit: 1000
      });

      if (storageError) throw storageError;
      if (!files) return;

      setAuditResults(prev => ({ ...prev, progress: 40 }));

      // 2. Fetch all references from tables
      const [studentsRef, certsRef, hearingsRef] = await Promise.all([
        supabase.from("students").select("id, full_name, (SELECT auth.uid())"), // placeholder for now as students might not have document_url yet
        supabase.from("fire_safety_certificates").select("arquivo_url"),
        supabase.from("public_hearings").select("arquivos_urls")
      ]);

      const validUrls = new Set<string>();

      // Collect URLs from certificates
      certsRef.data?.forEach(c => { if (c.arquivo_url) validUrls.add(c.arquivo_url.split("/").pop() || ""); });
      
      // Collect URLs from hearings (JSONB)
      hearingsRef.data?.forEach(h => {
        if (h.arquivos_urls && Array.isArray(h.arquivos_urls)) {
          h.arquivos_urls.forEach((url: string) => validUrls.add(url.split("/").pop() || ""));
        }
      });

      setAuditResults(prev => ({ ...prev, progress: 70 }));

      // 3. Compare
      const orphans: any[] = [];
      const valid: any[] = [];
      let totalSize = 0;

      files.forEach(file => {
        totalSize += file.metadata.size;
        if (validUrls.has(file.name)) {
          valid.push(file);
        } else {
          orphans.push(file);
        }
      });

      setAuditResults({
        orphans,
        valid,
        totalSize,
        progress: 100
      });

      toast.success(`Auditoria concluída! ${orphans.length} arquivos órfãos encontrados.`);
    } catch (error: any) {
      console.error(error);
      toast.error("Erro na auditoria: " + error.message);
    } finally {
      setIsAuditing(false);
    }
  };

  const deleteOrphanMutation = useMutation({
    mutationFn: async (fileName: string) => {
      const { error } = await supabase.storage.from("documents").remove([fileName]);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Arquivo órfão removido com sucesso.");
      performAudit(); // Refresh
    }
  });

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-7xl mx-auto pb-12">
        <div className="glass-vibrant rounded-[3.5rem] p-10 text-slate-950 relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 mx-4 md:mx-0 transition-all duration-500 hover:shadow-2xl">
           <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent pointer-events-none" />
           <div className="w-24 h-24 rounded-[2.5rem] bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-[0_0_50px_rgba(245,158,11,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <Database className="h-10 w-10 animate-pulse" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Auditoria de Storage
                 </Badge>
                 <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                 <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2 cursor-pointer shadow-sm">
                    <ShieldCheck className="h-3 w-3 animate-pulse" /> Integridade PQC
                 </Badge>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 Validar <span className="text-amber-500 italic">Arquivos Órfãos</span>
              </h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
                 Análise profunda do bucket 'documents' para identificar anexos sem vínculo com cadastros ativos.
              </p>
           </div>

           <div className="flex items-center gap-4 relative z-10">
              <Button 
                onClick={performAudit} 
                disabled={isAuditing}
                className="h-14 bg-amber-500 text-white hover:bg-amber-600 px-10 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-amber-500/20 transition-all active:scale-95 flex items-center gap-3"
              >
                {isAuditing ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
                {isAuditing ? "Auditando..." : "Iniciar Auditoria"}
              </Button>
           </div>
        </div>

        {isAuditing && (
           <div className="px-4 space-y-4">
              <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">
                 <span>Processando Metadados...</span>
                 <span>{auditResults.progress}%</span>
              </div>
              <Progress value={auditResults.progress} className="h-2 bg-slate-100" />
           </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 px-4 md:px-0">
           <Card className="border-none shadow-soft rounded-[2.5rem] bg-white/40 backdrop-blur-md overflow-hidden group">
              <CardContent className="p-8 flex flex-col items-center text-center gap-4">
                 <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 group-hover:scale-110 transition-transform">
                    <AlertTriangle className="h-8 w-8" />
                 </div>
                 <div>
                    <p className="text-3xl font-black text-slate-950 leading-none">{auditResults.orphans.length}</p>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-2">Documentos Órfãos</p>
                 </div>
              </CardContent>
           </Card>

           <Card className="border-none shadow-soft rounded-[2.5rem] bg-white/40 backdrop-blur-md overflow-hidden group">
              <CardContent className="p-8 flex flex-col items-center text-center gap-4">
                 <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
                    <FileCheck className="h-8 w-8" />
                 </div>
                 <div>
                    <p className="text-3xl font-black text-slate-950 leading-none">{auditResults.valid.length}</p>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-2">Documentos Válidos</p>
                 </div>
              </CardContent>
           </Card>

           <Card className="border-none shadow-soft rounded-[2.5rem] bg-white/40 backdrop-blur-md overflow-hidden group">
              <CardContent className="p-8 flex flex-col items-center text-center gap-4">
                 <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                    <Database className="h-8 w-8" />
                 </div>
                 <div>
                    <p className="text-3xl font-black text-slate-950 leading-none">{formatSize(auditResults.totalSize)}</p>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-2">Volume Total Bucket</p>
                 </div>
              </CardContent>
           </Card>
        </div>

        <div className="px-4 md:px-0">
           <Card className="border-primary/5 shadow-premium overflow-hidden bg-white/70 backdrop-blur-md rounded-[2.5rem]">
              <CardHeader className="p-8 border-b border-primary/5 bg-primary/[0.02]">
                 <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="text-xl font-black uppercase tracking-tight">Listagem de Discrepâncias</CardTitle>
                        <CardDescription className="text-xs font-medium italic">Documentos que ocupam espaço sem possuir vínculo em tabelas operacionais.</CardDescription>
                    </div>
                    <Button variant="outline" className="rounded-xl h-10 border-amber-200 text-amber-600 font-black text-[10px] uppercase tracking-widest gap-2">
                       <Trash2 className="h-4 w-4" /> Deletar Todos Órfãos
                    </Button>
                 </div>
              </CardHeader>
              <CardContent className="p-0">
                 <table className="w-full text-left">
                    <thead>
                       <tr className="bg-slate-50 border-b border-primary/5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                          <th className="p-6">Nome do Arquivo</th>
                          <th className="p-6">Tamanho</th>
                          <th className="p-6">Criado em</th>
                          <th className="p-6 text-right">Ação Corretiva</th>
                       </tr>
                    </thead>
                    <tbody>
                       {auditResults.orphans.map((file) => (
                          <tr key={file.name} className="border-b border-primary/5 hover:bg-amber-500/[0.02] transition-colors group">
                             <td className="p-6">
                                <div className="flex items-center gap-3">
                                   <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600 shrink-0">
                                      <LinkIcon className="h-5 w-5" />
                                   </div>
                                   <span className="text-xs font-bold text-slate-700 truncate max-w-[300px]">{file.name}</span>
                                </div>
                             </td>
                             <td className="p-6 text-xs font-mono text-slate-500">{formatSize(file.metadata.size)}</td>
                             <td className="p-6 text-xs text-slate-500">{new Date(file.created_at).toLocaleString()}</td>
                             <td className="p-6 text-right">
                                <Button 
                                   onClick={() => deleteOrphanMutation.mutate(file.name)}
                                   variant="ghost" 
                                   size="icon" 
                                   className="h-10 w-10 text-rose-500 hover:bg-rose-500/10 rounded-xl opacity-0 group-hover:opacity-100 transition-all"
                                >
                                   <Trash2 className="h-5 w-5" />
                                </Button>
                             </td>
                          </tr>
                       ))}
                       {auditResults.orphans.length === 0 && !isAuditing && (
                          <tr>
                             <td colSpan={4} className="p-20 text-center text-slate-400 uppercase font-black text-[10px] tracking-[0.3em]">
                                Nenhum arquivo órfão detectado no momento.
                             </td>
                          </tr>
                       )}
                    </tbody>
                 </table>
              </CardContent>
           </Card>
        </div>
      </div>
    </PageTransition>
  );
}
