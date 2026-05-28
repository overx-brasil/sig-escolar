import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, AlertTriangle, Users, Wifi, Brain, Accessibility } from "lucide-react";

const ACCESSIBILITY_CHECKLIST = [
  { id: "motor", label: "Limitações motoras", desc: "Métodos alternativos para aferição sem uso de digitação complexa", icon: Accessibility, status: "implementado" },
  { id: "cognitivo", label: "Limitações cognitivas", desc: "Interface simplificada e linguagem acessível para compreensão", icon: Brain, status: "implementado" },
  { id: "conectividade", label: "Baixa conectividade", desc: "Métodos offline ou de baixa largura de banda disponíveis", icon: Wifi, status: "parcial" },
  { id: "visual", label: "Deficiência visual", desc: "Compatibilidade com leitores de tela e alto contraste", icon: Accessibility, status: "implementado" },
  { id: "auditiva", label: "Deficiência auditiva", desc: "Alternativas visuais para feedback sonoro", icon: Accessibility, status: "implementado" },
];

const ALTERNATIVE_METHODS = [
  { method: "Declaração do responsável legal", group: "Geral", available: true },
  { method: "Certidão de nascimento digital", group: "Geral", available: true },
  { method: "Documento escolar (matrícula)", group: "Rede pública", available: true },
  { method: "Declaração de instituição de acolhimento", group: "Vulneráveis", available: true },
  { method: "Auto-declaração assistida", group: "Zona rural", available: false },
  { method: "Verificação presencial na escola", group: "Sem conectividade", available: true },
];

const VULNERABLE_GROUPS = [
  { group: "Crianças em situação de rua", mechanism: "Acolhimento + declaração institucional", coverage: 85 },
  { group: "Comunidades indígenas", mechanism: "Documentação FUNAI + declaração comunitária", coverage: 70 },
  { group: "Comunidades quilombolas", mechanism: "Certidão Palmares + declaração", coverage: 75 },
  { group: "Zona rural sem internet", mechanism: "Verificação presencial na escola", coverage: 90 },
  { group: "Crianças com deficiência", mechanism: "Aferição assistida + múltiplos métodos", coverage: 95 },
];

const STATUS_MAP = {
  implementado: { label: "Implementado", color: "text-emerald-600", icon: CheckCircle },
  parcial: { label: "Parcial", color: "text-amber-600", icon: AlertTriangle },
  pendente: { label: "Pendente", color: "text-destructive", icon: AlertTriangle },
};

export default function EcaInclusionTab() {
  const implementedCount = ACCESSIBILITY_CHECKLIST.filter(i => i.status === "implementado").length;
  const totalPct = Math.round((implementedCount / ACCESSIBILITY_CHECKLIST.length) * 100);

  return (
    <div className="space-y-6">
      {/* Overall */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Inclusão e Acessibilidade — Art. 24, IX
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Progress value={totalPct} className="flex-1" />
            <span className="text-xl font-bold text-primary">{totalPct}%</span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">{implementedCount} de {ACCESSIBILITY_CHECKLIST.length} critérios implementados</p>
        </CardContent>
      </Card>

      {/* Accessibility checklist */}
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-sm">Checklist de Acessibilidade</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            {ACCESSIBILITY_CHECKLIST.map(item => {
              const s = STATUS_MAP[item.status as keyof typeof STATUS_MAP];
              const StatusIcon = s.icon;
              return (
                <div key={item.id} className="flex items-start gap-3 p-3 rounded-md border">
                  <StatusIcon className={`h-5 w-5 shrink-0 mt-0.5 ${s.color}`} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">{item.label}</p>
                      <Badge variant="outline" className="text-[10px]">{s.label}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Alternative methods */}
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-sm">Métodos Alternativos de Aferição</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-2">
            {ALTERNATIVE_METHODS.map((m, i) => (
              <div key={i} className="flex items-center justify-between p-2 rounded-md border">
                <div>
                  <p className="text-sm font-medium">{m.method}</p>
                  <p className="text-xs text-muted-foreground">{m.group}</p>
                </div>
                <Badge variant={m.available ? "default" : "secondary"} className="text-xs">
                  {m.available ? "Disponível" : "Em desenvolvimento"}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Vulnerable groups */}
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-sm">Grupos Vulneráveis — Cobertura de Mecanismos</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            {VULNERABLE_GROUPS.map((g, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{g.group}</p>
                  <span className="text-sm font-bold">{g.coverage}%</span>
                </div>
                <Progress value={g.coverage} className="h-2" />
                <p className="text-xs text-muted-foreground">{g.mechanism}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
