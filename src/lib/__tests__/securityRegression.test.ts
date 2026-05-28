import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { ROLE_SENSITIVE_ACCESS, SENSITIVE_DATA_TYPES } from "@/config/sensitiveDataPermissions";
import { MASTER_ROLES } from "@/lib/roleHelpers";

const readSrc = (relPath: string) =>
  fs.readFileSync(path.resolve(__dirname, "../../..", relPath), "utf-8");

// ---------------------------------------------------------------------------
// 1. gov_api_secret_in_db — Vault migration
// ---------------------------------------------------------------------------
describe("gov_api_secret_in_db regression", () => {
  const govApisTab = readSrc("src/components/api-monitor/GovApisTab.tsx");

  it("GovApisTab SELECT must not include client_secret", () => {
    // The .select() call should never fetch client_secret from the DB
    const selectMatch = govApisTab.match(/\.select\(["'`]([^"'`]+)["'`]\)/);
    expect(selectMatch).toBeTruthy();
    expect(selectMatch![1]).not.toContain("client_secret");
  });

  it("GovApisTab must call upsert_gov_api_secret RPC to save secrets", () => {
    expect(govApisTab).toContain("upsert_gov_api_secret");
  });

  it("GovApisTab must NOT read client_secret back from config rows", () => {
    // Ensure no code like config.client_secret or data.client_secret
    expect(govApisTab).not.toMatch(/config\.client_secret|data\.client_secret/);
  });
});

// ---------------------------------------------------------------------------
// 2. student_photos_public — Private bucket + signed URLs
// ---------------------------------------------------------------------------
describe("student_photos_public regression", () => {
  const hook = readSrc("src/hooks/useSignedPhotoUrl.ts");

  it("useSignedPhotoUrl must use createSignedUrl (not getPublicUrl)", () => {
    expect(hook).toContain("createSignedUrl");
    expect(hook).not.toContain("getPublicUrl");
  });

  it("bucket name must be student-photos", () => {
    expect(hook).toMatch(/BUCKET\s*=\s*["']student-photos["']/);
  });

  it("signed URL expiry must be set (not zero/undefined)", () => {
    const expiryMatch = hook.match(/SIGNED_URL_EXPIRY\s*=\s*(\d+)/);
    expect(expiryMatch).toBeTruthy();
    expect(Number(expiryMatch![1])).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// 3. Sensitive data access control
// ---------------------------------------------------------------------------
describe("sensitive_data_access regression", () => {
  it("no role has VIEW_FAMILY_FINANCIAL access", () => {
    for (const [role, perms] of Object.entries(ROLE_SENSITIVE_ACCESS)) {
      expect(perms, `role ${role} must not have VIEW_FAMILY_FINANCIAL`).not.toContain(
        SENSITIVE_DATA_TYPES.VIEW_FAMILY_FINANCIAL
      );
    }
  });

  it("low-privilege roles have empty access arrays", () => {
    const lowPrivilegeRoles = ["nutricionista", "coordenador_transporte", "monitor", "contador", "bibliotecario"];
    for (const role of lowPrivilegeRoles) {
      expect(ROLE_SENSITIVE_ACCESS[role], `${role} must have empty array`).toEqual([]);
    }
  });

  it("pai_responsavel must NOT have VIEW_STUDENT_JUDICIAL", () => {
    const parentPerms = ROLE_SENSITIVE_ACCESS["pai_responsavel"] || [];
    expect(parentPerms).not.toContain(SENSITIVE_DATA_TYPES.VIEW_STUDENT_JUDICIAL);
  });
});

// ---------------------------------------------------------------------------
// 4. roleHelpers integrity
// ---------------------------------------------------------------------------
describe("role_helpers integrity", () => {
  it("MASTER_ROLES contains exactly secretaria_educacao and desenvolvedor", () => {
    expect([...MASTER_ROLES].sort()).toEqual(["desenvolvedor", "secretaria_educacao"]);
  });
});

// ---------------------------------------------------------------------------
// 5. GovApisTab write-only pattern
// ---------------------------------------------------------------------------
describe("GovApisTab write-only secret pattern", () => {
  const govApisTab = readSrc("src/components/api-monitor/GovApisTab.tsx");

  it("client_secret form state must initialize as empty string", () => {
    // The setFormData call when opening dialog must set client_secret: ""
    expect(govApisTab).toMatch(/client_secret:\s*["']["']/);
  });

  it("client_secret input must be type=password", () => {
    expect(govApisTab).toMatch(/type=["']password["']/);
  });
});
