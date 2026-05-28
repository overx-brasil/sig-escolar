import QRCode from "qrcode";
import { supabase } from "@/integrations/supabase/client";

/**
 * Generate a short verification code (8 uppercase alphanumeric chars)
 */
export function generateVerificationCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous chars
  let code = "";
  const array = new Uint8Array(8);
  crypto.getRandomValues(array);
  for (let i = 0; i < 8; i++) {
    code += chars[array[i] % chars.length];
  }
  return code;
}

/**
 * Generate SHA-256 hash of content and return last 16 hex chars
 */
export async function generateIntegrityHash(content: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const fullHash = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
  return fullHash.slice(-16).toUpperCase();
}

/**
 * Generate QR code as data URL
 */
export async function generateQRCodeDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    width: 120,
    margin: 1,
    color: { dark: "#1B4F72", light: "#FFFFFF" },
  });
}

/**
 * Get the verification URL for a code
 */
export function getVerificationUrl(code: string): string {
  const base = typeof window !== "undefined" ? window.location.origin : "https://sigescolar.com.br";
  return `${base}/verificar/${code}`;
}

/**
 * Fetch institution config (cached)
 */
export async function fetchInstitutionConfig() {
  const { data } = await supabase
    .from("municipal_institution_config")
    .select("*")
    .limit(1)
    .maybeSingle();
  return data;
}

/**
 * Load image from URL and return as base64 data URL for jsPDF
 */
export async function loadImageAsBase64(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/**
 * Draw watermark on all pages of a jsPDF document
 */
export function drawWatermark(doc: any, text: string = "DOCUMENTO OFICIAL") {
  const pages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.saveGraphicsState();
    doc.setGState(new doc.GState({ opacity: 0.06 }));
    doc.setFontSize(48);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(27, 79, 114);
    
    // Diagonal text
    const centerX = pageWidth / 2;
    const centerY = pageHeight / 2;
    doc.text(text, centerX, centerY, {
      align: "center",
      angle: 45,
    });
    doc.restoreGraphicsState();
  }
}

/**
 * Draw security footer with hash, verification code, and QR
 */
export async function drawSecurityFooter(
  doc: any,
  hash: string,
  verificationCode: string,
  qrDataUrl?: string
) {
  const pages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);

    // Security line
    const secY = pageHeight - 22;
    doc.setDrawColor(27, 79, 114);
    doc.setLineWidth(0.3);
    doc.line(14, secY, pageWidth - 14, secY);

    // Hash
    doc.setFontSize(6);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(120, 120, 120);
    doc.text(`Hash SHA-256: ${hash}`, 14, secY + 3);

    // Verification code
    doc.text(`Cod. Verificacao: ${verificationCode}`, 14, secY + 6);

    // LGPD seal text
    doc.setFont("helvetica", "bold");
    doc.setFontSize(5.5);
    doc.text("PROTEGIDO PELA LGPD (Lei 13.709/2018)", pageWidth / 2, secY + 3, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(5);
    doc.text("Documento com integridade verificavel", pageWidth / 2, secY + 6, { align: "center" });

    // QR code (only on last page)
    if (i === pages && qrDataUrl) {
      try {
        doc.addImage(qrDataUrl, "PNG", pageWidth - 30, secY - 12, 16, 16);
        doc.setFontSize(4.5);
        doc.text("Verificar", pageWidth - 22, secY + 6, { align: "center" });
      } catch {
        // QR rendering failed, skip silently
      }
    }
  }
}
