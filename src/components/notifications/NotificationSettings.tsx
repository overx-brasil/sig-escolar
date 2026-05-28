import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bell, MessageSquare, ShieldAlert, TrendingUp, Search, CheckCircle2, Zap, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/**
 * Módulo de Configuração de Alertas Push/WhatsApp (Gap #11)
 * White-First Premium Design
 */

export function NotificationSettings() {
  const [phone, setPhone] = useState("(88) 99999-9999");
  const [loading, setLoading] = useState(false);

  const [settings, setSettings] = useState({
    esg_deviation: true,
    financial_limit: true,
    busca_ativa_critical: true,
    weekly_report: false,
    audit_trail_update: true
  });

  const handleToggle = (key: keyof typeof settings) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    setLoading(true);
    // Simulação de persistência
    await new Promise(r => setTimeout(r, 1000));
    setLoading(false);
    toast.success("Configurações de alerta salvas com sucesso!");
    toast.info("Você receberá uma mensagem de confirmação no WhatsApp.");
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <Card className="border-none bg-white rounded-[3rem] shadow-premium overflow-hidden border border-primary/5">
        <CardHeader className="p-10 pb-6 border-b border-primary/5 bg-gradient-to-br from-indigo-500/5 to-transparent">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <CardTitle className="text-2xl font-black tracking-tighter text-slate-950 uppercase">Central de Notificações</CardTitle>
              <CardDescription className="text-xs font-bold text-indigo-600/60 uppercase tracking-widest italic">Alertas em Tempo Real via WhatsApp & Push</CardDescription>
            </div>
            <div className="w-16 h-16 rounded-[1.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-xl shadow-indigo-200">
              <Bell className="h-8 w-8 animate-bounce" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-10 space-y-10">
          {/* Phone Config */}
          <div className="bg-slate-50 p-8 rounded-[2.5rem] flex flex-col md:flex-row items-center gap-8 border border-primary/5">
             <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-indigo-600 shadow-sm shrink-0">
                <Smartphone className="h-6 w-6" />
             </div>
             <div className="flex-1 space-y-2 text-center md:text-left">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Telefone para Alertas</p>
                <Input 
                  value={phone} 
                  onChange={e => setPhone(e.target.value)}
                  className="bg-transparent border-none text-xl font-black text-slate-950 p-0 h-auto focus-visible:ring-0"
                />
             </div>
             <Badge className="bg-emerald-100 text-emerald-600 border-none rounded-full px-4 py-1 text-[8px] font-black uppercase tracking-widest">
                Verificado Gov.br
             </Badge>
          </div>

          {/* Toggle Switches */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <AlertToggle 
              icon={Zap} 
              title="Desvios ESG (MRV)" 
              description="Notificar se o consumo de energia ou combustível fugir do benchmark ANEEL/ANP."
              checked={settings.esg_deviation}
              onToggle={() => handleToggle("esg_deviation")}
              color="text-amber-500"
              bgColor="bg-amber-50"
            />
            <AlertToggle 
              icon={TrendingUp} 
              title="Limites Financeiros" 
              description="Alerta quando um programa atingir 90% da execução orçamentária."
              checked={settings.financial_limit}
              onToggle={() => handleToggle("financial_limit")}
              color="text-rose-500"
              bgColor="bg-rose-50"
            />
            <AlertToggle 
              icon={ShieldAlert} 
              title="Busca Ativa Crítica" 
              description="Avisar imediatamente sobre casos de infrequência com risco de abandono escolar."
              checked={settings.busca_ativa_critical}
              onToggle={() => handleToggle("busca_ativa_critical")}
              color="text-rose-600"
              bgColor="bg-rose-100"
            />
            <AlertToggle 
              icon={CheckCircle2} 
              title="Relatório Semanal" 
              description="Resumo executivo de performance enviado toda segunda-feira às 08:00."
              checked={settings.weekly_report}
              onToggle={() => handleToggle("weekly_report")}
              color="text-emerald-500"
              bgColor="bg-emerald-50"
            />
          </div>

          <div className="pt-6">
            <Button 
              onClick={handleSave} 
              disabled={loading}
              className="w-full h-16 rounded-[1.5rem] bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-[0.3em] shadow-xl shadow-indigo-100 transition-all active:scale-95"
            >
              {loading ? "Salvando Protocolos..." : "Salvar Configurações de Alerta"}
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Simulation Banner */}
      <div className="p-8 rounded-[2.5rem] bg-slate-950 text-white flex flex-col md:flex-row items-center gap-8 relative overflow-hidden group">
         <div className="w-16 h-16 rounded-2xl bg-indigo-500 flex items-center justify-center relative z-10 shrink-0">
            <MessageSquare className="h-8 w-8" />
         </div>
         <div className="space-y-1 relative z-10 text-center md:text-left flex-1">
            <h4 className="text-lg font-black uppercase tracking-tighter">Integração WhatsApp API</h4>
            <p className="text-xs text-slate-400 font-medium italic">Utilizamos templates oficiais da Meta (WABA) para garantir a entrega e conformidade com a LGPD.</p>
         </div>
         <Button variant="outline" className="bg-white/10 border-white/10 text-white hover:bg-white/20 rounded-xl text-[10px] font-black uppercase tracking-widest relative z-10">
            Testar Conexão
         </Button>
         <Zap className="absolute -right-8 -bottom-8 h-48 w-48 text-white/[0.03] group-hover:rotate-12 transition-transform duration-1000" />
      </div>
    </div>
  );
}

function AlertToggle({ icon: Icon, title, description, checked, onToggle, color, bgColor }: any) {
  return (
    <div className="p-6 rounded-[2rem] bg-white border border-primary/5 shadow-sm flex items-start gap-5 hover:border-primary/20 transition-all group">
      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110", bgColor, color)}>
        <Icon className="h-6 w-6" />
      </div>
      <div className="flex-1 space-y-1">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-black text-slate-950 uppercase tracking-tight">{title}</Label>
          <Switch checked={checked} onCheckedChange={onToggle} className="data-[state=checked]:bg-indigo-600" />
        </div>
        <p className="text-[10px] text-slate-500 font-medium leading-relaxed italic">{description}</p>
      </div>
    </div>
  );
}

function Badge({ children, className }: any) {
  return (
    <span className={cn("inline-flex items-center justify-center", className)}>
      {children}
    </span>
  );
}
