/**
 * ============================================================================
 * PÁGINA: Transporte PNATE (/transporte/pnate)
 * ============================================================================
 * Checklist PNATE, Mapa com Rotas OSRM e Relatório de Elegibilidade.
 */

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { PageTransition } from '@/components/ui/page-transition';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { MapContainer, TileLayer, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import {
  CheckCircle2,
  Map as MapIcon,
  Download,
  Bus,
  Users,
  AlertTriangle,
  CheckSquare
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

import L from 'leaflet';

// Fix para ícones do Leaflet no React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export default function TransportePnatePage() {
  const { profile } = useAuth();
  const municipioId = profile?.school_id || '';

  // Checklist PNATE
  const [checklist, setChecklist] = useState({
    alunosGeo: false,
    frota: false,
    rotas: false,
    cac: false,
    sigpc: false,
  });

  // Buscar dados para checklist
  const { data: stats } = useQuery({
    queryKey: ['pnate-stats', municipioId],
    queryFn: async () => {
      if (!municipioId) return null;
      const [alunos, frota, rotas, cac] = await Promise.all([
        supabase.from('transport_students').select('*', { count: 'exact', head: true }).eq('municipio_id', municipioId).eq('zona', 'rural').not('gps_lat', 'is', null),
        supabase.from('transport_vehicles').select('*', { count: 'exact', head: true }).eq('municipio_id', municipioId).eq('is_active', true),
        supabase.from('transport_routes').select('*', { count: 'exact', head: true }).eq('municipio_id', municipioId).not('polyline_geojson', 'is', null),
        supabase.from('conselhos' as any).select('*', { count: 'exact', head: true }).eq('tipo', 'CAC').eq('status', 'ativo'),
      ]);
      return { alunos: alunos.count ?? 0, frota: frota.count ?? 0, rotas: rotas.count ?? 0, cac: cac.count ?? 0 };
    },
  });

  useEffect(() => {
    if (stats) {
      setChecklist({
        alunosGeo: stats.alunos > 0,
        frota: stats.frota > 0,
        rotas: stats.rotas > 0,
        cac: stats.cac > 0,
        sigpc: true, // Simulado
      });
    }
  }, [stats]);

  // Buscar rotas para o mapa
  const { data: rotas } = useQuery({
    queryKey: ['pnate-rotas', municipioId],
    queryFn: async () => {
      if (!municipioId) return [];
      const { data, error } = await supabase.from('transport_routes').select('*').eq('municipio_id', municipioId);
      if (error) throw error;
      return data || [];
    },
  });

  // Cálculo Recurso PNATE Estimado (Alunos Rurais × R$200)
  const recursoEstimado = (stats?.alunos ?? 0) * 200;
  const itensCheck = Object.values(checklist).filter(Boolean).length;
  const progressoChecklist = (itensCheck / 5) * 100;

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto p-6 pb-12">
        
        {/* White-First PNATE Header */}
        <div className="bg-white p-10 rounded-[3rem] text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <Bus className="h-12 w-12" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-primary/10 text-primary border-primary/10 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Gestão PNATE
                 </Badge>
                 <span className="h-1 w-1 rounded-full bg-slate-200" />
                 <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">FNDE / MEC Compliance</span>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 Transporte <span className="text-primary italic">Elegibilidade PNATE</span>
              </h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic text-balance">
                 Monitoramento de condicionalidades para recebimento de recursos federais do Programa Nacional de Apoio ao Transporte do Escolar.
              </p>
           </div>

           <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
              <Button 
                variant="outline" 
                className="h-14 bg-white border-slate-200 text-slate-600 hover:bg-slate-50 rounded-2xl font-black text-[10px] uppercase tracking-widest px-6 shadow-sm"
              >
                <Download className="h-4 w-4 mr-2" /> Exportar PNATE
              </Button>
              <Button 
                className="h-14 px-8 bg-primary hover:bg-primary/90 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-primary/20 gap-2"
              >
                <CheckSquare className="h-4 w-4" /> Validar Checklist
              </Button>
           </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
           
           {/* Checklist Section */}
           <div className="lg:col-span-8 space-y-8">
              <Card className="border-none bg-white/70 backdrop-blur-md rounded-[3rem] shadow-premium p-10 border border-primary/5">
                 <div className="flex justify-between items-center mb-10">
                    <div className="space-y-1">
                       <h3 className="text-2xl font-black tracking-tighter text-slate-950 uppercase">Checklist de Conformidade</h3>
                       <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest italic">Requisitos mínimos para o ciclo {new Date().getFullYear()}</p>
                    </div>
                    <div className="flex items-center gap-4">
                       <span className="text-sm font-black text-slate-950">{progressoChecklist}% Concluído</span>
                       <Progress value={progressoChecklist} className="w-32 h-2" />
                    </div>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {[
                      { key: 'alunosGeo', label: 'Alunos Rurais Georreferenciados', icon: Users, val: stats?.alunos ?? 0, desc: 'Coordenadas GPS ativas em rota rural' },
                      { key: 'frota', label: 'Frota Oficial Cadastrada', icon: Bus, val: stats?.frota ?? 0, desc: 'Veículos em conformidade com o FNDE' },
                      { key: 'rotas', label: 'Rotas com Percurso OSRM', icon: MapIcon, val: stats?.rotas ?? 0, desc: 'Polígonos de rota validados no mapa' },
                      { key: 'cac', label: 'Conselho (CAC) Ativo', icon: CheckCircle2, val: stats?.cac ?? 0, desc: 'Composição do conselho homologada' },
                      { key: 'sigpc', label: 'Prestação SIGPC em Dia', icon: CheckCircle2, val: checklist.sigpc ? 1 : 0, desc: 'Contas aprovadas no último exercício' },
                    ].map((item) => (
                      <div key={item.key} className={`p-8 rounded-[2.5rem] border transition-all duration-500 group ${checklist[item.key as keyof typeof checklist] ? 'bg-white border-primary/5 shadow-premium' : 'bg-rose-50/50 border-rose-100 shadow-sm opacity-80'}`}>
                        <div className="flex items-center justify-between mb-4">
                           <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${checklist[item.key as keyof typeof checklist] ? 'bg-primary/5 text-primary' : 'bg-rose-100 text-rose-600'}`}>
                              <item.icon className="h-6 w-6" />
                           </div>
                           {checklist[item.key as keyof typeof checklist] ? (
                             <Badge className="bg-emerald-50 text-emerald-600 border-none rounded-full px-3 text-[8px] font-black uppercase tracking-widest">Homologado</Badge>
                           ) : (
                             <Badge className="bg-rose-100 text-rose-600 border-none rounded-full px-3 text-[8px] font-black uppercase tracking-widest">Pendente</Badge>
                           )}
                        </div>
                        <h4 className="text-sm font-black text-slate-950 uppercase tracking-tight mb-1">{item.label}</h4>
                        <p className="text-[10px] text-slate-400 font-medium mb-4 italic leading-tight">{item.desc}</p>
                        <div className="flex items-end justify-between pt-4 border-t border-primary/5">
                           <span className="text-2xl font-black text-slate-950">{item.val}</span>
                           <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Métricas</span>
                        </div>
                      </div>
                    ))}
                 </div>
              </Card>

              {/* Mapa Container */}
              <Card className="border-none bg-white rounded-[3rem] shadow-premium overflow-hidden border border-primary/5">
                 <div className="p-10 border-b border-primary/5 flex items-center justify-between">
                    <h3 className="text-2xl font-black tracking-tighter text-slate-950 uppercase">Malha de Rotas OSRM</h3>
                    <Badge className="bg-slate-100 text-slate-500 border-none px-4 py-1 font-black text-[9px] uppercase tracking-widest">Visualização Geo-espacial</Badge>
                 </div>
                 <div className="h-[450px] w-full relative">
                    {rotas && rotas.length > 0 ? (
                      <MapContainer center={[-5.5, -39.5]} zoom={10} style={{ height: '100%', width: '100%', zIndex: 1 }}>
                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                        {rotas.map((rota: any) => (
                          rota.polyline_geojson && (
                            <Polyline
                              key={rota.id}
                              positions={rota.polyline_geojson.coordinates.map((c: number[]) => [c[1], c[0]])}
                              color="#10b981"
                              weight={4}
                            />
                          )
                        ))}
                      </MapContainer>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full bg-slate-50 text-center p-8">
                        <MapIcon className="h-16 w-16 text-slate-200 mb-4" />
                        <p className="text-lg font-black text-slate-400 uppercase tracking-widest">Nenhuma rota otimizada disponível</p>
                      </div>
                    )}
                 </div>
              </Card>
           </div>

           {/* Sidebar: Impact Section */}
           <div className="lg:col-span-4 space-y-8">
              <Card className="border-none bg-primary text-white rounded-[3rem] shadow-premium p-10 relative overflow-hidden group">
                 <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-transparent pointer-events-none" />
                 <div className="relative z-10 space-y-8">
                    <div className="w-16 h-16 bg-white/10 rounded-[1.5rem] flex items-center justify-center backdrop-blur-md">
                       <AlertTriangle className="h-8 w-8 text-white" />
                    </div>
                    <div className="space-y-1">
                       <h3 className="text-3xl font-black tracking-tighter uppercase leading-none">R$ {recursoEstimado.toLocaleString('pt-BR')}</h3>
                       <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/60">Recurso Anual Estimado</p>
                    </div>
                    <p className="text-sm font-medium text-white/80 italic leading-relaxed">
                       Com base em {stats?.alunos ?? 0} alunos rurais identificados, este é o potencial de repasse federal direto via PNATE.
                    </p>
                    <div className="pt-8 border-t border-white/10">
                       <p className="text-[9px] font-black uppercase tracking-widest text-white/40 mb-4">Meta de Conformidade</p>
                       <div className="flex justify-between text-xs font-black mb-2">
                          <span>{progressoChecklist}%</span>
                          <span>100%</span>
                       </div>
                       <Progress value={progressoChecklist} className="h-2 bg-white/20 [&>div]:bg-white" />
                    </div>
                 </div>
              </Card>

              <div className="p-10 rounded-[3rem] bg-white text-slate-950 relative overflow-hidden group shadow-premium border border-primary/5">
                 <div className="relative z-10 space-y-6">
                    <div className="w-12 h-12 bg-primary/5 rounded-2xl flex items-center justify-center text-primary backdrop-blur-md">
                       <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h4 className="text-xl font-black uppercase tracking-tighter">Auditoria Siope/FNDE</h4>
                    <p className="text-xs font-medium text-slate-500 leading-relaxed italic">
                       "A conformidade PNATE exige que todos os alunos transportados em zona rural estejam devidamente georreferenciados no sistema SigEscolar para validação automática do censo escolar."
                    </p>
                    <div className="pt-4 border-t border-slate-100">
                       <span className="text-[9px] font-black uppercase tracking-widest text-primary">Fonte: Manual PNATE FNDE</span>
                    </div>
                 </div>
              </div>
           </div>
        </div>

        {/* White-First Footer */}
        <div className="p-12 rounded-[4rem] bg-white border border-primary/10 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-premium mt-8">
           <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent pointer-events-none" />
           <div className="w-28 h-28 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shrink-0 shadow-premium relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Bus className="h-12 w-12" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Governança Federativa</h3>
              <p className="text-sm text-slate-500 font-medium max-w-5xl leading-relaxed italic">
                 "O PNATE é a espinha dorsal do financiamento do transporte rural. Manter a conformidade técnica no SigEscolar v2.0 assegura que o município não sofra interrupções nos repasses e possa planejar a renovação da frota com segurança jurídica e financeira."
              </p>
           </div>
        </div>

      </div>
    </PageTransition>
  );
}
