import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import FinancialPage from "@/pages/FinancialPage";

// Mock the financial service functions using Vitest's `vi`
import { vi } from "vitest";

vi.mock("@/services/finance/financialService", () => ({
  getBudgetPrograms: vi.fn(),
  getExpenses: vi.fn(),
}));

// Mock the auth hook to provide a profile with sufficient permissions using vi
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    profile: { role: "gestor" },
  }),
}));

// Import the mocked functions for easier typing
import { getBudgetPrograms, getExpenses } from "@/services/finance/financialService";

// Helper to render with React Query provider
const renderWithClient = (ui: React.ReactElement) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
};

describe("FinancialPage UI", () => {
  beforeEach(() => {
    // Reset mocks before each test
    (getBudgetPrograms as any).mockReset();
    (getExpenses as any).mockReset();
  });

  test("renders year selector and advanced filters", async () => {
    // Mock data returned by the service
    (getBudgetPrograms as jest.Mock).mockResolvedValue([
      { id: "1", name: "PDDE", total_budget: 1000, executed_amount: 400, academic_year: 2026 },
      { id: "2", name: "PNAE", total_budget: 2000, executed_amount: 1500, academic_year: 2026 },
    ]);
    (getExpenses as jest.Mock).mockResolvedValue([]);

    renderWithClient(<FinancialPage />);

    // Year selector should be present
    const yearSelect = screen.getByRole("combobox", { name: /2026/i });
    expect(yearSelect).toBeInTheDocument();

    // Wait for programs to load and appear in the Program filter select
    await waitFor(() => {
      const programSelect = screen.getByRole("combobox", { name: /programa/i });
      expect(programSelect).toBeInTheDocument();
    });

    // Open the Program filter dropdown and check options
    const programSelectTrigger = screen.getByRole("combobox", { name: /programa/i });
    programSelectTrigger.click();
    const programOption = await screen.findByText("PDDE");
    expect(programOption).toBeInTheDocument();

    // Status filter should be present
    const statusSelect = screen.getByRole("combobox", { name: /status/i });
    expect(statusSelect).toBeInTheDocument();

    // Date inputs should be present
    const startDateInput = screen.getByLabelText(/até/i).previousSibling as HTMLInputElement; // the first date input
    expect(startDateInput).toHaveAttribute("type", "date");
  });
  test("calls getExpenses on mount with default filters", async () => {
    (getBudgetPrograms as jest.Mock).mockResolvedValue([]);
    (getExpenses as jest.Mock).mockResolvedValue([]);

    renderWithClient(<FinancialPage />);

    await waitFor(() => {
      expect(getExpenses).toHaveBeenCalledWith(2026, {});
    });
  });

  test("toggle hide values button changes tooltip text", async () => {
    (getBudgetPrograms as jest.Mock).mockResolvedValue([]);
    (getExpenses as jest.Mock).mockResolvedValue([]);

    renderWithClient(<FinancialPage />);

    // Find the hide/show button (ghost variant)
    const hideButton = screen.getAllByRole("button").find(btn => btn.className.includes("bg-white"));
    expect(hideButton).toBeDefined();

    // Tooltip initially shows "Esconder Dinheiro"
    const initialTooltip = await screen.findByText(/Esconder Dinheiro/i);
    expect(initialTooltip).toBeInTheDocument();

    // Click to toggle
    hideButton && hideButton.click();

    const toggledTooltip = await screen.findByText(/Mostrar Dinheiro/i);
    expect(toggledTooltip).toBeInTheDocument();
  });

  test("updates expenses when filters change", async () => {
    (getBudgetPrograms as jest.Mock).mockResolvedValue([
      { id: "1", name: "PDDE", total_budget: 1000, executed_amount: 400, academic_year: 2026 },
    ]);
    (getExpenses as jest.Mock).mockResolvedValue([]);

    renderWithClient(<FinancialPage />);

    // Wait for initial call
    await waitFor(() => {
      expect(getExpenses).toHaveBeenCalledWith(2026, {});
    });

    // 1. Change Status Filter
    const statusSelectTrigger = screen.getByRole("combobox", { name: /status/i });
    fireEvent.click(statusSelectTrigger);
    const pagoOption = await screen.findByText("Pago");
    fireEvent.click(pagoOption);

    await waitFor(() => {
      expect(getExpenses).toHaveBeenCalledWith(2026, expect.objectContaining({ status: "Pago" }));
    });

    // 2. Change Date Filter
    const startDateInput = screen.getByLabelText("Data inicial");
    fireEvent.change(startDateInput, { target: { value: "2026-01-01" } });
    
    await waitFor(() => {
      expect(getExpenses).toHaveBeenCalledWith(2026, expect.objectContaining({ startDate: "2026-01-01" }));
    });
  });

});
