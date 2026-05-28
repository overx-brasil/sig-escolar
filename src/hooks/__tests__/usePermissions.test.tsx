import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Mock auth context
const mockProfile = { id: "user-1", role: "diretor", school_id: "school-1" };
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ profile: mockProfile }),
}));

// Mock supabase
const mockSelect = vi.fn();
const mockEq = vi.fn();
const mockFrom = vi.fn().mockReturnValue({ select: mockSelect });

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: (...args: unknown[]) => mockFrom(...args) },
}));

import { usePermissions } from "../usePermissions";

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe("usePermissions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSelect.mockReturnValue({
      eq: mockEq,
    });
  });

  it("returns false for all permissions when no data", async () => {
    mockEq.mockResolvedValue({ data: [], error: null });

    const { result } = renderHook(() => usePermissions(), { wrapper });

    await waitFor(() => {
      expect(result.current.canView("alunos")).toBe(false);
      expect(result.current.canCreate("alunos")).toBe(false);
      expect(result.current.canEdit("alunos")).toBe(false);
      expect(result.current.canDelete("alunos")).toBe(false);
      expect(result.current.canExport("alunos")).toBe(false);
    });
  });

  it("getPermission returns structured permission object", () => {
    const { result } = renderHook(() => usePermissions(), { wrapper });

    const perm = result.current.getPermission("unknown_module");
    expect(perm).toEqual({
      module: "unknown_module",
      can_view: false,
      can_create: false,
      can_edit: false,
      can_delete: false,
      can_export: false,
    });
  });
});
