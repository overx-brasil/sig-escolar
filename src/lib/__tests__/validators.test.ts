import { describe, it, expect, vi } from "vitest";
import { validate, validateRequired, isValidCPF, isValidEmail, formatCPF, formatPhone } from "../validators";

vi.mock("sonner", () => ({
  toast: { error: vi.fn() },
}));

import { toast } from "sonner";

describe("validate", () => {
  it("returns true when all conditions are false", () => {
    expect(validate([
      { condition: false, message: "err1" },
      { condition: false, message: "err2" },
    ])).toBe(true);
  });

  it("returns false and toasts on first failing rule", () => {
    const result = validate([
      { condition: false, message: "ok" },
      { condition: true, message: "fail here" },
      { condition: true, message: "never reached" },
    ]);
    expect(result).toBe(false);
    expect(toast.error).toHaveBeenCalledWith("fail here");
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  it("returns true for empty rules", () => {
    expect(validate([])).toBe(true);
  });
});

describe("validateRequired", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns true when all fields have values", () => {
    expect(validateRequired({ name: "João", email: "a@b.c" })).toBe(true);
  });

  it("returns false for empty string", () => {
    expect(validateRequired({ name: "" })).toBe(false);
    expect(toast.error).toHaveBeenCalledWith('O campo "name" é obrigatório');
  });

  it("returns false for whitespace-only string", () => {
    expect(validateRequired({ name: "   " })).toBe(false);
  });

  it("returns false for null", () => {
    expect(validateRequired({ name: null })).toBe(false);
  });

  it("returns false for undefined", () => {
    expect(validateRequired({ name: undefined })).toBe(false);
  });

  it("uses custom labels", () => {
    validateRequired({ full_name: "" }, { full_name: "Nome Completo" });
    expect(toast.error).toHaveBeenCalledWith('O campo "Nome Completo" é obrigatório');
  });

  it("stops at first empty field", () => {
    validateRequired({ a: "", b: "" });
    expect(toast.error).toHaveBeenCalledTimes(1);
  });
});

describe("isValidCPF", () => {
  it("validates correct CPF", () => {
    expect(isValidCPF("529.982.247-25")).toBe(true);
    expect(isValidCPF("52998224725")).toBe(true);
  });

  it("rejects all same digits", () => {
    expect(isValidCPF("111.111.111-11")).toBe(false);
    expect(isValidCPF("00000000000")).toBe(false);
  });

  it("rejects wrong length", () => {
    expect(isValidCPF("123")).toBe(false);
    expect(isValidCPF("1234567890123")).toBe(false);
  });

  it("rejects invalid check digits", () => {
    expect(isValidCPF("529.982.247-26")).toBe(false);
  });
});

describe("isValidEmail", () => {
  it("accepts valid emails", () => {
    expect(isValidEmail("user@example.com")).toBe(true);
    expect(isValidEmail("a.b@c.co")).toBe(true);
  });

  it("rejects invalid emails", () => {
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail("user")).toBe(false);
    expect(isValidEmail("user@")).toBe(false);
    expect(isValidEmail("@domain.com")).toBe(false);
    expect(isValidEmail("user @domain.com")).toBe(false);
  });
});

describe("formatCPF", () => {
  it("formats digits as CPF", () => {
    expect(formatCPF("52998224725")).toBe("529.982.247-25");
  });

  it("handles partial input", () => {
    expect(formatCPF("529")).toBe("529");
    expect(formatCPF("5299")).toBe("529.9");
    expect(formatCPF("52998224")).toBe("529.982.24");
  });

  it("strips non-digits", () => {
    expect(formatCPF("529.982")).toBe("529.982");
  });

  it("truncates beyond 11 digits", () => {
    expect(formatCPF("529982247251234")).toBe("529.982.247-25");
  });
});

describe("formatPhone", () => {
  it("formats 11-digit phone", () => {
    expect(formatPhone("11999887766")).toBe("(11) 99988-7766");
  });

  it("handles partial input", () => {
    expect(formatPhone("11")).toBe("11");
    expect(formatPhone("119")).toBe("(11) 9");
    expect(formatPhone("119998")).toBe("(11) 9998");
  });

  it("truncates beyond 11 digits", () => {
    expect(formatPhone("119998877661234")).toBe("(11) 99988-7766");
  });
});
