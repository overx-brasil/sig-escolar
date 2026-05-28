import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FileText, Scale, Phone, Mail, Globe, Shield, Copy } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

const DEFAULT_NOTICE = `Prezado(a) Responsável,

Informamos que o SigEscolar realiza o tratamento de dados pessoais de crianças e adolescentes exclusivamente para fins educacionais, conforme estabelecido pela Lei Geral de Proteção de Dados (LGPD – Lei 13.709/2018) e pelo ECA Digital (Lei 15.211/2025).

Os dados coletados incluem: nome, data de nascimento, dados escolares, frequência e desempenho acadêmico. Esses dados são utilizados para:
• Gestão da matrícula e acompanhamento escolar
• Registro de frequência e avaliações
• Comunicação com responsáveis
• Cumprimento de obrigações legais (Censo Escolar, FUNDEB)

Nenhum dado biométrico é coletado ou armazenado. A aferição de idade é realizada exclusivamente por meio de documentos oficiais.

Para exercer seus direitos (acesso, correção, exclusão), entre em contato através dos canais disponibilizados pela Secretaria de Educação.`;

const RIGHTS_CHANNELS = [
  { icon: Mail, label: "E-mail do DPO", value: "dpo@educacao.gov.br", desc: "Encarregado de Proteção de Dados" },
  { icon: Phone, label: "Ouvidoria", value: "0800-XXX-XXXX", desc: "Atendimento de segunda a sexta" },
  { icon: Globe, label: "Portal de Privacidade", value: "/privacidade", desc: "Página pública de transparência" },
  { icon: Scale, label: "ANPD", value: "anpd.gov.br", desc: "Autoridade Nacional de Proteção de Dados" },
];

const LEGAL_REFERENCES = [
  { law: "Lei 15.211/2025", desc: "ECA Digital — Proteção de crianças e adolescentes no ambiente digital" },
  { law: "Decreto 12.880/2026", desc: "Regulamentação dos mecanismos de aferição de idade" },
  { law: "Lei 13.709/2018", desc: "LGPD — Lei Geral de Proteção de Dados" },
  { law: "Lei 8.069/1990", desc: "ECA — Estatuto da Criança e do Adolescente" },
  { law: "Art. 14, LGPD", desc: "Tratamento de dados de crianças e adolescentes" },
  { law: "Art. 18, LGPD", desc: "Direitos do titular dos dados" },
];

export default function EcaTransparencyTab() {
  const [notice, setNotice] = useState(DEFAULT_NOTICE);

  const copyNotice = () => {
    navigator.clipboard.writeText(notice);
    toast.success("Aviso copiado para a área de transferência!");
  };

  return (
    <div className="space-y-6">
      {/* Transparency notice generator */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Aviso de Transparência
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Modelo de aviso em linguagem acessível para comunicação com responsáveis legais.
          </p>
          <Textarea value={notice} onChange={e => setNotice(e.target.value)} rows={12} className="text-sm" />
          <Button variant="outline" size="sm" onClick={copyNotice}>
            <Copy className="h-4 w-4 mr-1" /> Copiar Aviso
          </Button>
        </CardContent>
      </Card>

      {/* Rights exercise channels */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            Canais para Exercício de Direitos (LGPD Art. 18)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {RIGHTS_CHANNELS.map((ch, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-md border">
                <ch.icon className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium">{ch.label}</p>
                  <p className="text-sm text-primary">{ch.value}</p>
                  <p className="text-xs text-muted-foreground">{ch.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Age contestation flow */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Fluxo de Contestação e Retificação de Idade</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            {[
              "1. Responsável legal identifica divergência nos dados",
              "2. Solicitação formal via canal de atendimento (e-mail ou ouvidoria)",
              "3. Análise documental pela equipe responsável (prazo: 5 dias úteis)",
              "4. Retificação no sistema ou justificativa de manutenção",
              "5. Comunicação do resultado ao responsável",
              "6. Registro no audit log para rastreabilidade",
            ].map((step, i) => (
              <div key={i} className="flex items-center gap-2 p-2 rounded-md bg-muted/50">
                <Badge variant="outline" className="shrink-0 text-xs">{i + 1}</Badge>
                <p className="text-sm">{step.replace(/^\d+\.\s/, "")}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Legal references */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Scale className="h-4 w-4 text-primary" />
            Referências Normativas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {LEGAL_REFERENCES.map((ref, i) => (
              <div key={i} className="flex items-start gap-2 p-2 rounded-md border">
                <Badge variant="secondary" className="shrink-0 text-xs">{ref.law}</Badge>
                <p className="text-sm text-muted-foreground">{ref.desc}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
