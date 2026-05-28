import React, { useEffect, useState } from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle, Activity, ExternalLink, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

export const PnaePassivoMonitorWidget = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const { data: audit, error } = await supabase
          .from('malha_fina_audits')
          .select('*')
          .eq('programa', 'PNAE')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) throw error;

        if (audit) {
          setData({
            status: audit.score_conformidade >= 90 ? 'em_dia' : 'pendente',
            contasEmDia: audit.score_conformidade >= 90 ? 3 : 2,
            contasPendentes: audit.score_conformidade < 90 ? 1 : 0,
            contasEmAtraso: 0,
            proximaMalhaFina: '2026-05-15',
            riscoGlosaEstimado: Number(audit.valor_total_em_risco)
          });
        } else {
          // Fallback data if no audit run yet
          setData({
            status: 'sem_dados',
            contasEmDia: 0,
            contasPendentes: 0,
            contasEmAtraso: 0,
            proximaMalhaFina: 'Pendente',
            riscoGlosaEstimado: 0
          });
        }
      } catch (err) {
        console.error("Error fetching malha_fina_audits", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  return (
    <div className="bg-white dark:bg-[#1C1C24] rounded-2xl p-5 border border-gray-200 dark:border-white/10 shadow-sm relative overflow-hidden">
      {/* Decorative background element */}
      <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-primary/5 dark:bg-primary/10 rounded-full blur-2xl"></div>

      <div className="flex items-center justify-between mb-4 relative z-10">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-blue-50 dark:bg-blue-500/10 rounded-lg">
            <ShieldAlert className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Situação PNAE — Prestações de Contas</h3>
        </div>
        <a href="https://portaldatransparencia.gov.br/" target="_blank" rel="noreferrer" className="text-xs text-gray-500 hover:text-primary transition-colors flex items-center gap-1">
          Portal Transparência <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-8">
          <Activity className="w-8 h-8 text-primary animate-spin mb-2" />
          <p className="text-sm text-gray-500">Sincronizando com o FNDE...</p>
        </div>
      ) : data ? (
        <div className="space-y-4 relative z-10">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 bg-green-50 dark:bg-green-500/10 rounded-xl border border-green-100 dark:border-green-500/20 text-center">
              <CheckCircle className="w-5 h-5 text-green-600 mx-auto mb-1" />
              <div className="text-xl font-bold text-green-700 dark:text-green-400">{data.contasEmDia}</div>
              <div className="text-xs font-medium text-green-600/80 dark:text-green-400/80">Em dia</div>
            </div>
            <div className="p-3 bg-yellow-50 dark:bg-yellow-500/10 rounded-xl border border-yellow-100 dark:border-yellow-500/20 text-center">
              <AlertTriangle className="w-5 h-5 text-yellow-600 mx-auto mb-1" />
              <div className="text-xl font-bold text-yellow-700 dark:text-yellow-400">{data.contasPendentes}</div>
              <div className="text-xs font-medium text-yellow-600/80 dark:text-yellow-400/80">Pendentes</div>
            </div>
            <div className="p-3 bg-red-50 dark:bg-red-500/10 rounded-xl border border-red-100 dark:border-red-500/20 text-center">
              <ShieldAlert className="w-5 h-5 text-red-600 mx-auto mb-1" />
              <div className="text-xl font-bold text-red-700 dark:text-red-400">{data.contasEmAtraso}</div>
              <div className="text-xs font-medium text-red-600/80 dark:text-red-400/80">Em atraso</div>
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-white/5 rounded-xl p-4 flex justify-between items-center border border-gray-100 dark:border-white/5">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Próxima rodada Malha Fina FNDE:</p>
              <p className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                estimativa {new Date(data.proximaMalhaFina).toLocaleDateString('pt-BR')}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500 dark:text-gray-400">Risco de glosa estimado:</p>
              <p className="font-black text-red-600 dark:text-red-400">
                R$ {data.riscoGlosaEstimado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          <button 
            onClick={() => navigate('/malha-fina-preventiva')}
            className="w-full flex items-center justify-center gap-2 py-3 bg-white dark:bg-black border-2 border-primary text-primary rounded-xl font-bold hover:bg-primary hover:text-white transition-all shadow-sm"
          >
            <Play className="w-4 h-4 fill-current" />
            Simular Malha Fina Agora
          </button>
        </div>
      ) : null}
    </div>
  );
};

export default PnaePassivoMonitorWidget;
