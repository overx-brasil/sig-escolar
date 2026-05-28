import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

interface OdsGoal {
  id?: string;
  ods_number: number;
  ods_name: string;
  target_description?: string;
  current_value: number;
  target_value: number;
  unit?: string;
  status: string;
}

interface ESGOdsTabProps {
  allODS: OdsGoal[];
  selectedYear: number;
  odsColors: Record<number, string>;
  statusColors: Record<string, string>;
}

export default function ESGOdsTab({ allODS, selectedYear, odsColors, statusColors }: ESGOdsTabProps) {
  if (allODS.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          Nenhuma meta ODS cadastrada para {selectedYear}.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {allODS.map((goal, idx) => {
        const pct = goal.target_value > 0
          ? Math.min(100, (Number(goal.current_value) / Number(goal.target_value)) * 100)
          : 0;
        const displayStatus = goal.status === "em_andamento" ? "Em andamento" : goal.status;

        return (
          <Card key={goal.id || idx} className="relative overflow-hidden">
            <div
              className="absolute top-0 left-0 w-1 h-full"
              style={{ backgroundColor: odsColors[goal.ods_number] || "hsl(var(--primary))" }}
            />
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="flex items-center justify-center w-8 h-8 rounded-full text-white text-xs font-bold"
                    style={{ backgroundColor: odsColors[goal.ods_number] || "#888" }}
                  >
                    {goal.ods_number}
                  </span>
                  <div>
                    <CardTitle className="text-sm">{goal.ods_name}</CardTitle>
                    {goal.target_description && (
                      <p className="text-xs text-muted-foreground mt-0.5">{goal.target_description}</p>
                    )}
                  </div>
                </div>
                <Badge className={statusColors[goal.status] || ""}>{displayStatus}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>{Number(goal.current_value).toFixed(1)} {goal.unit}</span>
                <span>Meta: {Number(goal.target_value).toFixed(1)} {goal.unit}</span>
              </div>
              <Progress value={pct} className="h-2" />
              <p className="text-xs text-right mt-1 text-muted-foreground">{pct.toFixed(0)}%</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
