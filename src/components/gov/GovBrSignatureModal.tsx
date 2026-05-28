import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, ShieldCheck, FileKey, ExternalLink } from "lucide-react";
import { govbrSignatureService } from "@/services/gov/govbrSignatureService";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

interface GovBrSignatureModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentId: string;
  documentTitle: string;
  onSuccess?: () => void;
}

export function GovBrSignatureModal({ open, onOpenChange, documentId, documentTitle, onSuccess }: GovBrSignatureModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null);

  const handleSign = async () => {
    try {
      setIsLoading(true);
      // Mock File creation representing the PDF
      const mockPdfBlob = new Blob(["conteudo do pdf simulado"], { type: "application/pdf" });
      
      const fileHash = await govbrSignatureService.generateFileHash(mockPdfBlob);
      const result = await govbrSignatureService.initiateSignature("mock-token", fileHash);
      
      setSignatureUrl(result.signatureUrl);
      toast.success("Ambiente do assinador Gov.br gerado com sucesso!");
    } catch (error: any) {
      toast.error(`Falha ao preparar assinatura: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleComplete = () => {
    toast.success("Documento averbado no portal com assinatura avançada!");
    if (onSuccess) onSuccess();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md border-primary/20 bg-white/95 backdrop-blur-xl shadow-2xl rounded-3xl overflow-hidden">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-4">
             <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary border border-primary/20">
                <ShieldCheck className="h-6 w-6" />
             </div>
             <div>
               <DialogTitle className="text-xl font-black text-slate-900 tracking-tight">Assinatura Gov.br</DialogTitle>
               <DialogDescription className="text-xs font-semibold text-primary/70 uppercase tracking-widest mt-0.5">
                 Nível Prata ou Ouro Obrigatório
               </DialogDescription>
             </div>
          </div>
        </DialogHeader>

        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 my-2 space-y-3">
           <div className="flex justify-between items-start">
             <div>
               <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Documento Alvo</p>
               <p className="font-semibold text-sm text-slate-900">{documentTitle}</p>
             </div>
             <Badge className="bg-emerald-500/10 text-emerald-700 border-none font-black text-[9px] px-2 py-0.5 rounded-full uppercase tracking-widest">
               PKCS#7
             </Badge>
           </div>
           
           <div className="text-xs text-slate-500 flex gap-2">
             <FileKey className="w-4 h-4 text-slate-400 shrink-0" />
             <p className="leading-tight">Ao prosseguir, você será redirecionado ao portal do Governo Federal para consentir com o Hash SHA-256 do arquivo.</p>
           </div>
        </div>

        {signatureUrl && (
           <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex flex-col items-center text-center gap-2 mb-2 animate-in fade-in duration-300">
             <p className="text-xs font-semibold text-amber-800">
                O token de assinatura foi gerado para transmissão.
             </p>
             <a href={signatureUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:text-primary-dark text-xs font-bold transition-all">
               Acessar Portal do Assinador Gov.br <ExternalLink className="w-3 h-3" />
             </a>
           </div>
        )}

        <DialogFooter className="flex-col sm:flex-row gap-2 mt-4 sm:space-x-0">
          <Button variant="ghost" className="flex-1 rounded-xl text-xs font-bold" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          {!signatureUrl ? (
            <Button 
              className="flex-1 rounded-xl bg-primary hover:bg-primary-dark shadow-md text-xs font-bold transition-all active:scale-95" 
              onClick={handleSign}
              disabled={isLoading}
            >
              {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
              Gerar Token ICP-Brasil
            </Button>
          ) : (
            <Button 
              className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 shadow-md text-white text-xs font-bold transition-all active:scale-95" 
              onClick={handleComplete}
            >
              Concluir Averbação
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
