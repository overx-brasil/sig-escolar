import { toast } from "sonner";

interface ValidationRule {
  condition: boolean;
  message: string;
}

/**
 * Validates a set of rules and shows the first error as a toast.
 * Returns true if all validations pass.
 */
export function validate(rules: ValidationRule[]): boolean {
  for (const rule of rules) {
    if (rule.condition) {
      toast.error(rule.message);
      return false;
    }
  }
  return true;
}

/**
 * Validates that required string fields are non-empty.
 * Returns true if all fields have values.
 */
export function validateRequired(
  fields: Record<string, string | null | undefined>,
  labels?: Record<string, string>
): boolean {
  for (const [key, value] of Object.entries(fields)) {
    if (!value?.trim()) {
      const label = labels?.[key] || key;
      toast.error(`O campo "${label}" é obrigatório`);
      return false;
    }
  }
  return true;
}

/**
 * Validates CPF format (11 digits).
 */
export function isValidCPF(cpf: string): boolean {
  const cleaned = cpf.replace(/\D/g, "");
  if (cleaned.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cleaned)) return false;
  
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(cleaned[i]) * (10 - i);
  let remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  if (remainder !== parseInt(cleaned[9])) return false;
  
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(cleaned[i]) * (11 - i);
  remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  return remainder === parseInt(cleaned[10]);
}

/**
 * Validates email format.
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Formats CPF with mask: 000.000.000-00
 */
export function formatCPF(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

/**
 * Formats phone with mask: (00) 00000-0000
 */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  return digits
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d{1,4})$/, "$1-$2");
}
