// src/components/quip/QuipSecurityPanel.tsx
import { ShieldCheck, Activity, Globe, Database, Fingerprint } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuipNetworkStatus } from "../useQuipData";

export function QuipSecurityPanel() {
  const { data: network, isLoading } = useQuipNetworkStatus();

  if (isLoading || !network) {
    return <div className="h-48 flex items-center justify-center">Sincronizando com a Rede Quip...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-slate-900 text-white border-blue-500/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> Rede Pós-Quântica
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">100% Protegida</p>
            <p className="text-[10px] text-emerald-400 font-semibold mt-1 flex items-center gap-1">
              <Activity className="h-3 w-3" /> Todos os nós sincronizados
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 text-white border-indigo-500/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Fingerprint className="h-4 w-4 text-indigo-400" /> Interlocks (QUIP)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{network.interlocks24h.toLocaleString('pt-BR')}</p>
            <p className="text-[10px] text-slate-500 font-semibold mt-1 uppercase tracking-tighter">
              Assinaturas digitais invioláveis (24h)
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 text-white border-amber-500/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Database className="h-4 w-4 text-amber-400" /> Prova de Disponibilidade
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{network.secureNodes} Nodes</p>
            <p className="text-[10px] text-slate-500 font-semibold mt-1 uppercase tracking-tighter">
              {network.uptime} Tempo de atividade escolar
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-white border-slate-200 shadow-sm overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b py-3">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Globe className="h-4 w-4 text-primary" /> Topologia da Rede Municipal (Quip-Ready)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100">
            {network.nodes.map((node: any, i: number) => (
              <div key={i} className="px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${node.status === 'mining' ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'}`} />
                  <div>
                    <p className="text-sm font-semibold">{node.name}</p>
                    <p className="text-[10px] text-slate-500 font-medium"> Latência: {node.latency}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-[10px] items-center font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                    {node.security}
                  </span>
                  <Badge variant={node.status === 'mining' ? 'outline' : 'secondary'} className="text-[10px] uppercase font-bold">
                    {node.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-4 flex items-center gap-4">
        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
            <ShieldCheck className="h-6 w-6 text-emerald-600" />
        </div>
        <div>
          <p className="text-sm font-bold text-emerald-900 leading-tight">Auditoria Quântica Ativa</p>
          <p className="text-xs text-emerald-700">
            A integridade dos registros é protegida pela rede Quip. Cada movimentação escolar gera um intertravamento digital imutável.
          </p>
        </div>
      </div>
    </div>
  );
}
