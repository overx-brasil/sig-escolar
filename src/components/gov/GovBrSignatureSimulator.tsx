import React, { useState } from 'react';
import { 
  ShieldCheck, Shield, Lock, Fingerprint, 
  CheckCircle2, FileText, 
  ExternalLink, Landmark, Zap
} from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const GovBrSignatureSimulator = ({ reportName = "Relatório de Gestão Consolidado" }: { reportName?: string }) => {
  const [isSigning, setIsSigning] = useState(false);
  const [isSigned, setIsSigned] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleStartSignature = () => {
    setIsSigning(true);
    setProgress(0);
    
    // SimulateGov.br loading
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            setIsSigning(false);
            setIsSigned(true);
            toast.success("Documento Assinado com Sucesso!", {
              description: "Assinatura Qualificada Gov.br integrada ao PDF.",
            });
          }, 500);
          return 100;
        }
        return prev + 10;
      });
    }, 300);
  };

  return (
    <div className="space-y-4">
      <div className={cn(
        "p-6 rounded-[2rem] border transition-all duration-500 flex items-center justify-between gap-6",
        isSigned ? "bg-emerald-500/5 border-emerald-500/20" : "bg-white border-primary/5 shadow-soft"
      )}>
        <div className="flex items-center gap-4">
          <div className={cn(
            "w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition-transform",
            isSigned ? "bg-emerald-500 text-white rotate-6" : "bg-primary text-white"
          )}>
            {isSigned ? <CheckCircle2 className="h-6 w-6" /> : <FileText className="h-6 w-6" />}
          </div>
          <div>
             <h4 className="text-xs font-black text-slate-950 uppercase tracking-tighter">{reportName}</h4>
             <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mt-0.5">
                {isSigned ? "Integridade Garantida por ICP-Brasil" : "Aguardando Assinatura do Gestor"}
             </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isSigned ? (
            <Badge className="bg-emerald-500/10 text-emerald-600 border-none px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center gap-2">
               <ShieldCheck className="h-3 w-3" /> Assinado
            </Badge>
          ) : (
            <Button 
              onClick={handleStartSignature}
              className="h-10 px-6 bg-slate-950 hover:bg-slate-800 text-white rounded-xl font-black text-[9px] uppercase tracking-widest gap-2 shadow-xl transition-all active:scale-95"
            >
              <Fingerprint className="h-4 w-4" /> Assinar Gov.br
            </Button>
          )}
        </div>
      </div>

      <Dialog open={isSigning} onOpenChange={setIsSigning}>
        <DialogContent className="max-w-md bg-white border-none shadow-premium rounded-[2.5rem] p-10 overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-slate-100">
             <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
          
          <DialogHeader className="items-center text-center space-y-4">
             <div className="w-20 h-20 rounded-[1.5rem] bg-slate-50 flex items-center justify-center text-primary shadow-inner">
                <Landmark className="h-10 w-10 animate-bounce" />
             </div>
             <div>
                <DialogTitle className="text-xl font-black tracking-tighter uppercase">Conectando ao Gov.br</DialogTitle>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mt-2">
                   Validação de Identidade Qualificada — ICP-Brasil
                </p>
             </div>
          </DialogHeader>

          <div className="space-y-6 mt-8">
             <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-[8px] font-black uppercase tracking-widest text-muted-foreground">
                   <span>Certificado Digital</span>
                   <span>Hardware Token</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-black text-slate-950">
                   <Shield className="h-4 w-4 text-emerald-500" /> Assinatura Avançada (Nível Prata/Ouro)
                </div>
             </div>

             <div className="flex flex-col items-center gap-2">
                <Progress value={progress} className="w-full h-2 rounded-full" />
                <span className="text-[9px] font-black text-primary uppercase tracking-[0.2em]">{progress < 100 ? "Autenticando..." : "Finalizando..."}</span>
             </div>

             <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-100">
                <Lock className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                <p className="text-[9px] font-medium text-amber-900/60 leading-relaxed italic">
                   Você está prestes a assinar um documento com validade jurídica plena. Esta operação é irretratável e auditada pelo sistema.
                </p>
             </div>
          </div>
          
          <Zap className="absolute -right-10 -bottom-10 h-48 w-48 text-primary/[0.03] animate-pulse" />
        </DialogContent>
      </Dialog>

      {isSigned && (
        <div className="flex items-center gap-2 px-6 animate-in slide-in-from-top-2 duration-500">
           <ExternalLink className="h-3 w-3 text-muted-foreground" />
           <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Hash de Integridade: b8e4...3f2d</span>
        </div>
      )}
    </div>
  );
};
