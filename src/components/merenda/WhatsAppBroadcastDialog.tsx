import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { MessageSquare, Calendar as CalendarIcon, Send, Users, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { format, startOfWeek, endOfWeek } from "date-fns";

interface WhatsAppBroadcastDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schoolId: string | undefined;
}

export default function WhatsAppBroadcastDialog({ open, onOpenChange, schoolId }: WhatsAppBroadcastDialogProps) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<any>(null);
  const [startDate, setStartDate] = useState<string>(format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState<string>(format(endOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd"));

  const handleBroadcast = async () => {
    if (!schoolId) {
      toast.error("Unidade operacional não identificada.");
      return;
    }

    setLoading(true);
    setSuccess(null);

    try {
      const { data, error } = await supabase.functions.invoke("send-cardapio-whatsapp", {
        body: {
          school_id: schoolId,
          semana_inicio: startDate,
          semana_fim: endDate,
        },
      });

      if (error) throw error;

      setSuccess(data);
      toast.success("Broadcast enfileirado com sucesso!");
    } catch (error: any) {
      console.error("Erro no broadcast:", error);
      toast.error(error.message || "Erro ao disparar comunicações.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] border-none shadow-2xl p-0 overflow-hidden bg-white rounded-[2rem]">
        <div className="bg-gradient-to-br from-indigo-600 to-indigo-900 p-8 text-white relative">
          <div className="flex items-center justify-between mb-4 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-md">
              <MessageSquare className="h-6 w-6 text-white" />
            </div>
            <Badge className="bg-white/20 border-none text-white text-[10px] font-black uppercase tracking-[0.2em] px-3">Marketing Social</Badge>
          </div>
          <DialogTitle className="text-2xl font-black tracking-tighter uppercase relative z-10">Broadcast de Cardápio</DialogTitle>
          <DialogDescription className="text-white/60 text-xs font-medium uppercase tracking-widest mt-1 relative z-10">
            Envio automático via WhatsApp para responsáveis acadêmicos.
          </DialogDescription>
          <Send className="absolute -right-4 -bottom-4 h-32 w-32 opacity-10" />
        </div>

        <div className="p-8 space-y-8 bg-[#F8F9FE]">
          {!success ? (
            <>
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                  <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-indigo-600 shadow-sm shrink-0">
                    <CalendarIcon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block">Período de Referência</span>
                    <span className="text-sm font-bold text-indigo-900">
                      {format(new Date(startDate + "T12:00:00"), "dd/MM")} a {format(new Date(endDate + "T12:00:00"), "dd/MM")}
                    </span>
                  </div>
                </div>

                <div className="p-4 bg-white rounded-2xl border border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                     <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Base de Destinatários</span>
                     <Users className="h-4 w-4 text-slate-300" />
                  </div>
                  <div className="flex items-center gap-2">
                     <h4 className="text-2xl font-black text-slate-900 tracking-tighter">Apurando...</h4>
                     <Badge variant="outline" className="text-[9px] uppercase border-slate-200">Opt-in Ativo</Badge>
                  </div>
                  <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
                    O sistema buscará todos os responsáveis vinculados a alunos desta unidade que autorizaram o recebimento de mensagens.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex gap-4">
                <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-[10px] text-amber-700 font-bold uppercase leading-normal tracking-tight">
                  Importante: Certifique-se de que o cardápio da semana selecionada já foi aprovado pela nutricionista (RT) antes do disparo.
                </p>
              </div>

              <DialogFooter className="sm:justify-start gap-3 mt-4">
                <Button 
                  onClick={handleBroadcast} 
                  disabled={loading || !schoolId}
                  className="w-full h-16 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-widest shadow-lg transition-all gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Processando Fila...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" /> Autorizar Disparo em Massa
                    </>
                  )}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <div className="py-10 flex flex-col items-center text-center space-y-6 animate-in zoom-in duration-300">
               <div className="w-20 h-20 rounded-[2rem] bg-emerald-100 flex items-center justify-center text-emerald-600 shadow-sm border border-emerald-200">
                  <CheckCircle className="h-10 w-10" />
               </div>
               <div>
                  <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase mb-2">Protocolo de Envio Aceito</h3>
                  <p className="text-xs text-slate-500 font-medium max-w-[280px]">
                    Comunicação enfileirada com sucesso para <strong>{success.sent || 0} destinatários</strong>.
                  </p>
                  <p className="text-[9px] text-slate-400 mt-4 font-mono uppercase">TraceID: {success.traceId || 'N/A'}</p>
               </div>
               <Button variant="outline" className="h-12 px-8 rounded-xl font-black text-[10px] uppercase tracking-widest" onClick={() => onOpenChange(false)}>
                  Fechar Painel
               </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
