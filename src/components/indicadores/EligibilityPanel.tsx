import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { CheckCircle2, XCircle, AlertCircle, DollarSign, BookOpen, Scale } from "lucide-react";

export type EligibilityStatus = "elegivel" | "risco" | "inelegivel" | "sem_dados";

export interface EligibilityRule {
  id: string;
  program: string;
  description: string;
  legalBasis: string;
  minIdeb: Record<string, number | null>;
  otherCriteria: string[];
  icon: any;
}

export const ELIGIBILITY_RULES: EligibilityRule[] = [
  {
    id: "vaar_saeb",
    program: "VAAR – Resultado SAEB",
    description: "Complementação do FUNDEB baseada no desempenho no SAEB/IDEB.",
    legalBasis: "Lei 14.113/2020, Art. 14, III",
    minIdeb: { anos_iniciais: 4.0, anos_finais: 3.5, ensino_medio: 3.2 },
    otherCriteria: ["Participação ≥ 80% no SAEB", "Adesão ao SAEB na edição vigente"],
    icon: DollarSign,
  },
  {
    id: "pdde_qualidade",
    program: "PDDE Qualidade",
    description: "Recursos adicionais do PDDE para escolas que atingem metas de qualidade.",
    legalBasis: "Resolução FNDE nº 15/2021",
    minIdeb: { anos_iniciais: 3.8, anos_finais: 3.8, ensino_medio: null },
    otherCriteria: ["PDE/PAR atualizado", "Conselho Escolar ativo"],
    icon: BookOpen,
  },
  {
    id: "fundeb_vaat",
    program: "FUNDEB – Complementação VAAT",
    description: "Complementação por Valor Aluno Ano Total para redes com menor investimento per capita.",
    legalBasis: "Lei 14.113/2020, Art. 14, II",
    minIdeb: { anos_iniciais: null, anos_finais: null, ensino_medio: null },
    otherCriteria: ["Investimento per capita abaixo da média nacional", "Prestação de contas em dia"],
    icon: Scale,
  },
  {
    id: "pnae_bonus",
    program: "PNAE – Bônus Qualidade",
    description: "Bônus adicional do PNAE para redes com bom desempenho educacional.",
    legalBasis: "Resolução FNDE nº 06/2020",
    minIdeb: { anos_iniciais: 4.5, anos_finais: 4.5, ensino_medio: 4.0 },
    otherCriteria: ["Cardápio aprovado por nutricionista", "≥ 30% de alimentos da agricultura familiar"],
    icon: DollarSign,
  },
];

export function checkEligibility(
  actualResult: number | null,
  educationLevel: string,
  rule: EligibilityRule
): EligibilityStatus {
  const min = rule.minIdeb[educationLevel];
  if (min === null || min === undefined) return "sem_dados";
  if (actualResult === null || actualResult === undefined) return "sem_dados";
  if (actualResult >= min) return "elegivel";
  if (actualResult >= min - 0.3) return "risco";
  return "inelegivel";
}

