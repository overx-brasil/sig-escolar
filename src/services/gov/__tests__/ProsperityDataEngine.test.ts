import { describe, it, expect, vi, beforeEach } from 'vitest';
import { prosperityEngine } from '../ProsperityDataEngine';
import { supabase } from '@/integrations/supabase/client';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      upsert: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
    })),
    rpc: vi.fn(),
    channel: vi.fn(() => ({
      send: vi.fn().mockResolvedValue({}),
    })),
  },
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    loading: vi.fn(),
  },
}));

describe('ProsperityDataEngine', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should sync SICONFI and report discrepancy if diff is large', async () => {
    const mockSiconfi = { municipioId: '123', gastoEducacao: 2000 };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockSiconfi),
    });

    // Mock RPC for token
    (supabase.rpc as any).mockResolvedValue({ data: { secret: 'mock-token' }, error: null });

    // Mock supabase select for local data
    (supabase.from as any).mockReturnValue({
      select: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: { gasto_educacao: 1000 }, error: null }),
      insert: vi.fn().mockResolvedValue({ error: null }),
    });

    await prosperityEngine.syncSiconfiMDE();
    
    // Should check for discrepancy in 'compliance_discrepancies'
    expect(supabase.from).toHaveBeenCalledWith('compliance_discrepancies');
  });

  it('should not report discrepancy if diff is small', async () => {
    const mockSiconfi = { municipioId: '123', gastoEducacao: 1005 };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockSiconfi),
    });

    // Mock RPC for token
    (supabase.rpc as any).mockResolvedValue({ data: { secret: 'mock-token' }, error: null });

    (supabase.from as any).mockReturnValue({
      select: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: { gasto_educacao: 1000 }, error: null }),
      insert: vi.fn().mockResolvedValue({ error: null }),
    });

    await prosperityEngine.syncSiconfiMDE();
    
    // Discrepancy threshold is 1% (0.01 * 1005 = 10.05). Diff is 5, so no discrepancy.
    // So 'compliance_discrepancies' should NOT be called for insertion.
    const calls = (supabase.from as any).mock.calls.filter((call: any) => call[0] === 'compliance_discrepancies');
    expect(calls.length).toBe(0);
  });
});
