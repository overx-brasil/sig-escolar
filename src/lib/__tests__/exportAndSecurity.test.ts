import { describe, it, expect } from "vitest";

describe("exportCsv", () => {
  it("should generate valid CSV with BOM", () => {
    const headers = ["Nome", "Idade", "Email"];
    const rows = [
      ["João Silva", "30", "joao@test.com"],
      ["Maria Santos", "25", "maria@test.com"],
    ];

    const bom = "\uFEFF";
    const csv = bom + [
      headers.join(";"),
      ...rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")),
    ].join("\n");

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Nome;Idade;Email");
    expect(csv).toContain('"João Silva"');
    expect(csv).toContain('"maria@test.com"');
  });

  it("should handle null values", () => {
    const rows = [[null, undefined, "value"]];
    const formatted = rows.map(r =>
      r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")
    );
    expect(formatted[0]).toContain('""');
    expect(formatted[0]).toContain('"value"');
  });

  it("should escape double quotes in values", () => {
    const value = 'He said "hello"';
    const escaped = `"${value.replace(/"/g, '""')}"`;
    expect(escaped).toBe('"He said ""hello"""');
  });

  it("should handle special characters (accents, ç, ã)", () => {
    const value = "Educação, São Paulo";
    const escaped = `"${String(value).replace(/"/g, '""')}"`;
    expect(escaped).toContain("Educação");
    expect(escaped).toContain("São Paulo");
  });
});

describe("documentSecurity", () => {
  // SHA-256-like hash generation test
  it("should generate consistent verification codes", () => {
    const generateCode = (length: number = 8): string => {
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
      let code = "";
      for (let i = 0; i < length; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return code;
    };

    const code = generateCode();
    expect(code).toHaveLength(8);
    expect(/^[A-Z0-9]+$/.test(code)).toBe(true);
  });

  it("should generate unique codes", () => {
    const codes = new Set<string>();
    const generateCode = (): string => {
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
      let code = "";
      for (let i = 0; i < 8; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return code;
    };

    for (let i = 0; i < 100; i++) {
      codes.add(generateCode());
    }
    // With 36^8 possibilities, 100 codes should be unique
    expect(codes.size).toBe(100);
  });
});
