import React, { useState } from 'react';
import { 
  ShieldAlert, ShieldCheck, AlertTriangle, FileText, 
  Play, ChevronRight, Activity
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { generateComplianceReport } from '@/utils/gov/complianceReport';
import { toast } from 'sonner';
import { BbGestaoAgilExportButton } from '@/components/gov/BbGestaoAgilExportButton';

export const MalhaFinaPreventivaPage = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleSimulate = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('simulate-malha-fina', {
        body: {
          municipio_id: 'default-id',
          programa: 'PNAE',
          periodo: { inicio: '2026-01-01', fim: '2026-04-30' }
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

  const renderGauge = (score: number) => {
    let color = 'text-red-500';
    if (score >= 90) color = 'text-green-500';
    else if (score >= 70) color = 'text-yellow-500';
    
    return (
      <div className="flex flex-col items-center justify-center p-6 bg-white dark:bg-[#1C1C24] rounded-2xl border border-gray-200 dark:border-white/10 shadow-sm">
        <div className="text-sm text-gray-500 dark:text-gray-400 mb-2 font-medium">Score de Conformidade</div>
        <div className={`text-6xl font-black ${color}`}>{score.toFixed(1)}</div>
        <div className="mt-4 text-center">
          {score >= 90 ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400 text-sm font-medium">
              <ShieldCheck className="w-4 h-4" /> Pronto para submissão
            </span>
          ) : score >= 70 ? (
             <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-50 dark:bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 text-sm font-medium">
              <AlertTriangle className="w-4 h-4" /> Pendências menores — resolver em até 15 dias
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-sm font-medium">
              <ShieldAlert className="w-4 h-4" /> Irregularidades críticas — NÃO submeter agora
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <ShieldAlert className="w-8 h-8 text-primary" />
            Blindagem Malha Fina — Município
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2 text-lg">
            Baseado na Portaria FNDE 1.146/2024 — mesmas regras do FNDE
          </p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleSimulate}
            disabled={loading}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white font-medium rounded-xl hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? <Activity className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5 fill-current" />}
            {loading ? 'Simulando...' : 'Rodar Simulação Preventiva'}
          </button>
        </div>
      </div>

      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in zoom-in duration-500">
          <div className="lg:col-span-1">
            {renderGauge(result.score_conformidade)}
            
            <div className="mt-6 p-6 bg-white dark:bg-[#1C1C24] rounded-2xl border border-gray-200 dark:border-white/10 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Ações Prioritárias</h3>
              <div className="space-y-4">
                {result.acoes_prioritarias.map((acao: any, i: number) => (
                  <div key={i} className="flex gap-3 p-3 bg-red-50 dark:bg-red-500/10 rounded-xl">
                    <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-red-900 dark:text-red-200">{acao.acao}</p>
                      <p className="text-xs text-red-700 dark:text-red-400 mt-1 font-bold">Prazo: {acao.prazo_recomendado}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="mt-6 flex flex-col gap-3">
              <button 
                onClick={() => {
                  generateComplianceReport(result);
                  toast.success("Relatório gerado com sucesso!");
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white dark:bg-[#1C1C24] text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-white/10 rounded-xl hover:bg-gray-50 dark:hover:bg-white/5 transition-colors font-medium shadow-sm"
              >
                <FileText className="w-5 h-5" />
                Gerar relatório de conformidade
              </button>
              
              <BbGestaoAgilExportButton 
                programa="PNAE" 
                malhaFinaScore={result.score_conformidade} 
              />
            </div>
          </div>
          
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Cruzamentos Realizados</h3>
            <div className="space-y-3">
              {result.cruzamentos.map((cruzamento: any, i: number) => (
                <div key={i} className="p-5 bg-white dark:bg-[#1C1C24] rounded-2xl border border-gray-200 dark:border-white/10 shadow-sm flex items-center justify-between group cursor-pointer hover:border-primary/30 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                      cruzamento.status === 'conforme' 
                        ? 'bg-green-100 dark:bg-green-500/20 text-green-600 dark:text-green-400' 
                        : 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400'
                    }`}>
                      {cruzamento.status === 'conforme' ? <ShieldCheck className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 dark:text-white text-lg">{cruzamento.numero}. {cruzamento.nome}</h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{cruzamento.instrucao}</p>
                      {cruzamento.irregularidades > 0 && (
                        <div className="mt-2 flex items-center gap-3 text-sm">
                          <span className="font-bold text-red-600 dark:text-red-400 px-2 py-0.5 bg-red-50 dark:bg-red-500/10 rounded">
                            {cruzamento.irregularidades} irregularidade(s)
                          </span>
                          <span className="font-medium text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-white/10 px-2 py-0.5 rounded">
                            R$ {cruzamento.valor_em_risco.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} em risco
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-300 dark:text-gray-600 group-hover:text-primary transition-colors" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      
      {!result && !loading && (
        <div className="flex flex-col items-center justify-center py-24 text-center border-2 border-dashed border-gray-200 dark:border-white/10 rounded-3xl bg-gray-50/50 dark:bg-white/[0.02]">
          <div className="w-20 h-20 bg-gray-100 dark:bg-white/5 rounded-full flex items-center justify-center mb-6">
            <ShieldAlert className="w-10 h-10 text-gray-400 dark:text-gray-500" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">Nenhuma simulação rodada</h3>
          <p className="text-gray-500 dark:text-gray-400 mt-2 max-w-md">
            Execute a simulação da Malha Fina Preventiva para identificar riscos de glosa antes da prestação de contas.
          </p>
          <button 
            onClick={handleSimulate}
            className="mt-6 px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition-colors flex items-center gap-2 shadow-sm"
          >
            <Play className="w-5 h-5 fill-current" />
            Iniciar Simulação
          </button>
        </div>
      )}
    </div>
  );
};

export default MalhaFinaPreventivaPage;
