import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

/**
 * ProsperityDataEngine
 * Central service that synchronizes municipal data with federal APIs and reports discrepancies.
 * Designed to be used by UI components via the singleton `prosperityEngine`.
 */
export class ProsperityDataEngine {
  /** Retrieve API token stored securely in Supabase Vault */
  private async getToken(service: string): Promise<string | null> {
    const { data, error } = await (supabase as any).rpc('get_gov_api_secret', { service_name: service });
    if (error) {
      console.error(`Failed to fetch token for ${service}:`, error);
      toast.error(`Credencial do serviço ${service} não encontrada.`);
      return null;
    }
    return data?.secret ?? null;
  }

  /** Sync SICONFI – gasto em educação (MDE/FUNDEB) */
  async syncSiconfiMDE(): Promise<void> {
    const token = await this.getToken('siconfi');
    if (!token) return;
    try {
      const res = await fetch('https://api.siconfi.gov.br/v1/educacao/gastos', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const external: { municipioId: string; gastoEducacao: number } = await res.json(); // { municipioId, gastoEducacao }
      const { data: local, error } = await (supabase as any)
        .from('municipio_educacao')
        .select('municipio_id, gasto_educacao')
        .single();
      if (error) throw error;
      const localData = (local as unknown as { gasto_educacao: number });
      const diff = Math.abs(external.gastoEducacao - localData.gasto_educacao);
      if (diff > 0.01 * external.gastoEducacao) {
        await this.reportDiscrepancy('SICONFI', external, local);
      }
    } catch (e) {
      console.error('Erro ao sincronizar SICONFI:', e);
      toast.error('Falha ao sincronizar SICONFI.');
    }
  }

  /** Sync SETE – rotas de transporte rural */
  async syncSetePnate(): Promise<void> {
    const token = await this.getToken('sete');
    if (!token) return;
    try {
      const res = await fetch('https://api.sete.gov.br/v1/rotas/rurais', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const external: unknown[] = await res.json(); // array of routes
      const { data: local, error } = await (supabase as any).from('rotas_rurais').select('*');
      if (error) throw error;
      if (external.length !== local.length) {
        await this.reportDiscrepancy('SETE', external, local);
      }
    } catch (e) {
      console.error('Erro ao sincronizar SETE:', e);
      toast.error('Falha ao sincronizar SETE.');
    }
  }

  /** Sync CAF – fornecedores de merenda (30% agricultura familiar) */
  async syncCafMda(): Promise<void> {
    const token = await this.getToken('caf');
    if (!token) return;
    try {
      const res = await fetch('https://api.caf.gov.br/v1/fornecedores', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const external: { cnpj: string; nome: string }[] = await res.json(); // [{ cnpj, nome }]
      const { data: local, error } = await (supabase as any).from('fornecedores_merenda').select('cnpj, nome');
      if (error) throw error;
      const externalSet = new Set(external.map((f: { cnpj: string }) => f.cnpj));
      const mismatched = (local as unknown as { cnpj: string; nome: string }[]).filter((l) => !externalSet.has(l.cnpj));
      if (mismatched.length > 0) {
        await this.reportDiscrepancy('CAF', external, local);
      }
    } catch (e) {
      console.error('Erro ao sincronizar CAF:', e);
      toast.error('Falha ao sincronizar CAF.');
    }
  }

  /** Sync PNCP – busca de editais similares para referência de preço */
  async syncPncpBid(): Promise<void> {
    const token = await this.getToken('pncp');
    if (!token) return;
    try {
      const res = await fetch('https://api.pncp.gov.br/v1/edital/similares', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const external = await res.json();
      await (supabase as any).from('pncp_reference').upsert(external as unknown as Record<string, unknown>[]);
    } catch (e) {
      console.error('Erro ao sincronizar PNCP:', e);
      toast.error('Falha ao sincronizar PNCP.');
    }
  }

  /** Generic discrepancy logger */
  private async reportDiscrepancy(source: string, external: unknown, local: unknown): Promise<void> {
    const { error } = await (supabase as any).from('compliance_discrepancies').insert({
      source,
      external_data: external,
      local_data: local,
      created_at: new Date().toISOString(),
    });
    if (error) console.error('Falha ao registrar discrepância:', error);
    // Broadcast via realtime channel for UI listeners
    await supabase.channel('compliance').send({ type: 'broadcast', event: 'discrepancy', payload: { source } });
    toast.info(`Discrepância detectada em ${source}.`);
  }

  /** Run all sync modules */
  async syncAll(): Promise<void> {
    toast.loading('Iniciando varredura completa de conformidade...');
    await Promise.all([
      this.syncSiconfiMDE(),
      this.syncSetePnate(),
      this.syncCafMda(),
      this.syncPncpBid()
    ]);
    toast.success('Varredura de conformidade finalizada.');
  }
}

export const prosperityEngine = new ProsperityDataEngine();
