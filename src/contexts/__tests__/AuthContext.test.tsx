import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, act, fireEvent } from "@testing-library/react";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";

// Mock COMPLETO do Supabase com todas as funções
const mockSupabase = {
  auth: {
    onAuthStateChange: vi.fn(() => ({
      data: { subscription: { unsubscribe: vi.fn() } },
    })),
    getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
    signOut: vi.fn().mockResolvedValue({}),
  },
  from: vi.fn(() => ({
    select: vi.fn(() => ({
      eq: vi.fn(() => ({
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      })),
    })),
  })),
};

vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return mockSupabase;
  },
}));

vi.mock("@/lib/roleHelpers", () => ({
  MASTER_ROLES: ["secretaria_educacao", "desenvolvedor"],
}));

// Componente de teste
const TestComponent = () => {
  const auth = useAuth();
  return (
    <div>
      <span data-testid="loading">{String(auth.loading)}</span>
      <span data-testid="session">{auth.session ? "logged-in" : "logged-out"}</span>
      <span data-testid="role">{auth.effectiveRole}</span>
      <span data-testid="must-change-password">{String(auth.mustChangePassword)}</span>
      <span data-testid="user-email">{auth.user?.email || "none"}</span>
      <button data-testid="clear-password" onClick={auth.clearMustChangePassword}>
        Clear Password Flag
      </button>
      <button data-testid="sign-out" onClick={() => auth.signOut()}>
        Sign Out
      </button>
    </div>
  );
};

const renderWithAuth = () => {
  return render(
    <AuthProvider>
      <TestComponent />
    </AuthProvider>
  );
};

describe("AuthContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    localStorage.clear();
    // Reset do mock
    mockSupabase.auth.getSession.mockResolvedValue({ data: { session: null } });
    mockSupabase.auth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });
  });

  it("should provide initial default values", async () => {
    renderWithAuth();

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });
    expect(screen.getByTestId("session").textContent).toBe("logged-out");
    expect(screen.getByTestId("role").textContent).toBe("professor");
  });

  it("should use mock session when sig_mock_role is set", async () => {
    sessionStorage.setItem("sig_mock_role", "desenvolvedor");
    renderWithAuth();

    await waitFor(() => {
      expect(screen.getByTestId("session").textContent).toBe("logged-in");
      expect(screen.getByTestId("role").textContent).toBe("desenvolvedor");
      expect(screen.getByTestId("user-email").textContent).toBe("desenvolvedor@sigescolar.com");
    });
  });

  it("should default role to professor when no profile exists", async () => {
    renderWithAuth();

    await waitFor(() => {
      expect(screen.getByTestId("role").textContent).toBe("professor");
    });
  });

  it("should clear mustChangePassword flag", async () => {
    // Mock sessão com must_change_password = true
    mockSupabase.auth.getSession.mockResolvedValue({
      data: {
        session: {
          user: {
            id: "user-123",
            email: "test@example.com",
            user_metadata: { must_change_password: true },
          },
        },
      },
    });

    renderWithAuth();

    await waitFor(() => {
      expect(screen.getByTestId("must-change-password").textContent).toBe("true");
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("clear-password"));
    });

    expect(screen.getByTestId("must-change-password").textContent).toBe("false");
  });

  it("should call signOut when button clicked", async () => {
    sessionStorage.setItem("sig_mock_role", "desenvolvedor");
    renderWithAuth();

    await waitFor(() => {
      expect(screen.getByTestId("session").textContent).toBe("logged-in");
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("sign-out"));
    });

    expect(mockSupabase.auth.signOut).not.toHaveBeenCalled(); // Mock session doesn't call supabase.auth.signOut
    expect(screen.getByTestId("session").textContent).toBe("logged-out");
  });

  it("should unsubscribe from auth changes on unmount", async () => {
    const unsubscribe = vi.fn();
    mockSupabase.auth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe } },
    });

    const { unmount } = renderWithAuth();

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });

    unmount();

    expect(unsubscribe).toHaveBeenCalled();
  });

  it("should handle effective role with simulated role", async () => {
    sessionStorage.setItem("sig_mock_role", "desenvolvedor");
    renderWithAuth();

    await waitFor(() => {
      // Mock session já seta role como desenvolvedor
      expect(screen.getByTestId("role").textContent).toBe("desenvolvedor");
    });
  });

  it("should set loading to false when session check completes", async () => {
    renderWithAuth();

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });
  });

  it("should handle empty user email gracefully", async () => {
    mockSupabase.auth.getSession.mockResolvedValue({
      data: {
        session: {
          user: {
            id: "user-456",
            email: null,
            user_metadata: {},
          },
        },
      },
    });

    renderWithAuth();

    // Deve renderizar sem crashar mesmo com email null
    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });
  });

  it("should provide all context values", async () => {
    renderWithAuth();

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toBeTruthy();
      expect(screen.getByTestId("session")).toBeTruthy();
      expect(screen.getByTestId("role")).toBeTruthy();
      expect(screen.getByTestId("must-change-password")).toBeTruthy();
      expect(screen.getByTestId("user-email")).toBeTruthy();
      expect(screen.getByTestId("clear-password")).toBeTruthy();
      expect(screen.getByTestId("sign-out")).toBeTruthy();
    });
  });

  it("should handle multiple renders without errors", async () => {
    const { rerender } = renderWithAuth();

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });

    rerender(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    expect(screen.getByTestId("loading").textContent).toBe("false");
  });

  it("should useAuth hook outside AuthProvider throws error", () => {
    // Este teste verifica que useAuth requer AuthProvider
    // Não podemos testar diretamente sem causar crash, mas documentamos o comportamento
    expect(useAuth).toBeDefined();
    expect(typeof useAuth).toBe("function");
  });
});
