import { describe, it, expect, vi } from "vitest";

// Mock supabase before importing
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: "user-123", email: "test@test.com" } },
      }),
    },
    from: vi.fn().mockReturnValue({
      insert: vi.fn().mockResolvedValue({ error: null }),
    }),
  },
}));

import { logAudit } from "../auditLog";
import { supabase } from "@/integrations/supabase/client";

describe("logAudit", () => {
  it("calls supabase insert with correct fields", async () => {
    await logAudit({
      action: "CREATE",
      table_name: "students",
      record_id: "rec-1",
      module: "alunos",
      new_values: { name: "Test" },
    });

    expect(supabase.from).toHaveBeenCalledWith("audit_log");
    expect(supabase.from("audit_log").insert).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "CREATE",
        table_name: "students",
        record_id: "rec-1",
        module: "alunos",
        user_id: "user-123",
      })
    );
  });

  it("uses provided user_name over email", async () => {
    await logAudit({
      action: "UPDATE",
      table_name: "profiles",
      user_name: "Admin",
    });

    expect(supabase.from("audit_log").insert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_name: "Admin",
      })
    );
  });

  it("does not throw on supabase error", async () => {
    vi.spyOn(supabase.auth, "getUser").mockRejectedValueOnce(new Error("Network"));
    await expect(logAudit({ action: "DELETE", table_name: "test" })).resolves.not.toThrow();
  });
});
