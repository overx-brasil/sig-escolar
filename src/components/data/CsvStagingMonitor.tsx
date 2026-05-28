import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { UploadCloud, FileDown, CheckCircle2, AlertTriangle, Network, Wand2 } from "lucide-react";
import { toast } from "sonner";

export default function CsvStagingMonitor({
  open,
  onOpenChange,
  expectedColumns,
  tableName
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  expectedColumns: string[];
  tableName: string;
}) {
  const [step, setStep] = useState<"upload" | "staging">("upload");
  const [dragActive, setDragActive] = useState(false);
  const [data, setData] = useState<any[]>([]);

  // Simulation of Papaparse / File Reader & Zod Match
  const simulateParse = () => {
    // Generate a mock De/Para result
    const mockedStaging = [
       { id: "row1", col1: "EMEF Central", col2: "Rural", isValid: true },
       { id: "row2", col1: "Colegio Estadual", col2: "62%", isValid: false, error: "Tipagem Incorreta (Devia ser String 'Rural/Urbano')" },
       { id: "row3", col1: "Creche Pinguim", col2: "Urbano", isValid: true }
    ];
    setData(mockedStaging);
    setStep("staging");
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    simulateParse(); // In a real scenario we'd read e.dataTransfer.files[0]
  };

  const handleDownloadTemplate = () => {
     // Trigger template CSV download
     toast.success(`Template Oficial ${tableName}.csv gerado com as colunas corretas.`);
  };

  const startSync = () => {
     const hasErrors = data.some(d => !d.isValid);
     if (hasErrors) {
        toast.error("Lei 01: O Zod bloqueou a carga. Você deve corrigir as linhas vermelhas antes de enviar ao Banco.");
        return;
     }

     toast.success("Sincronização iniciada! Dados perfeitamente mapeados injetados na Nuvem.");
     setTimeout(() => onOpenChange(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl bg-white shadow-premium border-primary/5">
        <DialogHeader>
          <div className="flex items-center gap-3">
             <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                <Network className="h-6 w-6" />
             </div>
             <div>
                <DialogTitle className="text-2xl font-black uppercase text-indigo-950">Monitor De-Para (Staging)</DialogTitle>
                <DialogDescription className="font-bold text-muted-foreground uppercase text-[10px] tracking-widest mt-1">Sincronização Fria de Dados Estruturais &mdash; {tableName}</DialogDescription>
             </div>
          </div>
        </DialogHeader>

        {step === "upload" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
             {/* CSV BOX */}
             <div className="bg-slate-50 border border-slate-100 rounded-3xl p-6 flex flex-col justify-between">
                <div>
                   <h3 className="font-black text-sm uppercase tracking-widest text-slate-800">Carga Oficial (Planilha)</h3>
                   <p className="text-xs text-slate-500 font-medium mt-1 mb-4">Utilize esta rota para o Onboarding massivo da prefeitura.</p>
                   
                   <div 
                     onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
                     onClick={simulateParse}
                     className={`w-full h-40 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-colors ${dragActive ? 'border-emerald-500 bg-emerald-50' : 'border-indigo-200 bg-white hover:border-indigo-400 hover:bg-indigo-50/50'}`}
                   >
                      <UploadCloud className={`h-10 w-10 mb-2 ${dragActive ? 'text-emerald-500' : 'text-indigo-300'}`} />
                      <span className="text-sm font-bold text-slate-600">Arraste o arquivo CSV aqui</span>
                   </div>
                </div>
                <Button variant="outline" onClick={handleDownloadTemplate} className="w-full mt-4 h-12 rounded-xl font-black text-xs tracking-widest uppercase gap-2 border-slate-200 hover:bg-slate-100 text-slate-600">
                   <FileDown className="h-4 w-4" /> Baixar Template Limpo
                </Button>
             </div>

             {/* MAGIC PASTE BOX */}
             <div className="bg-gradient-to-br from-indigo-900 to-indigo-950 rounded-3xl p-6 shadow-xl flex flex-col justify-between relative overflow-hidden">
                <div className="absolute -right-4 -bottom-4 bg-indigo-500/20 blur-2xl w-32 h-32 rounded-full"></div>
                <div className="relative z-10">
                   <h3 className="font-black text-sm uppercase tracking-widest text-white flex items-center gap-2"><Wand2 className="h-4 w-4 text-emerald-400"/> Magic Paste (Draft IA)</h3>
                   <p className="text-xs text-indigo-200/80 font-medium mt-1 mb-4">Cole texto cru de e-mails ou zap. Nossa LLM organizará o CAOS num json tabular antes de enviar ao Monitor Staging.</p>
                   
                   <Textarea 
                      placeholder="Ex: A escola Central tem Zona Rural, já o colégio estadual tem 62%..."
                      className="h-40 bg-indigo-950/50 border-indigo-500/30 text-indigo-100 placeholder:text-indigo-400/50 rounded-2xl resize-none font-mono text-xs"
                   />
                </div>
                <Button onClick={simulateParse} className="w-full mt-4 h-12 bg-indigo-500 hover:bg-indigo-400 text-white shadow-lg shadow-indigo-900/50 rounded-xl font-black text-xs tracking-widest uppercase gap-2 relative z-10">
                   Converter Text &rarr; JSON
                </Button>
             </div>
          </div>
        ) : (
          <div className="space-y-6 mt-4 animate-in fade-in zoom-in duration-300">
             <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-4 items-start">
                <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                   <h4 className="text-sm font-black text-amber-900 uppercase">Validação Energy-Based Zod (Lei 01)</h4>
                   <p className="text-xs font-medium text-amber-800/80 mt-1">Detectamos desvios no padrão da carga de dados. Não encostaremos no Supabase (Low Energy) até que os conflitos visuais abaixo sejam perfeitamente resolvidos.</p>
                </div>
             </div>

             <div className="border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
                <Table>
                   <TableHeader className="bg-slate-50">
                      <TableRow>
                         <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 w-16 text-center">Status</TableHead>
                         <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500">Unidade Escolar</TableHead>
                         <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500">Perfil Zoneamento</TableHead>
                         <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500">Log da Engine</TableHead>
                      </TableRow>
                   </TableHeader>
                   <TableBody>
                      {data.map((row) => (
                         <TableRow key={row.id} className={!row.isValid ? "bg-rose-50/50" : ""}>
                            <TableCell className="text-center">
                               {row.isValid 
                                  ? <CheckCircle2 className="h-4 w-4 mx-auto text-emerald-500" /> 
                                  : <AlertTriangle className="h-4 w-4 mx-auto text-rose-500 animate-pulse" />
                               }
                            </TableCell>
                            <TableCell className="font-bold text-slate-700 text-sm">{row.col1}</TableCell>
                            <TableCell>
                               {!row.isValid ? (
                                  <input 
                                     type="text" 
                                     defaultValue={row.col2} 
                                     className="border border-rose-300 bg-white rounded flex h-8 px-2 text-sm w-full outline-none focus:ring-2 focus:ring-rose-500" 
                                     onChange={() => {
                                        // Upon fixing, we simulate switching to green
                                        const newData = data.map(d => d.id === row.id ? {...d, isValid: true, error: null} : d);
                                        setData(newData);
                                     }}
                                  />
                               ) : (
                                  <span className="text-slate-600 text-sm font-medium">{row.col2}</span>
                               )}
                            </TableCell>
                            <TableCell>
                               {!row.isValid 
                                 ? <span className="text-xs font-bold text-rose-600 bg-rose-100 px-2 py-1 rounded">{row.error}</span>
                                 : <span className="text-xs font-bold text-emerald-600">Validado (Hash Ok)</span>
                               }
                            </TableCell>
                         </TableRow>
                      ))}
                   </TableBody>
                </Table>
             </div>
          </div>
        )}

        {step === "staging" && (
           <DialogFooter className="bg-slate-50 -mx-6 -mb-6 mt-2 p-6 border-t border-slate-100 flex justify-between items-center">
              <Button variant="ghost" onClick={() => setStep("upload")} className="font-bold text-slate-500 hover:text-slate-800">
                 &larr; Voltar
              </Button>
              <Button 
                onClick={startSync} 
                variant={data.some(d => !d.isValid) ? "outline" : "default"}
                className={`h-12 px-8 rounded-xl font-black text-xs tracking-widest uppercase shadow-premium ${data.some(d => !d.isValid) ? 'border-rose-200 text-rose-500 hover:bg-rose-50' : 'bg-indigo-600 hover:bg-indigo-700 text-white'}`}
              >
                 {data.some(d => !d.isValid) ? "Corrija os erros primeiro" : "Sincronizar Oficialmente"}
              </Button>
           </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