const STATUS_DISPLAY: Record<EligibilityStatus, { label: string; className: string; icon: any }> = {
  elegivel: { label: "Elegível", className: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200", icon: CheckCircle2 },
  risco: { label: "Zona de Risco", className: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200", icon: AlertCircle },
  inelegivel: { label: "Inelegível", className: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200", icon: XCircle },
  sem_dados: { label: "Sem dados", className: "bg-muted text-muted-foreground", icon: AlertCircle },
};

interface EligibilitySummaryProps {
  goals: Array<{ actual_result: number | null; education_level: string }>;
}

export function EligibilitySummaryCards({ goals }: EligibilitySummaryProps) {
  const rulesWithMinIdeb = ELIGIBILITY_RULES.filter(r =>
    Object.values(r.minIdeb).some(v => v !== null)
  );

  const summaries = rulesWithMinIdeb.map(rule => {
    const counts = { elegivel: 0, risco: 0, inelegivel: 0, sem_dados: 0 };
    goals.forEach(g => {
      const status = checkEligibility(Number(g.actual_result), g.education_level, rule);
      counts[status]++;
    });
    return { rule, counts };
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-primary" />
          Resumo de Elegibilidade por Programa
        </CardTitle>
        <CardDescription>Quantas entidades atendem os critérios mínimos de IDEB para cada programa federal</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
          {summaries.map(({ rule, counts }) => (
            <div key={rule.id} className="rounded-lg border p-4 space-y-2">
              <p className="font-medium text-sm leading-tight">{rule.program}</p>
              <div className="flex flex-wrap gap-1.5">
                {counts.elegivel > 0 && (
                  <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-0">
                    <CheckCircle2 className="h-3 w-3 mr-1" />{counts.elegivel} elegível
                  </Badge>
                )}
                {counts.risco > 0 && (
                  <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 border-0">
                    <AlertCircle className="h-3 w-3 mr-1" />{counts.risco} risco
                  </Badge>
                )}
                {counts.inelegivel > 0 && (
                  <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-0">
                    <XCircle className="h-3 w-3 mr-1" />{counts.inelegivel} inelegível
                  </Badge>
                )}
                {counts.elegivel === 0 && counts.risco === 0 && counts.inelegivel === 0 && (
                  <span className="text-xs text-muted-foreground">Sem dados suficientes</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function EligibilityRulesAccordion() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Scale className="h-5 w-5 text-primary" />
          Critérios Mínimos de Elegibilidade
        </CardTitle>
        <CardDescription>Requisitos de IDEB para programas federais de financiamento educacional</CardDescription>
      </CardHeader>
      <CardContent>
        <Accordion type="multiple" className="w-full">
          {ELIGIBILITY_RULES.map(rule => {
            const Icon = rule.icon;
            return (
              <AccordionItem key={rule.id} value={rule.id}>
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex items-center gap-3 text-left">
                    <div className="rounded-full p-1.5 bg-primary/10">
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{rule.program}</p>
                      <p className="text-xs text-muted-foreground font-normal">{rule.legalBasis}</p>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3 pl-10">
                    <p className="text-sm text-muted-foreground">{rule.description}</p>
                    {Object.values(rule.minIdeb).some(v => v !== null) && (
                      <div>
                        <p className="text-xs font-semibold mb-1">IDEB Mínimo por Etapa:</p>
                        <div className="flex flex-wrap gap-2">
                          {rule.minIdeb.anos_iniciais != null && (
                            <Badge variant="outline" className="text-xs">Anos Iniciais: {rule.minIdeb.anos_iniciais!.toFixed(1)}</Badge>
                          )}
                          {rule.minIdeb.anos_finais != null && (
                            <Badge variant="outline" className="text-xs">Anos Finais: {rule.minIdeb.anos_finais!.toFixed(1)}</Badge>
                          )}
                          {rule.minIdeb.ensino_medio != null && (
                            <Badge variant="outline" className="text-xs">Ensino Médio: {rule.minIdeb.ensino_medio!.toFixed(1)}</Badge>
                          )}
                        </div>
                      </div>
                    )}
                    <div>
                      <p className="text-xs font-semibold mb-1">Outros Critérios:</p>
                      <ul className="list-disc list-inside text-xs text-muted-foreground space-y-0.5">
                        {rule.otherCriteria.map((c, i) => <li key={i}>{c}</li>)}
                      </ul>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </CardContent>
    </Card>
  );
}

interface EligibilityCellProps {
  actualResult: number | null;
  educationLevel: string;
}

export function EligibilityCell({ actualResult, educationLevel }: EligibilityCellProps) {
  const rulesWithMin = ELIGIBILITY_RULES.filter(r => r.minIdeb[educationLevel] != null);
  if (rulesWithMin.length === 0) return <span className="text-xs text-muted-foreground">—</span>;

  const statuses = rulesWithMin.map(r => ({
    rule: r,
    status: checkEligibility(actualResult, educationLevel, r),
  }));

  const worst = statuses.some(s => s.status === "inelegivel")
    ? "inelegivel"
    : statuses.some(s => s.status === "risco")
    ? "risco"
    : statuses.some(s => s.status === "elegivel")
    ? "elegivel"
    : "sem_dados";

  const cfg = STATUS_DISPLAY[worst];
  const Icon = cfg.icon;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>
          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${cfg.className}`}>
            <Icon className="h-3 w-3" />
            {cfg.label}
          </span>
        </TooltipTrigger>
        <TooltipContent side="left" className="max-w-xs">
          <div className="space-y-1">
            {statuses.map(s => {
              const sCfg = STATUS_DISPLAY[s.status];
              const min = s.rule.minIdeb[educationLevel];
              return (
                <div key={s.rule.id} className="text-xs">
                  <span className="font-medium">{s.rule.program}:</span>{" "}
                  {min != null ? `Mínimo ${min.toFixed(1)}` : "Sem critério"} → {sCfg.label}
                </div>
              );
            })}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
