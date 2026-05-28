import { describe, it, expect } from "vitest";
import { isMasterRole, MASTER_ROLES } from "../roleHelpers";

describe("MASTER_ROLES", () => {
  it("contains secretaria_educacao and desenvolvedor", () => {
    expect(MASTER_ROLES).toContain("secretaria_educacao");
    expect(MASTER_ROLES).toContain("desenvolvedor");
    expect(MASTER_ROLES).toHaveLength(2);
  });
});

describe("isMasterRole", () => {
  it("returns true for master roles", () => {
    expect(isMasterRole("secretaria_educacao")).toBe(true);
    expect(isMasterRole("desenvolvedor")).toBe(true);
  });

  it("returns false for non-master roles", () => {
    expect(isMasterRole("diretor")).toBe(false);
    expect(isMasterRole("professor")).toBe(false);
    expect(isMasterRole("")).toBe(false);
  });

  it("returns false for null/undefined", () => {
    expect(isMasterRole(null)).toBe(false);
    expect(isMasterRole(undefined)).toBe(false);
  });
});
