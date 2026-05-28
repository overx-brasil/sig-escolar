import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Megaphone, FileSignature, CheckCircle2, QrCode } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export default function LiveHearingPanel({
  open,
  onOpenChange,
  hearing,
  onSuccess
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  hearing: any;
  onSuccess: () => void;
}) {
  const [ataText, setAtaText] = useState("");
  const [isFinishing, setIsFinishing] = useState(false);
  const [showQR, setShowQR] = useState(false);

  const handleFinish = async () => {
    try {
      setIsFinishing(true);
      if (!ataText.trim()) throw new Error("A ata deve ter algum conteúdo para ser homologada.");
      
      const { error } = await supabase.from("public_hearings").update({
        status: "realizada",
        ata_texto: ataText,
        ata_aprovada: true
      }).eq("id", hearing?.id);

      if (error) throw error;
      
      toast.success("Audiência homologada e ATA assinada com sucesso!");
      setShowQR(true); // Exibe o QR mockado conforme selecionado
      onSuccess();
    } catch (e: any) {
      toast.error(e.message || "Erro ao homologar ata");
    } finally {
      setIsFinishing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl bg-[#F8F9FE]">
        <DialogHeader>
          <div className="flex items-center gap-3">
             <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600 animate-pulse">
                <Megaphone className="h-6 w-6" />
             </div>
             <div>
                <DialogTitle className="text-2xl font-black uppercase text-rose-600">Transmissão em Andamento</DialogTitle>
                <DialogDescription className="font-bold text-muted-foreground uppercase text-xs tracking-widest">{hearing?.titulo}</DialogDescription>
             </div>
          </div>
        </DialogHeader>

        {!showQR ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
             <div className="space-y-4">
                <h3 className="font-black text-sm uppercase tracking-widest text-slate-800">Checklist da Pauta</h3>
                <div className="space-y-2 bg-white p-4 rounded-2xl shadow-sm border border-primary/5">
                   <div className="flex items-center gap-3 bg-primary/5 p-3 rounded-xl">
                      <Checkbox id="p1" defaultChecked />
                      <label htmlFor="p1" className="text-sm font-bold opacity-70 line-through">Abertura e Leitura de Pauta</label>
                   </div>
                   <div className="flex items-center gap-3 bg-primary/5 p-3 rounded-xl">
                      <Checkbox id="p2" />
                      <label htmlFor="p2" className="text-sm font-bold">Apresentação dos Dados (Metas PNE/PME)</label>
                   </div>
                   <div className="flex items-center gap-3 bg-primary/5 p-3 rounded-xl">
                      <Checkbox id="p3" />
                      <label htmlFor="p3" className="text-sm font-bold">Resolução e Escuta Ativa da Comunidade</label>
                   </div>
                   <div className="flex items-center gap-3 bg-primary/5 p-3 rounded-xl">
                      <Checkbox id="p4" />
                      <label htmlFor="p4" className="text-sm font-bold">Deliberações Finais</label>
                   </div>
                </div>
             </div>

             <div className="space-y-4">
                <h3 className="font-black text-sm uppercase tracking-widest text-slate-800 flex justify-between items-center">
                   Ata da Reunião
                   <Badge className="bg-emerald-500 hover:bg-emerald-600 text-[9px]">Ao vivo</Badge>
                </h3>
                <Textarea 
                   value={ataText} 
                   onChange={e => setAtaText(e.target.value)} 
                   placeholder="Redija a ata da assembleia aqui..."
                   className="h-[250px] resize-none bg-white font-medium text-sm p-4 rounded-2xl shadow-inner border border-primary/10"
                />

                <Button 
                   onClick={handleFinish} 
                   disabled={isFinishing || !ataText.trim()} 
                   className="w-full h-14 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black uppercase tracking-widest gap-2 shadow-premium"
                >
                   <FileSignature className="h-5 w-5" />
                   {isFinishing ? "Processando..." : "Encerrar Sessão e Gerar Ata"}
                </Button>
             </div>
          </div>
        ) : (
          <div className="py-12 flex flex-col items-center justify-center space-y-6 text-center animate-in fade-in zoom-in duration-500">
             <div className="w-24 h-24 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center">
               <CheckCircle2 className="h-12 w-12" />
             </div>
             <div>
                <h3 className="text-2xl font-black uppercase text-indigo-950">Ata Homologada</h3>
                <p className="text-muted-foreground mt-2 font-medium">A audiência "{hearing?.titulo}" foi registrada no diário oficial do município de Brumado.</p>
             </div>
             
             <div className="bg-white p-6 rounded-[2rem] shadow-premium border border-primary/10 flex flex-col items-center">
                <QrCode className="h-48 w-48 text-indigo-950 opacity-90" />
                <p className="text-[10px] font-black uppercase tracking-[0.2em] mt-4 text-slate-400">Escaneie para validar autenticidade</p>
                <div className="mt-2 text-xs font-mono text-slate-500 bg-slate-100 px-4 py-1 rounded-full">HASH: 8f92bd3a0c...</div>
             </div>

             <Button variant="outline" className="h-12 px-8 rounded-xl font-black uppercase tracking-widest" onClick={() => onOpenChange(false)}>
                Fechar Modal
             </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
