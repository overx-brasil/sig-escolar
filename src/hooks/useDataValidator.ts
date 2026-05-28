import { toast } from "sonner";

const BLOCKED_NAME_PATTERNS = [
  /^teste$/i,
  /^test$/i,
  /^fulano/i,
  /^ciclano/i,
  /^beltrano/i,
  /^aluno\s*\d*/i,
  /^professor\s*\d*/i,
  /^usuario\s*\d*/i,
  /^exemplo/i,
  /^sample/i,
  /^dummy/i,
  /^foo\s*bar/i,
  /^john\s*doe/i,
  /^jane\s*doe/i,
  /^maria\s*teste/i,
  /^xxx+/i,
  /^aaa+$/i,
  /^abc\s*\d*/i,
];

const BLOCKED_CPFS = [
  "00000000000",
  "11111111111",
  "22222222222",
  "33333333333",
  "44444444444",
  "55555555555",
  "66666666666",
  "77777777777",
  "88888888888",
  "99999999999",
  "12345678900",
  "12345678901",
];

const BLOCKED_EMAILS = [
  /^teste@/i,
  /^test@/i,
  /^example@/i,
  /^foo@/i,
  /^user@example/i,
  /^admin@teste/i,
];

export function isBlockedName(name: string): boolean {
  const trimmed = name.trim();
  if (trimmed.length < 3) return true;
  return BLOCKED_NAME_PATTERNS.some((p) => p.test(trimmed));
}

export function isBlockedCPF(cpf: string): boolean {
  const digits = cpf.replace(/\D/g, "");
  return BLOCKED_CPFS.includes(digits);
}

export function isBlockedEmail(email: string): boolean {
  return BLOCKED_EMAILS.some((p) => p.test(email));
}

/**
 * Validates that the data is not fictitious/test data.
 * Returns true if data is VALID (not blocked).
 */
export function validateNotFictitious(fields: {
  name?: string;
  cpf?: string;
  email?: string;
}): boolean {
  if (fields.name && isBlockedName(fields.name)) {
    toast.error("Nome inválido. Não use dados fictícios (ex: Teste, Fulano).");
    return false;
  }
  if (fields.cpf && isBlockedCPF(fields.cpf)) {
    toast.error("CPF inválido. Não use CPFs fictícios (ex: 111.111.111-11).");
    return false;
  }
  if (fields.email && isBlockedEmail(fields.email)) {
    toast.error("E-mail inválido. Não use e-mails fictícios (ex: teste@...).");
    return false;
  }
  return true;
}
