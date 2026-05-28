import React, { useState } from 'react';
import { Download, AlertTriangle, CheckCircle, FileSpreadsheet, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface BbGestaoAgilExportButtonProps {
  programa: 'PNAE' | 'PDDE' | 'PNATE';
  malhaFinaScore?: number;
}

export const BbGestaoAgilExportButton: React.FC<BbGestaoAgilExportButtonProps> = ({ 
  programa, 
  malhaFinaScore = 100 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [competencia, setCompetencia] = useState('');
  const [result, setResult] = useState<any>(null);

  const handleExport = async () => {
    if (!competencia) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('export-bb-gestao-agil', {
        body: {
          municipio_id: 'default-id',
          programa,
          competencia
        }
      });
      if (error) throw error;
      setResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadXlsx = () => {
    if (!result?.arquivo_xlsx_base64) return;
    // Mock download for the base64
    const link = document.createElement('a');
    link.href = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${result.arquivo_xlsx_base64}`;
    link.download = `BB_Gestao_Agil_${programa}_${competencia}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const hasPendencies = malhaFinaScore < 70;

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-3 px-6 py-3.5 bg-[#005CA9] text-white rounded-2xl hover:bg-[#004B8A] transition-all font-black text-[10px] uppercase tracking-widest shadow-xl shadow-blue-500/20 active:scale-95"
      >
        <Download className="w-4 h-4" />
        BB Gestão Ágil
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-2xl rounded-[3rem] shadow-premium overflow-hidden border border-primary/5 animate-in zoom-in-95 duration-500 relative">
            
            <div className="flex items-center justify-between p-10 border-b border-primary/5 bg-[#005CA9] relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
              <div className="relative z-10 flex items-center gap-5">
                 <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-white backdrop-blur-md">
                    <FileSpreadsheet className="w-6 h-6" />
                 </div>
                 <div>
                    <h2 className="text-xl font-black text-white uppercase tracking-tighter">
                      Exportador BB Gestão Ágil
                    </h2>
                    <p className="text-[10px] font-black text-white/60 uppercase tracking-widest mt-1">Programa {programa} — Ciclo {new Date().getFullYear()}</p>
                 </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="relative z-10 text-white/80 hover:text-white p-2 rounded-xl hover:bg-white/10 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-10 space-y-8">
              {hasPendencies && (
                <div className="flex gap-5 p-8 bg-rose-50 rounded-[2rem] border border-rose-100 shadow-sm animate-in slide-in-from-top-4 duration-500">
                  <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-rose-600 shadow-sm shrink-0">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-black text-rose-900 text-sm uppercase tracking-tight">Irregularidades na Malha Fina</h4>
                    <p className="text-xs text-rose-700/70 mt-1 leading-relaxed italic font-medium">
                      Seu score na Malha Fina Preventiva está baixo ({malhaFinaScore}). 
                      Recomendamos resolver as pendências antes de exportar os dados para prestação de contas oficial.
                    </p>
                  </div>
                </div>
              )}

              {!result ? (
                <div className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                      Competência de Prestação (Mês/Ano)
                    </label>
                    <input 
                      type="month" 
                      value={competencia}
                      onChange={(e) => setCompetencia(e.target.value)}
                      className="w-full h-14 px-6 rounded-2xl border border-slate-100 bg-slate-50 text-slate-900 font-bold focus:ring-2 focus:ring-[#005CA9]/20 focus:bg-white outline-none transition-all shadow-sm"
                    />
                  </div>
                  
                  <button
                    onClick={handleExport}
                    disabled={!competencia || loading}
                    className="w-full h-16 flex items-center justify-center gap-3 bg-[#005CA9] text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-[#004B8A] transition-all shadow-xl shadow-blue-500/20 disabled:opacity-40 disabled:cursor-not-allowed group active:scale-[0.98]"
                  >
                    {loading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Gerando Ativos...
                      </div>
                    ) : (
                      <>
                        <Download className="w-4 h-4 transition-transform group-hover:translate-y-0.5" />
                        Gerar Arquivo de Homologação
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-8 animate-in fade-in duration-700">
                  <div className="flex items-center gap-5 p-8 bg-emerald-50 text-emerald-900 rounded-[2rem] border border-emerald-100 shadow-sm">
                    <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-emerald-600 shadow-sm shrink-0">
                      <CheckCircle className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-black uppercase tracking-tight text-sm">Dados Processados com Sucesso!</p>
                      <p className="text-xs mt-1 text-emerald-700/70 font-medium italic">Nenhum erro de validação encontrado pelo motor SigEscolar.</p>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-[2rem] p-8 border border-slate-100 text-[10px] font-bold text-slate-600 shadow-inner overflow-hidden">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
                       <CheckCircle className="h-3 w-3" /> Resumo do Arquivo Gerado
                    </p>
                    <pre className="overflow-x-auto font-mono scrollbar-hide opacity-80 italic">
                      {JSON.stringify(result.json_bb_gestao_agil.resumo, null, 2)}
                    </pre>
                  </div>

                  <div className="flex gap-4">
                    <button 
                      onClick={handleDownloadXlsx}
                      className="flex-1 h-14 flex items-center justify-center gap-3 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-500/20 active:scale-95"
                    >
                      <Download className="w-4 h-4" />
                      Baixar XLSX
                    </button>
                    <button 
                      onClick={() => setResult(null)}
                      className="flex-1 h-14 flex items-center justify-center bg-white border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-500 hover:bg-slate-50 transition-all active:scale-95 shadow-sm"
                    >
                      Nova Exportação
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
    
  );
};

export default BbGestaoAgilExportButton;
