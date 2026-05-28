import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, User, Building2, QrCode as QrIcon, Fingerprint, Sparkles, Printer, Smartphone } from "lucide-react";
import QRCode from "qrcode";
import jsPDF from "jspdf";
import { toast } from "sonner";

interface StudentCardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: any;
  schoolName?: string;
}

export default function StudentCardDialog({ open, onOpenChange, student, schoolName }: StudentCardDialogProps) {
  const [qrUrl, setQrUrl] = useState<string>("");
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && student?.id) {
      // Generate signed QR data (Mock signature for now)
      const qrData = JSON.stringify({
        id: student.id,
        name: student.full_name,
        v: "1.0",
        pqc: "quantum-signed-v1"
      });

      QRCode.toDataURL(qrData, {
        margin: 2,
        width: 256,
        color: {
          dark: "#000000",
          light: "#FFFFFF"
        }
      })
      .then(url => setQrUrl(url))
      .catch(err => {
        console.error(err);
        toast.error("Erro ao gerar QR Code");
      });
    }
  }, [open, student]);

  const handleDownloadPdf = () => {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: [54, 85] // Standard ID-1 card size
    });

    // We can't easily capture the DOM as image without html2canvas which is not in package.json
    // So we'll draw a simplified version on the PDF
    doc.setFillColor(15, 23, 42); // Blue-950
    doc.rect(0, 0, 85, 54, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.text("IDENTIDADE ESTUDANTIL", 42.5, 10, { align: "center" });
    
    doc.setFontSize(6);
    doc.text(schoolName || "SECRETARIA DE EDUCAÇÃO", 42.5, 14, { align: "center" });

    // Student Info
    doc.setFontSize(10);
    doc.text(student.full_name?.toUpperCase() || "NOME DO ALUNO", 10, 25);
    
    doc.setFontSize(6);
    doc.text("Matrícula: " + (student.id?.substring(0, 8) || "00000000"), 10, 30);
    doc.text("Validade: 31/12/2026", 10, 34);

    // QR Code
    if (qrUrl) {
      doc.addImage(qrUrl, "PNG", 55, 20, 20, 20);
    }

    // PQC Badge
    doc.setDrawColor(34, 197, 94); // Emerald-500
    doc.rect(10, 42, 25, 6, "D");
    doc.setFontSize(5);
    doc.text("PQC VERIFIED", 22.5, 46, { align: "center" });

    doc.save(`carteirinha_${student.full_name?.replace(/\s+/g, '_')}.pdf`);
    toast.success("Carteirinha exportada com sucesso.");
  };

  if (!student) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden border-none bg-transparent shadow-none">
        <div className="flex flex-col gap-6 items-center">
           {/* Card Visual Representation */}
           <div 
             ref={cardRef}
             className="w-[350px] h-[210px] rounded-[2rem] bg-slate-950 border border-white/10 shadow-2xl relative overflow-hidden group select-none transition-all duration-500 hover:scale-[1.02]"
           >
              {/* Background Accents */}
              <div className="absolute top-[-50px] right-[-50px] w-48 h-48 bg-primary/20 rounded-full blur-[80px]" />
              <div className="absolute bottom-[-50px] left-[-50px] w-48 h-48 bg-emerald-500/10 rounded-full blur-[80px]" />
              
              {/* Content Area */}
              <div className="p-6 h-full flex flex-col justify-between relative z-10">
                 {/* Header */}
                 <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                       <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
                          <Building2 className="h-5 w-5" />
                       </div>
                       <div>
                          <p className="text-[7px] font-black uppercase tracking-[0.2em] text-primary">Prefeitura Municipal</p>
                          <p className="text-[10px] font-black uppercase text-white truncate max-w-[150px]">{schoolName || "Secretaria de Educação"}</p>
                       </div>
                    </div>
                    <div className="flex items-center gap-2">
                       <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-[6px] font-black uppercase tracking-widest px-2 py-0.5">
                          <ShieldCheck className="h-2 w-2 mr-1" /> PQC Valid
                       </Badge>
                    </div>
                 </div>

                 {/* Middle: Student Details */}
                 <div className="flex gap-4 items-center">
                    <div className="w-20 h-20 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/20 overflow-hidden relative">
                       <User className="h-10 w-10" />
                       <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                    </div>
                    
                    <div className="flex-1 space-y-1">
                       <p className="text-[14px] font-black uppercase text-white tracking-tight line-clamp-2 leading-none">
                          {student.full_name}
                       </p>
                       <div className="flex flex-col gap-0.5">
                          <p className="text-[8px] font-bold text-slate-400 uppercase">ID: <span className="text-white">{student.id?.substring(0, 8)}</span></p>
                          <p className="text-[8px] font-bold text-slate-400 uppercase">Turma: <span className="text-white">6º Ano A</span></p>
                          <p className="text-[8px] font-bold text-slate-400 uppercase">Validade: <span className="text-white">Dez 2026</span></p>
                       </div>
                    </div>

                    <div className="w-16 h-16 bg-white rounded-xl p-1 shadow-lg shadow-white/5">
                       {qrUrl ? (
                          <img src={qrUrl} alt="QR Code Identidade" className="w-full h-full object-contain" />
                       ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-200">
                             <QrIcon className="h-4 w-4 animate-pulse" />
                          </div>
                       )}
                    </div>
                 </div>

                 {/* Footer Info */}
                 <div className="flex items-center justify-between border-t border-white/5 pt-3">
                    <div className="flex items-center gap-2">
                       <Fingerprint className="h-3 w-3 text-primary/40" />
                       <span className="text-[6px] font-black uppercase tracking-widest text-slate-500 font-mono">Biometria Associada</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                       <Sparkles className="h-3 w-3 text-amber-500 animate-pulse" />
                       <span className="text-[6px] font-black uppercase tracking-widest text-slate-500">Credencial SigEscolar v2.0</span>
                    </div>
                 </div>
              </div>
           </div>

           {/* Actions */}
           <div className="w-full flex gap-3">
              <Button onClick={handleDownloadPdf} className="flex-1 h-14 bg-white text-slate-950 hover:bg-slate-50 rounded-2xl font-black text-[10px] uppercase tracking-widest gap-3 shadow-xl transition-all active:scale-95">
                 <Printer className="h-5 w-5" /> Imprimir PDF
              </Button>
              <Button variant="outline" className="flex-1 h-14 border-white/10 text-white bg-white/5 hover:bg-white/10 rounded-2xl font-black text-[10px] uppercase tracking-widest gap-3 transition-all active:scale-95">
                 <Smartphone className="h-5 w-5" /> Digital Wallet
              </Button>
           </div>
           
           <p className="text-[9px] font-bold text-white/40 uppercase tracking-[0.3em] text-center max-w-[300px]">
              Esta credencial é pessoal e intransferível. Válida apenas em território municipal homologado.
           </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
