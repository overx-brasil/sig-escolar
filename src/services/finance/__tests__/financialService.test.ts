import { describe, test, expect, vi } from 'vitest';
import { getBudgetPrograms, getExpenses } from '@/services/finance/financialService';

vi.mock('@/integrations/supabase/client', () => {
  const mockQuery = (data: any) => {
    const builder: any = {
      select: vi.fn(() => builder),
      order: vi.fn(() => builder),
      eq: vi.fn(() => builder),
      gte: vi.fn(() => builder),
      lte: vi.fn(() => builder),
      or: vi.fn(() => builder),
      // Simulate the promise returned by supabase
      then: vi.fn((cb: any) => Promise.resolve({ data, error: null }).then(cb)),
    };
    return builder;
  };


  return {
    supabase: {
      from: vi.fn((table: string) => {
        // Simple mock that returns a builder with predetermined data based on table name
        const mockData = {
          budget_programs: [
            { id: '1', name: 'PDDE', total_budget: 1000, executed_amount: 500, academic_year: 2026 },
          ],
          expenses: [
            { id: 'e1', amount: 100, date: '2026-03-01', program_id: '1', status: 'Pendente', budget_programs: { name: 'PDDE', academic_year: 2026 } },
            { id: 'e2', amount: 200, date: '2025-01-01', program_id: '2', status: 'Pago', budget_programs: { name: 'PNAE', academic_year: 2025 } },
          ],
        };
        return mockQuery(mockData[table as keyof typeof mockData] || []);
      }),
    },
  };
});


describe('financialService', () => {
  test('getBudgetPrograms returns programs for a given year', async () => {
    const programs = await getBudgetPrograms(2026);
    expect(programs).toHaveLength(1);
    expect(programs[0].name).toBe('PDDE');
  });

  test('getExpenses returns filtered expenses with filters applied', async () => {
    const filters = { programId: '1', status: 'Pendente', startDate: '2026-01-01', endDate: '2026-12-31' };
    const expenses = await getExpenses(2026, filters);
    // Should only return the expense that matches all filters
    expect(expenses).toHaveLength(1);
    expect(expenses[0].id).toBe('e1');
  });

  test('getExpenses handles missing filters gracefully', async () => {
    const expenses = await getExpenses(2026, {});
    // Should return both expenses for 2026 (in our mock data, only e1 is 2026)
    expect(expenses).toHaveLength(1);
    expect(expenses[0].id).toBe('e1');
  });

  test('getExpenses filters correctly by status only', async () => {
    const expenses = await getExpenses(2025, { status: 'Pago' });
    // Should return e2 which is Pago and 2025
    expect(expenses).toHaveLength(1);
    expect(expenses[0].id).toBe('e2');
  });
});

