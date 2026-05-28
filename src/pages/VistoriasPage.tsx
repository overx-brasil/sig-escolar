import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, HardHat, Flame, ShieldAlert, Building2, FileDown, ExternalLink, Sparkles, Database } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageTransition } from "@/components/ui/page-transition";
import FacilityCheckDialog from "@/components/vistorias/FacilityCheckDialog";
import { GammaAIButton } from "@/components/ui/GammaAIButton";

export default function VistoriasPage() {
  const { profile } = useAuth();
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>("all");
  const [checkDialogOpen, setCheckDialogOpen] = useState(false);
  
  const isSecretaria = profile?.role === 'secretaria_educacao';
  const schoolId = isSecretaria ? selectedSchoolId : profile?.school_id;

  const { data: schools } = useQuery({
    queryKey: ["schools-vistorias"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (error) throw error;
      return data;
    },
    enabled: isSecretaria,
  });

  const { data: vistorias } = useQuery({
    queryKey: ["facility-checks", schoolId],
    queryFn: async () => {
      let query = supabase.from("facility_checks" as any).select(`*, schools(name)`).order("data_check", { ascending: false });
      if (schoolId && schoolId !== "all") query = query.eq("school_id", schoolId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const { data: bombeiros } = useQuery({
    queryKey: ["fire-safety-certs", schoolId],
    queryFn: async () => {
      let query = supabase.from("fire_safety_certificates" as any).select(`*, schools(name)`).order("data_validade", { ascending: true });
      if (schoolId && schoolId !== "all") query = query.eq("school_id", schoolId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  // Stats
  const totalChecks = vistorias?.length || 0;
  const reprovados = vistorias?.filter((v: any) => v.resultado === 'reprovado').length || 0;
  const vencidosBombeiros = bombeiros?.filter((b: any) => b.status === 'vencido').length || 0;

  return (
    <PageTransition>
      <div className="p-6 max-w-[1600px] mx-auto space-y-10 pb-12 animate-in fade-in duration-700">
        
        {/* White-First Header */}
        <div className="bg-white p-10 rounded-[3rem] text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <HardHat className="h-12 w-12" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-emerald-100 text-emerald-600 border-emerald-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em]">
                    Engenharia & Zeladoria
                 </Badge>
                 <span className="h-1 w-1 rounded-full bg-slate-200" />
                 <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Monitoramento Predial</span>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 Vistorias & <span className="text-primary italic font-medium">Compliance</span>
              </h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic text-balance">
                 Auditoria técnica de infraestrutura e gestão centralizada de alvarás do Corpo de Bombeiros.
              </p>
           </div>

           <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
              {isSecretaria && (
                <Select value={selectedSchoolId} onValueChange={setSelectedSchoolId}>
                  <SelectTrigger className="w-64 h-14 bg-slate-50 border-slate-100 text-slate-900 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 shadow-sm">
                    <Building2 className="h-4 w-4 mr-2 opacity-50" />
                    <SelectValue placeholder="Todas as Unidades" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-none shadow-2xl p-1">
                    <SelectItem value="all" className="font-black text-[10px] uppercase text-slate-400">Visão Global</SelectItem>
                    {schools?.map((s) => (
                      <SelectItem key={s.id} value={s.id} className="font-black text-[10px] uppercase py-3">{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <GammaAIButton 
                prompt="Gere um relatório executivo de compliance de infraestrutura escolar e validade de alvarás do Corpo de Bombeiros, destacando pontos de risco."
                buttonText="Insights de Engenharia"
                variant="outline"
                className="h-14 bg-white border-slate-200 text-slate-600 hover:bg-slate-50 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 shadow-sm"
              />
              <Button 
                onClick={() => setCheckDialogOpen(true)} 
                disabled={isSecretaria && (selectedSchoolId === "all" || !selectedSchoolId)}
                className="h-14 px-8 bg-primary hover:bg-primary/90 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg gap-2"
              >
                <Plus className="h-4 w-4" /> Nova Vistoria
              </Button>
           </div>

           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* KPIs Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
           <Card className="border-none bg-emerald-50 shadow-sm relative overflow-hidden group">
              <CardHeader className="pb-2">
                 <CardDescription className="text-emerald-600 font-black text-[9px] uppercase tracking-widest flex items-center gap-2">
                    <ShieldAlert className="h-3 w-3" /> Total de Auditorias
                 </CardDescription>
                 <CardTitle className="text-4xl font-black text-emerald-950 tracking-tighter">{totalChecks}</CardTitle>
              </CardHeader>
              <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500">
                 <HardHat className="h-24 w-24 text-emerald-950" />
              </div>
           </Card>
           <Card className="border-none bg-amber-50 shadow-sm relative overflow-hidden group">
              <CardHeader className="pb-2">
                 <CardDescription className="text-amber-600 font-black text-[9px] uppercase tracking-widest flex items-center gap-2">
                    <Flame className="h-3 w-3" /> AVCB Vencidos
                 </CardDescription>
                 <CardTitle className="text-4xl font-black text-amber-950 tracking-tighter">{vencidosBombeiros}</CardTitle>
              </CardHeader>
              <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500">
                 <Flame className="h-24 w-24 text-amber-950" />
              </div>
           </Card>
           <Card className="border-none bg-rose-50 shadow-sm relative overflow-hidden group">
              <CardHeader className="pb-2">
                 <CardDescription className="text-rose-600 font-black text-[9px] uppercase tracking-widest flex items-center gap-2">
                    <ShieldAlert className="h-3 w-3" /> Alertas Críticos
                 </CardDescription>
                 <CardTitle className="text-4xl font-black text-rose-950 tracking-tighter">{reprovados}</CardTitle>
              </CardHeader>
              <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500">
                 <ShieldAlert className="h-24 w-24 text-rose-950" />
              </div>
           </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Vistorias Table */}
          <Card className="border-slate-200 shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 p-8">
               <div className="flex justify-between items-center">
                  <div>
                     <CardTitle className="text-lg font-black text-slate-800 uppercase tracking-tight">Condições Locais</CardTitle>
                     <CardDescription className="text-xs font-medium text-slate-500">Histórico de integridade física predial.</CardDescription>
                  </div>
                  <Button variant="ghost" size="icon" className="text-slate-400 hover:text-indigo-600"><FileDown className="h-5 w-5" /></Button>
               </div>
            </CardHeader>
            <CardContent className="p-0">
               <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 border-none">
                        <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Escola / Data</TableHead>
                        <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Resultado</TableHead>
                        <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {vistorias?.map((vist: any) => (
                        <TableRow key={vist.id} className="group hover:bg-slate-50 transition-colors border-slate-50">
                          <TableCell className="px-8 py-6">
                             <p className="text-sm font-black text-slate-800 uppercase">{vist.schools?.name || "Unidade Escolar"}</p>
                             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{new Date(vist.data_check).toLocaleDateString()}</p>
                          </TableCell>
                          <TableCell className="px-8 py-6">
                            <Badge className={`border-none font-black uppercase text-[9px] tracking-widest ${(vist as any).resultado === "aprovado" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
                              {(vist as any).resultado?.replace("_", " ")}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-8 py-6 text-right">
                             <Button variant="ghost" size="sm" className="h-8 w-8 text-slate-300 hover:text-indigo-600"><ExternalLink className="h-4 w-4" /></Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {(!vistorias || vistorias.length === 0) && (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center py-12 text-slate-300">
                             <div className="flex flex-col items-center gap-2">
                                <Building2 className="h-8 w-8" />
                                <span className="text-[10px] font-black uppercase tracking-widest">Nenhuma vistoria registrada</span>
                             </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
               </div>
            </CardContent>
          </Card>

          {/* Bombeiros Table */}
          <Card className="border-slate-200 shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 p-8">
               <div className="flex justify-between items-center">
                  <div>
                     <CardTitle className="text-lg font-black text-slate-800 uppercase tracking-tight">Certificados (AVCB)</CardTitle>
                     <CardDescription className="text-xs font-medium text-slate-500">Monitoramento de alvarás de segurança.</CardDescription>
                  </div>
                  <Button variant="ghost" size="icon" className="text-slate-400 hover:text-red-600"><Flame className="h-5 w-5" /></Button>
               </div>
            </CardHeader>
            <CardContent className="p-0">
               <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 border-none">
                        <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Nº Certificado</TableHead>
                        <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Validade</TableHead>
                        <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {bombeiros?.map((cert: any) => (
                        <TableRow key={cert.id} className="group hover:bg-slate-50 transition-colors border-slate-50">
                          <TableCell className="px-8 py-6">
                             <p className="text-sm font-black text-slate-800">{cert.numero_certificado}</p>
                             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{cert.schools?.name}</p>
                          </TableCell>
                          <TableCell className="px-8 py-6 text-xs font-bold text-slate-600">{new Date(cert.data_validade).toLocaleDateString()}</TableCell>
                          <TableCell className="px-8 py-6">
                            <Badge className={`border-none font-black uppercase text-[9px] tracking-widest ${(cert as any).status === "valido" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
                              {(cert as any).status?.replace("_", " ")}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                      {(!bombeiros || bombeiros.length === 0) && (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center py-12 text-slate-300">
                             <div className="flex flex-col items-center gap-2">
                                <Flame className="h-8 w-8" />
                                <span className="text-[10px] font-black uppercase tracking-widest">Nenhum alvará registrado</span>
                             </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
               </div>
            </CardContent>
          </Card>
        </div>

        {/* White-First Footer Insight */}
        <div className="bg-white p-10 rounded-[3rem] border border-primary/10 flex flex-col md:flex-row items-center gap-10 shadow-premium relative overflow-hidden">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
           <div className="w-20 h-20 rounded-[2rem] bg-primary flex items-center justify-center text-white shrink-0 relative z-10 shadow-lg">
              <Database className="h-10 w-10" />
           </div>
           <div className="space-y-2 relative z-10">
              <h3 className="text-xl font-black text-slate-950 tracking-tight uppercase">Engenharia Digital & Segurança Pública</h3>
              <p className="text-sm text-slate-500 font-medium leading-relaxed italic">
                 "A gestão da infraestrutura escolar vai além da manutenção; trata-se de garantir um ambiente seguro para o desenvolvimento humano. Através do monitoramento preditivo e da gestão de compliance, mitigamos riscos e otimizamos a aplicação de recursos de zeladoria."
              </p>
           </div>
        </div>

         <FacilityCheckDialog 
           open={checkDialogOpen} 
           onOpenChange={setCheckDialogOpen} 
           schoolId={schoolId || undefined} 
         />
       </div>
     </PageTransition>
   );
 }
