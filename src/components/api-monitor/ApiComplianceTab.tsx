import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Shield, AlertTriangle, School } from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip
} from "recharts";

export default function ApiComplianceTab() {
  const { data: schools } = useQuery({
    queryKey: ["compliance-schools"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name");
      return data || [];
    },
  });

  const { data: students } = useQuery({
    queryKey: ["compliance-students"],
    queryFn: async () => {
      const { data } = await supabase
        .from("students")
        .select("id, full_name, cpf, school_id, address_street, race_color, mec_sync_status")
        .eq("is_active", true);
      return data || [];
    },
  });

  const { data: teachers } = useQuery({
    queryKey: ["compliance-teachers"],
    queryFn: async () => {
      const { data } = await supabase
        .from("teachers")
        .select("id, full_name, cpf, mec_sync_status");
      return data || [];
    },
  });

  const schoolCompliance = schools?.map(school => {
    const schoolStudents = students?.filter(s => s.school_id === school.id) || [];
    const total = schoolStudents.length;
    if (total === 0) return { ...school, pct: 100, issues: 0, total: 0 };

    let issues = 0;
    schoolStudents.forEach(s => {
      if (!s.cpf) issues++;
      if (!s.address_street) issues++;
      if (!s.race_color) issues++;
    });

    const maxFields = schoolStudents.length * 3;
    const filledFields = maxFields - issues;
    const pct = maxFields > 0 ? Math.round((filledFields / maxFields) * 100) : 100;

    return { ...school, pct, issues, total };
  })?.sort((a, b) => b.pct - a.pct) || [];

  const overallPct = schoolCompliance.length > 0
    ? Math.round(schoolCompliance.reduce((s, sc) => s + sc.pct, 0) / schoolCompliance.length)
    : 0;

  const totalIssues = schoolCompliance.reduce((s, sc) => s + sc.issues, 0);

  const missingCpfStudents = students?.filter(s => !s.cpf).length || 0;
  const missingAddressStudents = students?.filter(s => !s.address_street).length || 0;
  const missingRaceStudents = students?.filter(s => !s.race_color).length || 0;
  const missingCpfTeachers = teachers?.filter(t => !t.cpf).length || 0;

  const issuesBarData = [
    { campo: "CPF Alunos", pendencias: missingCpfStudents },
    { campo: "Endereço", pendencias: missingAddressStudents },
    { campo: "Raça/Cor", pendencias: missingRaceStudents },
    { campo: "CPF Professores", pendencias: missingCpfTeachers },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard
          title="Conformidade Geral"
          value={`${overallPct}%`}
          iconComponent={Shield}
          gradient={overallPct >= 80 ? "bg-gradient-to-br from-green-600 to-green-500" : "bg-gradient-to-br from-amber-600 to-amber-500"}
          borderColor={overallPct >= 80 ? "border-l-green-500" : "border-l-amber-500"}
          valueColor={overallPct >= 80 ? "text-green-600" : "text-amber-600"}
        />
        <MetricCard
          title="Total de Pendências"
          value={totalIssues}
          iconComponent={AlertTriangle}
          gradient="bg-gradient-to-br from-destructive to-destructive/80"
          borderColor="border-l-destructive"
          valueColor={totalIssues > 0 ? "text-destructive" : undefined}
        />
        <MetricCard
          title="Escolas Avaliadas"
          value={schoolCompliance.length}
          iconComponent={School}
          gradient="bg-gradient-to-br from-primary to-primary/70"
          borderColor="border-l-primary"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Pendências por Campo Obrigatório</CardTitle>
            <CardDescription>Campos exigidos pelo Educacenso / MEC Gestão Presente</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={issuesBarData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis type="number" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                <YAxis dataKey="campo" type="category" width={120} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="pendencias" fill="hsl(var(--destructive))" radius={[0, 4, 4, 0]} name="Pendências" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Ranking de Escolas</CardTitle>
            <CardDescription>% de conformidade dos dados obrigatórios</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[300px] overflow-y-auto">
            {schoolCompliance.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Nenhuma escola encontrada</p>
            ) : schoolCompliance.map((sc, i) => (
              <div key={sc.id} className="space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium truncate max-w-[200px]">
                    {i + 1}. {sc.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{sc.issues} pendências</span>
                    <Badge variant={sc.pct >= 90 ? "default" : sc.pct >= 70 ? "secondary" : "destructive"} className="text-xs">
                      {sc.pct}%
                    </Badge>
                  </div>
                </div>
                <Progress value={sc.pct} className="h-2" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
