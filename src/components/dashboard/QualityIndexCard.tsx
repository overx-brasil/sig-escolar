import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useQualityIndex } from "@/hooks/useQualityIndex";
import { cn } from "@/lib/utils";
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from "recharts";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "lucide-react";

function getIndexColor(value: number) {
  if (value >= 80) return "text-success";
  if (value >= 60) return "text-warning";
  return "text-destructive";
}

function getIndexLabel(value: number) {
  if (value >= 90) return "Excelente";
  if (value >= 80) return "Bom";
  if (value >= 60) return "Regular";
  if (value >= 40) return "Atenção";
  return "Crítico";
}

function getBarColor(value: number) {
  if (value >= 80) return "hsl(145,63%,42%)";
  if (value >= 60) return "hsl(38,92%,50%)";
  return "hsl(4,74%,57%)";
}

export default function QualityIndexCard({ schoolId, academicYear }: { schoolId?: string | null; academicYear?: number }) {
  const { data, isLoading } = useQualityIndex(schoolId, academicYear);

  if (isLoading) return <Skeleton className="h-[360px]" />;
  if (!data) return null;

  const gaugeData = [{ value: Math.round(data.overall), fill: getBarColor(data.overall) }];

  return (
    <Card className="border-2 border-primary/20">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">
          📊 Índice SIG de Qualidade
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-4 w-4 text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs text-xs">
                Índice composto: Frequência (30%), Aprovação (25%), Evasão invertida (20%), Diários (15%), Educacenso (10%)
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center gap-2">
          <div className="relative w-44 h-44">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                cx="50%"
                cy="50%"
                innerRadius="75%"
                outerRadius="100%"
                startAngle={180}
                endAngle={0}
                data={gaugeData}
                barSize={14}
              >
                <PolarAngleAxis type="number" domain={[0, 100]} tick={false} angleAxisId={0} />
                <RadialBar
                  background={{ fill: "hsl(var(--muted))" }}
                  dataKey="value"
                  cornerRadius={8}
                  angleAxisId={0}
                />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center -mt-4">
              <span className={cn("text-4xl font-bold", getIndexColor(data.overall))}>
                {Math.round(data.overall)}
              </span>
              <span className={cn("text-sm font-medium", getIndexColor(data.overall))}>
                {getIndexLabel(data.overall)}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-3 mt-4">
          {data.dimensions.map((d) => (
            <div key={d.label} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {d.label} <span className="text-xs">({(d.weight * 100).toFixed(0)}%)</span>
                </span>
                <span className="font-medium">{d.score.toFixed(0)}%</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(d.score, 100)}%`,
                    backgroundColor: getBarColor(d.score),
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
