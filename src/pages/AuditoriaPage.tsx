import { ShieldCheck, FileSearch, Download, Fingerprint } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SecurityAuditWidget } from "@/components/gov/SecurityAuditWidget";

export default function AuditoriaPage() {
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 pb-12 animate-in fade-in duration-700">
      <div className="bg-white p-10 rounded-[3rem] text-slate-950 shadow-premium relative overflow-hidden group border border-primary/5">
        <div className="absolute inset-0 bg-gradient-to-br from-rose-500/5 via-indigo-500/5 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
          <div className="w-20 h-20 rounded-[1.5rem] bg-rose-600 flex items-center justify-center text-white shadow-premium group-hover:rotate-6 transition-transform">
             <Fingerprint className="h-10 w-10" />
          </div>
          <div className="flex-1 space-y-2 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
               <Badge className="bg-rose-100 text-rose-600 border border-rose-100 text-[9px] font-black uppercase tracking-widest px-4 py-1">
                 Controle Interno
               </Badge>
               <span className="h-1 w-1 rounded-full bg-slate-200" />
               <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Audit v2.0 Production</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase text-slate-950">
              Auditoria & <span className="text-rose-600 italic">Conformidade</span>
            </h1>
            <p className="text-slate-500 text-sm font-medium max-w-xl italic">
              Registros de integridade, logs de acesso estratégico e monitoramento LGPD em tempo real.
            </p>
          </div>
        </div>
      </div>

      <SecurityAuditWidget />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-emerald-100 bg-emerald-50/50">
          <CardHeader className="pb-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Registros Hoje</p>
            <CardTitle className="text-3xl font-black text-emerald-700">247</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-amber-100 bg-amber-50/50">
          <CardHeader className="pb-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-amber-600">Overrides Autorizados</p>
            <CardTitle className="text-3xl font-black text-amber-700">3</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-rose-100 bg-rose-50/50">
          <CardHeader className="pb-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-rose-600">Alertas Críticos</p>
            <CardTitle className="text-3xl font-black text-rose-700">0</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg font-black uppercase tracking-tight flex items-center gap-2">
            <FileSearch className="h-5 w-5 text-slate-600" /> Log de Auditoria
          </CardTitle>
          <Button variant="outline" size="sm" className="font-black text-xs uppercase">
            <Download className="h-3 w-3 mr-1" /> Exportar CSV
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { user: "admin@sigescolar.com", action: "LOGIN", module: "Sistema", time: "02:14:33", status: "OK" },
              { user: "consultor@redes.com.br", action: "DATA_OVERWRITE", module: "SICONFI/MDE", time: "01:58:12", status: "AUTORIZADO" },
              { user: "secretaria@municipio.gov.br", action: "DOC_GENERATED", module: "Dossiê PDDE Água", time: "01:32:07", status: "OK" },
              { user: "admin@sigescolar.com", action: "FRANCHISE_QUOTA_UPDATE", module: "SuperAdmin", time: "00:45:19", status: "OK" },
            ].map((log, i) => (
              <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 bg-slate-200 rounded-lg flex items-center justify-center">
                    <ShieldCheck className="h-4 w-4 text-slate-500" />
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-800">{log.action} — {log.module}</p>
                    <p className="text-[10px] text-slate-400 font-medium">{log.user} · {log.time}</p>
                  </div>
                </div>
                <Badge className={`text-[9px] font-black uppercase ${
                  log.status === "OK" ? "bg-emerald-100 text-emerald-700" :
                  log.status === "AUTORIZADO" ? "bg-amber-100 text-amber-700" :
                  "bg-rose-100 text-rose-700"
                }`}>
                  {log.status}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
