import { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { faceEngine } from "@/lib/FaceEngine";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Camera, ScanFace, AlertCircle, Loader2, ShieldCheck } from "lucide-react";

interface FaceEnrollmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentId: string;
  studentName: string;
  onSuccess?: () => void;
}

export default function FaceEnrollmentDialog({ open, onOpenChange, studentId, studentName, onSuccess }: FaceEnrollmentDialogProps) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"ready" | "scanning" | "success" | "error">("ready");
  const videoRef = useRef<HTMLVideoElement>(null);

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
      setStep("scanning");
    } catch (err) {
      toast.error("Não foi possível acessar a câmera. Verifique as permissões.");
      setStep("error");
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  useEffect(() => {
    if (open && step === "ready") {
       // Preload models as soon as dialog opens
       faceEngine.loadModels().catch(console.error);
    }
    return () => stopCamera();
  }, [open]);

  const captureAndEnroll = async () => {
    if (!videoRef.current) return;
    setLoading(true);
    
    try {
      const emb = await faceEngine.generateEmbedding(videoRef.current);
      
      if (!emb) {
        toast.error("Face não detectada. Tente centralizar o rosto e garantir boa iluminação.");
        return;
      }

      setEmbedding(emb);
      
      // Save to Supabase
      const { error } = await supabase.from("student_biometrics").upsert({
        student_id: studentId,
        embedding: emb,
        metadata: { captured_at: new Date().toISOString() }
      }, { onConflict: "student_id" });

      if (error) throw error;

      setStep("success");
      toast.success(`Biometria facial de ${studentName} cadastrada!`);
      onSuccess?.();
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao salvar biometria: " + err.message);
      setStep("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) stopCamera(); onOpenChange(o); }}>
      <DialogContent className="sm:max-w-[500px] border-none shadow-2xl p-0 overflow-hidden bg-white rounded-[2.5rem]">
        <div className="bg-slate-900 p-8 text-white relative">
          <div className="flex items-center justify-between mb-4 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-md">
              <ScanFace className="h-6 w-6 text-white" />
            </div>
            <Badge className="bg-white/20 border-none text-white text-[10px] font-black uppercase tracking-[0.2em] px-3">PQC Biometrics</Badge>
          </div>
          <DialogTitle className="text-2xl font-black tracking-tighter uppercase relative z-10">Cadastro Facial</DialogTitle>
          <DialogDescription className="text-white/60 text-xs font-medium uppercase tracking-widest mt-1 relative z-10">
            Digitalizando identidade de <span className="text-white font-bold">{studentName}</span>
          </DialogDescription>
        </div>

        <div className="p-8 space-y-6 flex flex-col items-center">
           {step === "ready" && (
             <div className="py-10 text-center space-y-6">
                <div className="w-20 h-20 rounded-full bg-primary/5 mx-auto flex items-center justify-center text-primary/40">
                   <Camera className="h-10 w-10" />
                </div>
                <div className="space-y-2">
                   <p className="text-sm font-bold text-slate-800 uppercase">Prepare-se para a captura</p>
                   <p className="text-xs text-muted-foreground max-w-[300px]">Certifique-se que o aluno esteja em um local iluminado e sem acessórios que cubram o rosto.</p>
                </div>
                <Button onClick={startCamera} className="h-14 px-10 rounded-2xl bg-primary font-black uppercase text-xs tracking-widest">Iniciar Câmera</Button>
             </div>
           )}

           {step === "scanning" && (
             <div className="relative w-full aspect-square max-w-[320px] rounded-[2rem] overflow-hidden bg-slate-100 border-4 border-slate-200">
                <video 
                   ref={videoRef} 
                   autoPlay 
                   muted 
                   playsInline 
                   className="w-full h-full object-cover scale-x-[-1]"
                />
                
                {/* Visual Overlay */}
                <div className="absolute inset-0 pointer-events-none border-[30px] border-black/40 flex items-center justify-center">
                   <div className="w-full h-full border-2 border-dashed border-white/60 rounded-full opacity-50 relative">
                      <div className="absolute inset-0 animate-pulse bg-primary/5 rounded-full" />
                   </div>
                </div>

                {loading && (
                   <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white gap-3 backdrop-blur-sm">
                      <Loader2 className="h-10 w-10 animate-spin text-primary" />
                      <span className="text-[10px] font-black uppercase tracking-[0.2em]">Processando Vetores...</span>
                   </div>
                )}
             </div>
           )}

           {step === "success" && (
             <div className="py-10 text-center space-y-6 animate-in zoom-in-95 duration-500">
                <div className="w-24 h-24 rounded-full bg-emerald-50 mx-auto flex items-center justify-center text-emerald-500 shadow-inner">
                   <ShieldCheck className="h-12 w-12" />
                </div>
                <div className="space-y-1">
                   <h4 className="text-xl font-black uppercase text-slate-900 tracking-tight">Identidade Protegida</h4>
                   <p className="text-xs text-emerald-600 font-bold uppercase tracking-widest">Assinatura facial gerada e auditada</p>
                </div>
                <Button onClick={() => onOpenChange(false)} variant="outline" className="h-12 px-8 rounded-xl border-emerald-200 text-emerald-600 font-black uppercase text-xs">Concluir</Button>
             </div>
           )}

           {step === "error" && (
             <div className="py-10 text-center space-y-6">
                <div className="w-20 h-20 rounded-full bg-rose-50 mx-auto flex items-center justify-center text-rose-500">
                   <AlertCircle className="h-10 w-10" />
                </div>
                <p className="text-sm font-bold text-slate-800">Falha na Inicialização</p>
                <Button onClick={() => setStep("ready")} variant="outline" className="rounded-xl">Tentar Novamente</Button>
             </div>
           )}
        </div>

        {step === "scanning" && !loading && (
           <DialogFooter className="p-8 border-t border-slate-100 bg-slate-50">
              <Button 
                 onClick={captureAndEnroll} 
                 className="w-full h-16 bg-slate-900 hover:bg-black text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl flex items-center gap-2 group"
              >
                 <ScanFace className="h-5 w-5 group-hover:scale-110 transition-transform" />
                 Gerar Assinatura Biométrica
              </Button>
           </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
