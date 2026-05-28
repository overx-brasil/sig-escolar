import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function dateToPeriod(dateStr: string): string {
  // Use a more robust split to avoid timezone shifts during parsing of YYYY-MM-DD
  const parts = dateStr.split("-");
  const month = parts.length >= 2 ? parseInt(parts[1], 10) : new Date(dateStr).getMonth() + 1;
  
  if (month <= 3) return "1º Bimestre";
  if (month <= 6) return "2º Bimestre";
  if (month <= 9) return "3º Bimestre";
  return "4º Bimestre";
}
export function isUUID(val: string | null | undefined): boolean {
  if (!val) return false;
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(val);
}
