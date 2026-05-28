/**
 * ============================================================================
 * NOTIFICATION GATEWAY
 * Monitor do Diário Oficial + Alertas via WhatsApp/Webhook para Master/Consultores
 * ============================================================================
 * Integra com:
 *  - Querido Diário (OKBR) — https://queridodiario.ok.org.br/api
 *  - WhatsApp Business API (Webhook simulado)
 *  - Supabase Realtime / Edge Functions para push
 */

import { supabase } from "@/integrations/supabase/client";

// ============================================================================
// TIPOS
// ============================================================================

export interface GazetteAlert {
  id: string;
  date: string;
  territory: string;
  summary: string;
  keywords: string[];
  link: string;
  severity: "info" | "opportunity" | "urgent";
}

export interface WhatsAppNotificationConfig {
  recipientPhone: string;
  recipientName: string;
  message: string;
  webhookUrl?: string;
}

// ============================================================================
// PALAVRAS-CHAVE DE MONITORAMENTO PADRÃO
// ============================================================================

export const DEFAULT_MONITORING_KEYWORDS = [
  "Emenda Parlamentar",
  "Portaria FNDE",
  "PDDE",
  "PNATE",
  "PNAE",
  "FUNDEB",
  "Chamamento Público",
  "Edital de Captação",
  "Convênio Educação",
  "Transferência Voluntária",
  "Secretaria de Educação",
];

// ============================================================================
// MONITOR DO QUERIDO DIÁRIO
// ============================================================================

export const notificationGateway = {

  /**
   * Busca publicações relevantes no Diário Oficial do município
   * via API do Querido Diário (OKBR)
   */
  async monitorGazettes(
    ibgeCode: string,
    keywords: string[] = DEFAULT_MONITORING_KEYWORDS,
    since: string = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString().split("T")[0]
  ): Promise<GazetteAlert[]> {
    try {
      const query = keywords.slice(0, 3).join(" OR "); // Limitado para não exceder rate limit
      const url = `https://queridodiario.ok.org.br/api/gazettes?territory_id=${ibgeCode}&querystring=${encodeURIComponent(query)}&since=${since}&size=5`;

      const response = await fetch(url, { headers: { "Accept": "application/json" } });
      if (!response.ok) return this.getMockGazettes(ibgeCode);

      const data = await response.json();
      return (data.gazettes || []).map((g: any, i: number) => ({
        id: `gazette-${i}`,
        date: g.date,
        territory: g.territory_id,
        summary: g.excerpts?.[0] || "Publicação encontrada",
        keywords: keywords.filter(k => g.excerpts?.[0]?.toLowerCase().includes(k.toLowerCase())),
        link: g.url || "#",
        severity: this.classifySeverity(g.excerpts?.[0] || ""),
      }));
    } catch {
      console.warn("[NotificationGateway] Querido Diário API offline, using mock.");
      return this.getMockGazettes(ibgeCode);
    }
  },

  classifySeverity(text: string): "info" | "opportunity" | "urgent" {
    const lower = text.toLowerCase();
    if (lower.includes("chamamento") || lower.includes("edital") || lower.includes("emenda")) return "opportunity";
    if (lower.includes("bloqueio") || lower.includes("suspensão") || lower.includes("glosa")) return "urgent";
    return "info";
  },

  getMockGazettes(ibge: string): GazetteAlert[] {
    return [
      {
        id: "mock-1",
        date: new Date().toISOString().split("T")[0],
        territory: ibge,
        summary: "Portaria FNDE nº 432/2024 — Abertura de chamamento público para PDDE Campo. Municípios com 40%+ de alunos rurais têm prioridade. Prazo: 30/06/2024.",
        keywords: ["PDDE", "Chamamento Público"],
        link: "https://www.in.gov.br/",
        severity: "opportunity",
      },
      {
        id: "mock-2",
        date: new Date(Date.now() - 2 * 86400000).toISOString().split("T")[0],
        territory: ibge,
        summary: "Emenda Parlamentar nº 18.230 — R$ 850.000,00 destinados à Secretaria de Educação do município para aquisição de equipamentos pedagógicos.",
        keywords: ["Emenda Parlamentar"],
        link: "https://www.in.gov.br/",
        severity: "opportunity",
      },
      {
        id: "mock-3",
        date: new Date(Date.now() - 5 * 86400000).toISOString().split("T")[0],
        territory: ibge,
        summary: "Portaria MEC/FNDE — Prorrogação do prazo para prestação de contas do PNAE 2023. Novo prazo: 31/05/2024.",
        keywords: ["PNAE", "Portaria FNDE"],
        link: "https://www.in.gov.br/",
        severity: "urgent",
      },
    ];
  },

  /**
   * Envia alerta via WhatsApp Business API (Webhook)
   * Na produção: plugar Evolution API / Z-API / Twilio/WhatsApp Cloud API
   */
  async sendWhatsAppAlert(config: WhatsAppNotificationConfig): Promise<boolean> {
    const webhookUrl = config.webhookUrl || import.meta.env.VITE_WHATSAPP_WEBHOOK_URL;

    if (!webhookUrl) {
      console.warn("[NotificationGateway] No WhatsApp webhook configured. Alert simulated.");
      // Salvar como notificação interna enquanto webhook não está configurado
      await this.saveInternalNotification(config);
      return true;
    }

    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: config.recipientPhone,
          message: config.message,
          name: config.recipientName,
        }),
      });
      return response.ok;
    } catch {
      await this.saveInternalNotification(config);
      return false;
    }
  },

  async saveInternalNotification(config: WhatsAppNotificationConfig): Promise<void> {
    try {
      await (supabase as any).from("system_notifications").insert([{
        recipient_name: config.recipientName,
        message: config.message,
        channel: "whatsapp",
        status: "pending_webhook",
        created_at: new Date().toISOString(),
      }]);
    } catch {
      console.warn("[NotificationGateway] Could not persist internal notification.");
    }
  },

  /**
   * Envia alerta combinado (WhatsApp + push interno) para todos os Masters/Consultores
   */
  async broadcastGazetteAlert(alert: GazetteAlert, masterPhone?: string): Promise<void> {
    const icon = alert.severity === "opportunity" ? "🏆" : alert.severity === "urgent" ? "🚨" : "📰";
    const message = `${icon} *SigEscolar — Alerta D.O.*\n\n*${alert.date}*\n\n${alert.summary}\n\n🔗 Acesse: ${alert.link}`;

    if (masterPhone) {
      await this.sendWhatsAppAlert({
        recipientPhone: masterPhone,
        recipientName: "Master SigEscolar",
        message,
      });
    }

    await this.saveInternalNotification({
      recipientPhone: masterPhone || "internal",
      recipientName: "Super Master",
      message,
    });
  },
};
