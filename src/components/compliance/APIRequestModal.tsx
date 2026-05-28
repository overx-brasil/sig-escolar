import { useState, useEffect } from "react";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, 
  DialogDescription, DialogFooter 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Copy, Check, Mail, Globe, 
  FileText, Shield, ExternalLink 
} from "lucide-react";
import { API_REQUEST_TEMPLATES, APIRequestTemplate } from "@/services/gov/RequestTemplates";
import { credentialMonitor } from "@/services/gov/CredentialMonitor";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";

interface APIRequestModalProps {
  id: string;
  onClose: () => void;
}

export const APIRequestModal = ({ id, onClose }: APIRequestModalProps) => {
  const [template, setTemplate] = useState<APIRequestTemplate | null>(null);
  const [filledBody, setFilledBody] = useState("");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const t = API_REQUEST_TEMPLATES[id];
    if (t) {
      setTemplate(t);
      fillVariables(t.body);
    }
  }, [id]);

  const fillVariables = async (text: string) => {
    const data = await credentialMonitor.getMunicipalData();
    let filled = text;
    Object.entries(data).forEach(([key, value]: [string, any]) => {
      filled = filled.replace(new RegExp(`\\[${key}\\]`, "g"), value);
    });
    setFilledBody(filled);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(filledBody);
    setCopied(true);
    toast({
      title: "Modelo Copiado!",
      description: "Cole no e-mail ou ofício oficial da prefeitura.",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  if (!template) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 backdrop-blur-sm p-4 animate-in fade-in duration-300">
      <div className="w-full max-w-2xl bg-white rounded-[3rem] border border-primary/10 shadow-premium overflow-hidden animate-in zoom-in duration-300">
         
         <div className="bg-slate-950 text-white p-8 space-y-4">
            <div className="flex items-center justify-between">
               <Badge className="bg-emerald-500/20 text-emerald-400 border-none rounded-full px-4 text-[9px] font-black uppercase tracking-widest">Guia de Ativação Tática</Badge>
               <Button onClick={onClose} variant="ghost" className="text-white/40 hover:text-white h-8 w-8 p-0 rounded-full">×</Button>
            </div>
            <h2 className="text-2xl font-black tracking-tight uppercase italic">{template.service}</h2>
            <p className="text-xs text-white/40 font-medium italic">{template.instructions}</p>
         </div>

         <div className="p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2">
                     <Globe className="h-3 w-3" /> Canal de Solicitação
                  </p>
                  <p className="text-xs font-black text-slate-900">{template.channel}</p>
               </div>
               <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2">
                     <Mail className="h-3 w-3" /> Destinatário Sugerido
                  </p>
                  <p className="text-xs font-black text-slate-900">{template.contact}</p>
               </div>
            </div>

            <div className="space-y-4">
               <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-900 flex items-center gap-2">
                     <FileText className="h-4 w-4 text-indigo-600" /> Modelo de Solicitação Válida
                  </h3>
                  <Button 
                    onClick={copyToClipboard}
                    className="h-8 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[9px] uppercase tracking-widest shadow-sm gap-2 active:scale-95 transition-all"
                  >
                     {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                     {copied ? "Copiado!" : "Copiar Modelo"}
                  </Button>
               </div>

               <div className="p-6 rounded-[2rem] bg-slate-950/5 border border-slate-950/5 relative group">
                  <div className="absolute top-4 right-4 animate-pulse">
                     <Shield className="h-4 w-4 text-indigo-400/20" />
                  </div>
                  <ScrollArea className="h-48">
                     <pre className="text-[11px] font-medium text-slate-600 leading-relaxed whitespace-pre-wrap font-mono italic">
                        {filledBody}
                     </pre>
                  </ScrollArea>
               </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 flex items-start gap-4">
               <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-white shrink-0 mt-0.5">
                  <ExternalLink className="h-4 w-4" />
               </div>
               <p className="text-[10px] text-amber-800 font-bold leading-tight italic">
                  Atenção: Este documento deve ser impresso em papel timbrado da Prefeitura ou enviado via e-mail corporativo da Secretaria de Educação para ter validade oficial perante o órgão federal.
               </p>
            </div>
         </div>

         <div className="p-8 bg-slate-50 flex justify-end">
            <Button onClick={onClose} variant="ghost" className="rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-400">
               Fechar Guia
            </Button>
         </div>

      </div>
    </div>
  );
};
