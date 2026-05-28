// src/components/quip/QuantumCredentialCard.tsx
import { ShieldCheck, GraduationCap, Download, Share2, ShieldQuestion } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface QuantumCredentialCardProps {
  studentName: string;
  courseName: string;
  issueDate: string;
  pqcHash: string;
  type: "Diploma" | "Certificado";
}

export function QuantumCredentialCard({ studentName, courseName, issueDate, pqcHash, type }: QuantumCredentialCardProps) {
  return (
    <Card className="relative overflow-hidden border-2 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white shadow-2xl group">
      {/* Selo Gigante de Fundo decorativo */}
      <div className="absolute -top-12 -right-12 opacity-5 scale-150 rotate-12 group-hover:rotate-45 transition-transform duration-700">
        <ShieldCheck className="h-64 w-64" />
      </div>

      <CardHeader className="relative z-10 pb-0">
        <div className="flex items-center justify-between">
          <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 font-bold uppercase text-[10px] tracking-widest">
            Quip Network PQC
          </Badge>
          <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-bold uppercase tracking-tighter">
            <ShieldCheck className="h-3 w-3" /> Verificado
          </div>
        </div>
        <div className="flex items-center gap-3 mt-4">
          <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
            <GraduationCap className="h-6 w-6 text-indigo-400" />
          </div>
          <CardTitle className="text-xl md:text-2xl font-black italic tracking-tight uppercase">
            {type} Digital
          </CardTitle>
        </div>
      </CardHeader>

      <CardContent className="relative z-10 pt-6 space-y-6">
        <div className="space-y-1">
          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Concedido a:</p>
          <p className="text-xl font-bold text-white uppercase tracking-tight">{studentName}</p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Instituição:</p>
          <p className="text-sm font-medium text-slate-200">Rede Municipal de Educação — SigEscolar v2.0</p>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <div className="space-y-1">
             <p className="text-[10px] text-slate-400 uppercase font-bold">Data Emissão:</p>
             <p className="text-xs font-mono">{issueDate}</p>
          </div>
          <div className="text-center">
            <div className="w-20 h-20 bg-white p-1 rounded-md opacity-90 mx-auto">
               <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${pqcHash}`} alt="PQC QR" className="w-full h-full" />
            </div>
            <p className="text-[8px] text-slate-500 mt-1 font-mono uppercase tracking-tighter">Post-Quantum Validation</p>
          </div>
        </div>

        <div className="bg-black/30 rounded p-2 border border-white/5 group-hover:border-indigo-500/30 transition-colors">
          <p className="text-[10px] text-slate-500 uppercase font-bold mb-1 flex items-center gap-1">
             <ShieldQuestion className="h-3 w-3" /> PQC Commitment Hash
          </p>
          <p className="text-[9px] font-mono text-slate-400 break-all leading-tight">
            {pqcHash.substring(0, 64)}...
          </p>
        </div>
      </CardContent>

      <CardFooter className="relative z-10 gap-2 border-t border-white/10 pt-4 pb-4">
        <Button variant="secondary" size="sm" className="w-full font-bold bg-white/10 text-white hover:bg-white/20 border-white/5">
          <Download className="h-3 w-3 mr-2" /> Baixar PDF
        </Button>
        <Button variant="outline" size="sm" className="w-full font-bold text-white border-white/10 hover:bg-white/10">
          <Share2 className="h-3 w-3 mr-2" /> Compartilhar
        </Button>
      </CardFooter>
    </Card>
  );
}
