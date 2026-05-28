/**
 * ============================================================================
 * COMPONENTE: Alinhamento ODS (Objetivos de Desenvolvimento Sustentável)
 * ============================================================================
 * Conforme EAP: Separar claramente ODS (metas de política pública) do GHG (12 fatores)
 * Política Pública · ONU Agenda 2030 · NÃO auditável SBCE · NÃO gera CRVE
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import { Progress } from "@/components/ui/progress";
import {
  Globe, BookOpen, CheckCircle2, AlertCircle, Info,
  Target, Clock
} from "lucide-react";
import { ODS_GOALS } from "@/lib/esg-separation";

interface ODSAlignmentProps {
  schoolId?: string;
  year?: number;
}

export function ODSAlignment({ schoolId, year = new Date().getFullYear() }: ODSAlignmentProps) {
  // Buscar metas ODS do banco
  const { data: odsGoals } = useQuery({
    queryKey: ["ods-goals", schoolId, year],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sustainability_goals")
        .select("*")
        .eq("academic_year", year)
        .eq("school_id", schoolId || "all");
      
      if (error) return [];
      return data || [];
    },
  });

  return (
    <div className="space-y-8">
      {/* Header com separação técnica clara */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-200">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Globe className="h-6 w-6 text-blue-600" />
              <h2 className="text-2xl font-bold text-blue-900">
                Alinhamento com ODS da ONU
              </h2>
            </div>
            <p className="text-sm text-blue-700">
              Objetivos de Desenvolvimento Sustentável · Agenda 2030 · Política Pública
            </p>
            <div className="flex gap-2 mt-3">
              <Badge variant="outline" className="bg-blue-100 border-blue-300 text-blue-800">
                <Globe className="h-3 w-3 mr-1" />
                ONU Agenda 2030
              </Badge>
              <Badge variant="outline" className="bg-blue-100 border-blue-300 text-blue-800">
                <Target className="h-3 w-3 mr-1" />
                Política Pública
              </Badge>
              <Badge variant="outline" className="bg-blue-100 border-blue-300 text-blue-800">
                <Info className="h-3 w-3 mr-1" />
                Contextual
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Alerta de Separação Técnica */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-amber-900">
            Separação Técnica Obrigatória
          </p>
          <p className="text-xs text-amber-700">
            Os <strong>ODS (Objetivos de Desenvolvimento Sustentável)</strong> são metas qualitativas 
            da ONU (Agenda 2030) e NÃO são coeficientes de conversão de emissões. 
            Para cálculo de inventário GHG auditável, utilize o módulo <strong>Inventário GHG</strong>.
          </p>
        </div>
      </div>

      {/* ODS Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {ODS_GOALS.map((ods) => (
          <ODSGoalCard key={ods.id} ods={ods} goals={odsGoals || []} />
        ))}
      </div>

      {/* Tabela de Metas */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Target className="h-5 w-5 text-blue-600" />
            Progresso das Metas ODS
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {ODS_GOALS.map((ods) => {
              const odsGoal = odsGoals?.find((g: any) => g.target_number === ods.id);
              const progress = odsGoal?.current_value || 0;
              const target = odsGoal?.target_value || 100;
              const percentage = Math.min((progress / target) * 100, 100);

              return (
                <div key={ods.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-blue-600" />
                      <span className="font-semibold text-slate-900">
                        ODS {ods.id}: {ods.name}
                      </span>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {progress}%
                    </Badge>
                  </div>
                  <Progress value={percentage} className="h-2" />
                  <p className="text-xs text-slate-500">
                    Meta atual: {ods.description}
                  </p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Documentação */}
      <Card className="bg-slate-50 border-slate-200">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-slate-600" />
            Documentação de Referência
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">O que são os ODS?</h4>
              <p className="text-xs text-slate-600">
                Os Objetivos de Desenvolvimento Sustentável (ODS) são um conjunto de 17 metas 
                globais estabelecidas pela ONU em 2015 como parte da Agenda 2030 para o 
                Desenvolvimento Sustentável.
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Diferença entre ODS e GHG</h4>
              <ul className="text-xs text-slate-600 space-y-1">
                <li>• <strong>ODS</strong>: Metas qualitativas de política pública</li>
                <li>• <strong>GHG</strong>: Fatores quantitativos de emissão (kgCO₂e)</li>
                <li>• <strong>ODS</strong>: Não auditáveis SBCE</li>
                <li>• <strong>GHG</strong>: Auditáveis e geram CRVE</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Card individual ODS
function ODSGoalCard({ ods, goals }: { 
  ods: typeof ODS_GOALS[0]; 
  goals: any[] 
}) {
  const odsGoal = goals?.find((g: any) => g.target_number === ods.id);
  const status = odsGoal?.status || "Em andamento";
  const statusColor = 
    status === "Atingida" ? "bg-emerald-100 text-emerald-800" :
    status === "Em andamento" ? "bg-amber-100 text-amber-800" :
    "bg-slate-100 text-slate-800";

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-blue-600" />
              <Badge variant="outline" className="font-bold">
                ODS {ods.id}
              </Badge>
            </div>
            <CardTitle className="text-base font-bold text-slate-900">
              {ods.name}
            </CardTitle>
          </div>
          <Badge className={statusColor}>
            {status === "Atingida" && <CheckCircle2 className="h-3 w-3 mr-1" />}
            {status === "Em andamento" && <Clock className="h-3 w-3 mr-1" />}
            {status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-slate-600">{ods.description}</p>
        
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-700">Metas:</p>
          <div className="flex flex-wrap gap-1">
            {ods.targets.slice(0, 4).map((target) => (
              <Badge key={target} variant="outline" className="text-xs">
                {target}
              </Badge>
            ))}
            {ods.targets.length > 4 && (
              <Badge variant="outline" className="text-xs">
                +{ods.targets.length - 4}
              </Badge>
            )}
          </div>
        </div>

        <div className="pt-2 border-t">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Normativa:</span>
            <span className="font-medium">{ods.normative}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
