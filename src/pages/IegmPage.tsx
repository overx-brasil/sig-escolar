import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BarChart3, Map as MapIcon, Award, Download, Sparkles, Database, LayoutDashboard, Info, AlertTriangle, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import CsvStagingMonitor from "@/components/data/CsvStagingMonitor";
import AIGlobalConsultantPanel from "@/components/ai/AIGlobalConsultantPanel";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from "recharts";
import { MapContainer, TileLayer, Popup, CircleMarker } from "react-leaflet";
import { PageTransition } from "@/components/ui/page-transition";
import "leaflet/dist/leaflet.css";

// Fix leaflet icon paths
import L from 'leaflet';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: iconUrl,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

export default function IegmPage() {
  const [showStaging, setShowStaging] = useState(false);
  const [showConsultant, setShowConsultant] = useState(false);

  const { data: iegmData, isLoading } = useQuery({
    queryKey: ["iegm-data"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("iegm_data").select("*").order("ano", { ascending: false }).limit(1).maybeSingle();
      if (error && error.code !== '42P01') throw error; 
      return data;
    },
  });

  const chartData = [
    { subject: 'Educação', A: iegmData?.d_educacao || 0, fullMark: 10 },
    { subject: 'Saúde', A: iegmData?.d_saude || 0, fullMark: 10 },
    { subject: 'Plan.', A: iegmData?.d_planejamento || 0, fullMark: 10 },
    { subject: 'Gestão Fisc.', A: iegmData?.d_gestao_fiscal || 0, fullMark: 10 },
    { subject: 'Defesa C.', A: iegmData?.d_defesa_civil || 0, fullMark: 10 },
    { subject: 'Meio Amb.', A: iegmData?.d_meio_ambiente || 0, fullMark: 10 },
    { subject: 'TI', A: iegmData?.d_governanca_ti || 0, fullMark: 10 },
  ];

  return (
    <PageTransition>
      <div className="p-6 max-w-[1600px] mx-auto space-y-10 pb-12 animate-in fade-in duration-700">
        
        {/* Premium Header */}
        <div className="bg-slate-950 p-10 rounded-[3rem] text-white shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-white/10">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-primary/5 to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-[0_20px_50px_rgba(79,70,229,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <BarChart3 className="h-12 w-12" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em]">
                    Efetividade da Gestão
                 </Badge>
                 <span className="h-1 w-1 rounded-full bg-slate-700" />
                 <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">TCE Metrics (IEG-M)</span>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-white">
                 Governança <span className="text-indigo-400 italic font-medium">Territorial</span>
              </h1>
              <p className="text-sm text-slate-400 font-medium max-w-2xl leading-relaxed italic text-balance">
                 Monitoramento analítico da eficácia da gestão pública municipal baseado nos critérios do Tribunal de Contas.
              </p>
           </div>

           <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
              <Button 
                onClick={() => setShowStaging(true)} 
                variant="outline" 
                className="h-14 bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 backdrop-blur-md"
              >
                <Download className="h-4 w-4 mr-2" /> Importar Dados TCE
              </Button>
              <Button 
                onClick={() => setShowConsultant(true)} 
                className="h-14 px-8 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-500/20 gap-2"
              >
                <Sparkles className="h-4 w-4" /> Consultoria IEG-M
              </Button>
           </div>

           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-white/[0.02] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {isLoading ? (
          <div className="h-96 flex flex-col items-center justify-center gap-4 text-slate-400">
             <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
             <span className="text-[10px] font-black uppercase tracking-widest animate-pulse">Sincronizando Metadados do TCE...</span>
          </div>
        ) : (
          <div className="space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
               {/* Concept Card */}
               <Card className="bg-gradient-to-br from-indigo-600 to-indigo-900 text-white border-none shadow-2xl rounded-[2.5rem] overflow-hidden group">
                  <CardHeader className="p-8 pb-4">
                    <CardDescription className="font-black text-white/60 uppercase tracking-[0.2em] text-[10px]">Índice de Efetividade Geral</CardDescription>
                    <div className="flex items-end justify-between mt-2">
                       <CardTitle className="text-7xl font-black tracking-tighter leading-none group-hover:scale-110 transition-transform">
                         {iegmData?.conceito_geral}
                       </CardTitle>
                       <div className="text-right">
                          <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Score Auditado</p>
                          <Badge className="bg-white/20 border-none text-white text-lg font-black px-4 py-1 rounded-xl backdrop-blur-md">
                            {iegmData?.score_geral?.toFixed(2)}
                          </Badge>
                       </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-8 pt-0">
                     <div className="h-[2px] w-full bg-white/10 my-6" />
                     <div className="space-y-2">
                        <p className="text-xs font-black uppercase tracking-widest text-white/60 flex items-center gap-2">
                           <Database className="h-3 w-3" /> Ciclo de Auditoria: {iegmData?.ano}
                        </p>
                        <p className="text-xs font-black uppercase tracking-widest text-white/60 flex items-center gap-2">
                           <MapIcon className="h-3 w-3" /> Jurisdição: {iegmData?.municipio_nome}
                        </p>
                     </div>
                  </CardContent>
                  <Database className="absolute -right-8 -bottom-8 h-48 w-48 text-white/5 pointer-events-none group-hover:rotate-12 transition-transform duration-700" />
               </Card>

               {/* Dimensions Radar */}
               <Card className="lg:col-span-2 border-slate-200 shadow-xl rounded-[2.5rem] bg-white overflow-hidden flex flex-col md:flex-row">
                  <div className="flex-1 h-[350px] p-8">
                     <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}>
                           <PolarGrid stroke="#f1f5f9" />
                           <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 9, fontWeight: 900 }} />
                           <PolarRadiusAxis angle={30} domain={[0, 10]} max={10} tick={false} />
                           <Radar name="IEGM" dataKey="A" stroke="#4f46e5" strokeWidth={3} fill="#6366f1" fillOpacity={0.2} />
                           <Tooltip contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', fontSize: '10px', fontWeight: 'bold' }} />
                        </RadarChart>
                     </ResponsiveContainer>
                  </div>
                  <div className="md:w-80 bg-slate-50/50 border-l border-slate-100 p-8 flex flex-col justify-center gap-6">
                     <div className="space-y-1">
                        <h3 className="font-black text-[10px] uppercase tracking-widest text-slate-400">Dimensões Críticas</h3>
                        <p className="text-xs font-medium text-slate-500">Métricas abaixo da meta municipal (7.5).</p>
                     </div>
                     <div className="space-y-3">
                        {chartData.filter(d => d.A < 7.5).map(deficit => (
                           <div key={deficit.subject} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center group hover:border-rose-200 transition-colors">
                              <div>
                                 <span className="text-[9px] font-black text-rose-600 uppercase tracking-widest block">{deficit.subject}</span>
                                 <span className="text-xs font-black text-slate-700">{deficit.A.toFixed(1)} / 10</span>
                              </div>
                              <AlertTriangle className="h-4 w-4 text-rose-400 group-hover:scale-110 transition-transform" />
                           </div>
                        ))}
                        {chartData.filter(d => d.A < 7.5).length === 0 && (
                           <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100 text-center space-y-2">
                              <Award className="h-8 w-8 text-emerald-500 mx-auto" />
                              <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Excelência Operacional Detectada</p>
                           </div>
                        )}
                     </div>
                  </div>
               </Card>
            </div>

            {/* Map Section */}
            <Card className="border-slate-200 shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
               <CardHeader className="border-b border-slate-100 bg-slate-50/50 p-8 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                       <MapIcon className="h-5 w-5 text-indigo-600" /> Malha Geográfica de Cobertura
                    </CardTitle>
                    <CardDescription className="text-xs font-medium text-slate-500">Distribuição espacial da infraestrutura e governança.</CardDescription>
                  </div>
                  <Button variant="outline" className="h-10 rounded-xl border-slate-200 font-black text-[10px] uppercase tracking-widest">
                     <FileText className="h-4 w-4 mr-2" /> Laudo Territorial
                  </Button>
               </CardHeader>
               <div className="h-[500px] w-full z-10 relative">
                  <MapContainer center={[-14.2044, -41.6669] as any} zoom={13} style={{ height: "100%", width: "100%" }}>
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <CircleMarker center={[-14.2044, -41.6669] as any} radius={40} pathOptions={{ color: '#4f46e5', fillColor: '#6366f1', fillOpacity: 0.2 }}>
                       <Popup>
                          <div className="p-4 space-y-2 min-w-[200px]">
                             <div className="font-black text-indigo-900 uppercase tracking-tight text-sm">Sede Administrativa</div>
                             <div className="h-[1px] w-full bg-indigo-100" />
                             <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex justify-between">
                                <span>Conceito TCE</span>
                                <span className="text-indigo-600">{iegmData?.conceito_geral}</span>
                             </div>
                             <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex justify-between">
                                <span>Ano Ciclo</span>
                                <span className="text-indigo-600">{iegmData?.ano}</span>
                             </div>
                          </div>
                       </Popup>
                    </CircleMarker>
                  </MapContainer>
                  <div className="absolute top-6 left-6 z-[1000] bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-2xl max-w-xs">
                     <div className="flex items-center gap-2 mb-2">
                        <Info className="h-4 w-4 text-indigo-600" />
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-800">Insights do Território</h4>
                     </div>
                     <p className="text-[10px] font-medium text-slate-500 leading-relaxed italic">
                        "A cobertura geográfica atual está concentrada na sede. Recomendamos a expansão de polos de governança digital para as zonas periféricas."
                     </p>
                  </div>
               </div>
            </Card>

            {/* Strategic Footer */}
            <div className="bg-slate-50 p-12 rounded-[3.5rem] border border-slate-200 flex flex-col md:flex-row items-center gap-12 group transition-all duration-700 hover:bg-slate-100/80">
               <div className="w-24 h-24 rounded-[2rem] bg-slate-900 flex items-center justify-center text-white shrink-0 group-hover:rotate-6 transition-transform">
                  <LayoutDashboard className="h-10 w-10" />
               </div>
               <div className="space-y-4">
                  <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase">Inteligência de Dados no Setor Público</h3>
                  <p className="text-sm text-slate-500 font-medium leading-relaxed italic max-w-5xl">
                     "O IEG-M não é apenas um ranking, mas um mapa de voo para a eficiência. Ao cruzar dados geográficos com dimensões de gestão, permitimos que o gestor identifique pontos cegos na prestação de serviços e antecipe necessidades de auditoria do TCE."
                  </p>
               </div>
            </div>
          </div>
        )}

        <CsvStagingMonitor 
          open={showStaging} 
          onOpenChange={setShowStaging} 
          tableName="iegm_data" 
          expectedColumns={["ano", "conceito_geral", "score_geral", "d_educacao", "d_saude", "d_planejamento", "d_gestao_fiscal", "d_defesa_civil", "d_meio_ambiente", "d_governanca_ti"]} 
        />
        
        <AIGlobalConsultantPanel 
          open={showConsultant} 
          onOpenChange={setShowConsultant} 
          contextData={iegmData} 
        />
       </div>
     </PageTransition>
   );
 }
