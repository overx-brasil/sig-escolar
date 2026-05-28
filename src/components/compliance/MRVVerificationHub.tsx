import { mrvService } from "@/services/compliance/MRVService";
import { sbceService } from "@/services/compliance/SBCEService";
import { sbceGateway } from "@/services/gov/SBCEGateway";
import { toast } from "sonner";

export function MRVVerificationHub() {
  const [isValidating, setIsValidating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [results, setResults] = useState<any[]>([]);

  const runGlobalValidation = async () => {
    setIsValidating(true);
    try {
      const mockRecords = ["rec_01", "rec_02", "rec_03"]; 
      const validationResults = [];

      for (const id of mockRecords) {
        const res = await mrvService.orchestrateValidation(id).catch(e => ({ 
          source: "ERROR", message: e.message, status: "FAILED" 
        }));
        validationResults.push(res);
      }

      setResults(validationResults);
      toast.success("Validação cruzada federativa concluída com sucesso.");
    } catch (error) {
      toast.error("Erro ao processar validação cruzada.");
    } finally {
      setIsValidating(false);
    }
  };

  const exportSBCE = async () => {
    setIsExporting(true);
    try {
      await sbceService.exportFile("school_test_id", 2026);
      toast.success("Relatório SBCE (Lei 15.042/2024) gerado e assinado com PQC.");
    } catch (error: any) {
      toast.error(error.message || "Erro ao exportar relatório SBCE.");
    } finally {
      setIsExporting(false);
    }
  };

  const transmitToSBCE = async () => {
    setIsSubmitting(true);
    try {
      const payload = await sbceService.generateSBCEPayload("school_test_id", 2026);
      const result = await sbceGateway.submitReport(payload);
      toast.success(`Protocolo SBCE Gerado: ${result.protocol}`);
    } catch (error: any) {
      toast.error(error.message || "Erro na transmissão para o SBCE.");
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <Card className="border-none shadow-premium rounded-[2.5rem] bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/50 p-8">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Badge variant="outline" className="text-[10px] font-black uppercase tracking-widest border-indigo-200 text-indigo-600">
                Fase 2: Credibilidade Científica
              </Badge>
              <CardTitle className="text-2xl font-black tracking-tighter uppercase">Hub de Validação Cruzada</CardTitle>
              <CardDescription className="text-slate-500 font-medium italic">
                Verificação automática contra bases da ANEEL, ANP e IBGE para conformidade ISO 14064.
              </CardDescription>
            </div>
              <Button 
                variant="outline"
                onClick={exportSBCE}
                disabled={isExporting}
                className="rounded-2xl border-indigo-200 text-indigo-600 font-black px-6 h-12 hover:bg-indigo-50"
              >
                {isExporting ? <RefreshCcw className="h-4 w-4 animate-spin mr-2" /> : <Download className="h-4 w-4 mr-2" />}
                Baixar JSON
              </Button>
              <Button 
                onClick={transmitToSBCE}
                disabled={isSubmitting}
                className="rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black px-6 h-12 shadow-lg"
              >
                {isSubmitting ? <RefreshCcw className="h-4 w-4 animate-spin mr-2" /> : <Globe className="h-4 w-4 mr-2" />}
                Transmitir SBCE
              </Button>
              <Button 
                onClick={runGlobalValidation} 
                disabled={isValidating}
                className="rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black px-8 h-12 shadow-lg shadow-indigo-200"
              >
                {isValidating ? <RefreshCcw className="h-4 w-4 animate-spin mr-2" /> : <Globe className="h-4 w-4 mr-2" />}
                Sincronizar Bases
              </Button>
          </div>
        </CardHeader>
        
        <CardContent className="p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <ValidationSourceCard 
              name="ANEEL" 
              description="Consumo de Energia Elétrica"
              status={results.find(r => r.source === "ANEEL")?.status || "PENDING"}
            />
            <ValidationSourceCard 
              name="ANP" 
              description="Volume de Combustíveis"
              status={results.find(r => r.source === "ANP")?.status || "PENDING"}
            />
            <ValidationSourceCard 
              name="IBGE" 
              description="Dados Demográficos e Sociais"
              status={results.find(r => r.source === "IBGE")?.status || "PENDING"}
            />
          </div>

          <div className="bg-slate-50/50 rounded-[2rem] p-8 border border-slate-100">
            <h4 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-6 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" /> Fichas Técnicas ECM v2.1 (Scientific Transparency)
            </h4>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { id: "F1", name: "Diesel Frota", source: "MCTI/GHG Protocol" },
                { id: "F2", name: "GLP Cozinha", source: "IPCC AR6" },
                { id: "F5", name: "Energia Elétrica", source: "ANEEL/SIN" },
                { id: "F10", name: "Resíduos Sólidos", source: "SNIS/ABLP" }
              ].map(f => (
                <div key={f.id} className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm hover:border-indigo-200 transition-all cursor-help">
                  <span className="text-[10px] font-black text-indigo-600">[{f.id}]</span>
                  <p className="text-xs font-black text-slate-800">{f.name}</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-tighter mt-1">Fonte: {f.source}</p>
                </div>
              ))}
            </div>
          </div>

          {results.length > 0 && (
            <div className="mt-10 space-y-4">
              <h4 className="text-sm font-black uppercase tracking-widest text-slate-400">Logs de Transmissão Recentes</h4>
              <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
                {results.map((res, i) => (
                  <div key={i} className="flex items-center justify-between py-3 border-b border-slate-200 last:border-0">
                    <div className="flex items-center gap-3">
                      {res.status === "VALIDATED" ? (
                        <ShieldCheck className="h-5 w-5 text-emerald-500" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-amber-500" />
                      )}
                      <span className="text-xs font-bold text-slate-700">[{res.source}] {res.message}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">{res.refCode}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ValidationSourceCard({ name, description, status }: { name: string, description: string, status: string }) {
  const isOk = status === "VALIDATED";
  const isPending = status === "PENDING";

  return (
    <div className={`p-6 rounded-[2rem] border-2 transition-all ${
      isOk ? "border-emerald-100 bg-emerald-50/30" : 
      isPending ? "border-slate-100 bg-slate-50/30" : 
      "border-amber-100 bg-amber-50/30"
    }`}>
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${isOk ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"}`}>
          <Database className="h-5 w-5" />
        </div>
        <Badge className={isOk ? "bg-emerald-500" : isPending ? "bg-slate-400" : "bg-amber-500"}>
          {status}
        </Badge>
      </div>
      <h5 className="font-black text-slate-900">{name}</h5>
      <p className="text-xs text-slate-500 font-medium">{description}</p>
    </div>
  );
}
