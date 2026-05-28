import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrollText, Gavel, Copy, Check, Bot, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  TECHNICAL_LAWS,
  TRIBUNAL_ITEMS,
  SECTION_LABELS,
  MASTER_PROMPT,
  type TribunalItem,
} from "@/config/technicalConstitution";

interface AiResult {
  id: string;
  passed: boolean;
  reason: string;
}

function ScoreRing({ score }: { score: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color =
    score === 100
      ? "hsl(var(--chart-2))"
      : score >= 67
        ? "hsl(var(--chart-4))"
        : "hsl(var(--destructive))";

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="130" height="130" className="-rotate-90">
        <circle cx="65" cy="65" r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth="10" />
        <circle
          cx="65"
          cy="65"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute text-2xl font-bold" style={{ color }}>
        {score}%
      </span>
    </div>
  );
}

function LawsTab() {
  return (
    <Accordion type="multiple" className="space-y-2">
      {TECHNICAL_LAWS.map((law) => (
        <AccordionItem
          key={law.number}
          value={`law-${law.number}`}
          className="border rounded-lg overflow-hidden data-[state=open]:border-l-4 data-[state=open]:border-l-purple-500"
        >
          <AccordionTrigger className="px-4 hover:no-underline">
            <div className="flex items-center gap-3 text-left">
              <span className="text-lg font-bold text-muted-foreground">LEI {law.number}</span>
              <span className="font-medium">{law.title}</span>
              <Badge className={`${law.patronColor} text-white ml-auto mr-2 shrink-0`}>
                {law.patron}
              </Badge>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4 space-y-3">
            <p className="text-muted-foreground">{law.description}</p>
            <pre className="bg-muted rounded-md p-4 text-xs overflow-x-auto whitespace-pre-wrap font-mono">
              {law.code}
            </pre>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

function TribunalTab() {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [aiResults, setAiResults] = useState<AiResult[]>([]);
  const [aiVerified, setAiVerified] = useState<Set<string>>(new Set());
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const toggle = (id: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    // Remove AI verification for manually toggled items
    setAiVerified((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const handleAiCheck = async () => {
    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke("tribunal-ai-check");

      if (error) {
        toast.error(error.message || "Erro ao verificar com IA");
        return;
      }

      if (data?.items) {
        setAiResults(data.items);
        const newChecked = new Set<string>();
        const newAiVerified = new Set<string>();

        data.items.forEach((item: AiResult) => {
          if (item.passed) newChecked.add(item.id);
          newAiVerified.add(item.id);
        });

        setChecked(newChecked);
        setAiVerified(newAiVerified);
        toast.success("Verificação concluída pela IA!");
      }
    } catch (err: any) {
      toast.error(err.message || "Erro inesperado");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getAiReason = (id: string): string | undefined => {
    return aiResults.find((r) => r.id === id)?.reason;
  };

  const score = Math.round((checked.size / TRIBUNAL_ITEMS.length) * 100);
  const verdict =
    score === 100
      ? { label: "✅ Deploy Autorizado", cls: "text-green-500" }
      : score >= 67
        ? { label: "⚠️ Risco Moderado", cls: "text-yellow-500" }
        : { label: "🛑 Bloqueado", cls: "text-destructive" };

  const sections: TribunalItem["section"][] = ["security", "quality", "tests"];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button
          onClick={handleAiCheck}
          disabled={isAnalyzing}
          className="gap-2"
          variant={aiResults.length > 0 ? "outline" : "default"}
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analisando...
            </>
          ) : (
            <>
              <Bot className="h-4 w-4" />
              {aiResults.length > 0 ? "Verificar novamente" : "🤖 Verificar com IA"}
            </>
          )}
        </Button>
        {aiResults.length > 0 && (
          <Badge variant="secondary" className="gap-1">
            <Sparkles className="h-3 w-3" />
            Verificado por IA
          </Badge>
        )}
      </div>

      <div className="grid md:grid-cols-[1fr_200px] gap-6">
        <TooltipProvider>
          <div className="space-y-6">
            {sections.map((section) => (
              <Card key={section}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{SECTION_LABELS[section]}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {TRIBUNAL_ITEMS.filter((i) => i.section === section).map((item) => {
                    const reason = getAiReason(item.id);
                    const isAiItem = aiVerified.has(item.id);

                    return (
                      <div key={item.id} className="flex items-start gap-3">
                        <label className="flex items-center gap-3 cursor-pointer hover:bg-muted/50 rounded-md p-2 -mx-2 transition-colors flex-1">
                          <Checkbox
                            checked={checked.has(item.id)}
                            onCheckedChange={() => toggle(item.id)}
                          />
                          <span className="text-sm">{item.label}</span>
                        </label>
                        {isAiItem && reason && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Badge
                                variant={checked.has(item.id) ? "default" : "destructive"}
                                className="shrink-0 cursor-help text-xs gap-1 mt-2"
                              >
                                <Sparkles className="h-3 w-3" />
                                IA
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent side="left" className="max-w-xs">
                              <p className="text-xs">{reason}</p>
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            ))}
          </div>
        </TooltipProvider>

        <div className="flex flex-col items-center gap-3 sticky top-4">
          <ScoreRing score={score} />
          <span className={`font-bold text-lg ${verdict.cls}`}>{verdict.label}</span>
          <p className="text-xs text-muted-foreground text-center">
            {checked.size}/{TRIBUNAL_ITEMS.length} itens verificados
          </p>
        </div>
      </div>
    </div>
  );
}

function PromptTab() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(MASTER_PROMPT);
    setCopied(true);
    toast.success("Prompt copiado para a área de transferência!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-base">Prompt Mestre — SIG Escolar v1.0</CardTitle>
        <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5">
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copiado!" : "Copiar prompt"}
        </Button>
      </CardHeader>
      <CardContent>
        <pre className="bg-muted rounded-md p-4 text-xs overflow-x-auto whitespace-pre-wrap font-mono max-h-[60vh] overflow-y-auto">
          {MASTER_PROMPT}
        </pre>
      </CardContent>
    </Card>
  );
}

export function TechnicalConstitution() {
  return (
    <Tabs defaultValue="laws" className="w-full">
      <TabsList className="mb-4">
        <TabsTrigger value="laws" className="gap-1.5">
          <ScrollText className="h-4 w-4" /> As 7 Leis
        </TabsTrigger>
        <TabsTrigger value="tribunal" className="gap-1.5">
          <Gavel className="h-4 w-4" /> Tribunal Pre-Deploy
        </TabsTrigger>
        <TabsTrigger value="prompt" className="gap-1.5">
          <Copy className="h-4 w-4" /> O Prompt Completo
        </TabsTrigger>
      </TabsList>

      <TabsContent value="laws">
        <LawsTab />
      </TabsContent>
      <TabsContent value="tribunal">
        <TribunalTab />
      </TabsContent>
      <TabsContent value="prompt">
        <PromptTab />
      </TabsContent>
    </Tabs>
  );
}
