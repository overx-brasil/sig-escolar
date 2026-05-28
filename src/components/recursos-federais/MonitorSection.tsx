import { useQueryClient, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface FederalProgram {
  id: string;
  program_name: string;
  program_code: string | null;
  category: string;
  is_eligible: boolean | null;
  has_joined: boolean | null;
  estimated_value: number | null;
  deadline: string | null;
  status: string | null;
  notes: string | null;
  school_year: number | null;
}

export default function MonitorSection() {
  const _queryClient = useQueryClient();

  const { data: programs = [] } = useQuery({
    queryKey: ["federal-programs"],
    queryFn: async () => {
      const { data, error } = await supabase.from("federal_programs_tracking").select("*").order("category", { ascending: true });
      if (error) throw error;
      return (data || []) as FederalProgram[];
    },
  });

  const statusBadge = (status: string | null) => {
    switch (status) {
      case "recebendo": return <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">Recebendo</Badge>;
      case "aderiu": return <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">Aderiu</Badge>;
      case "elegivel": return <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">Elegível</Badge>;
      case "nao_elegivel": return <Badge variant="secondary">Não Elegível</Badge>;
      default: return <Badge variant="outline">Verificar</Badge>;
    }
  };

  const categories = [...new Set(programs.map(p => p.category))];
  const totalEstimado = programs.filter(p => p.has_joined).reduce((s, p) => s + (p.estimated_value || 0), 0);
  const totalPotencial = programs.filter(p => p.is_eligible).reduce((s, p) => s + (p.estimated_value || 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6 text-center"><div className="text-2xl font-bold text-primary">{programs.length}</div><p className="text-xs text-muted-foreground">Programas mapeados</p></CardContent></Card>
        <Card><CardContent className="pt-6 text-center"><div className="text-2xl font-bold text-green-600">{programs.filter(p => p.has_joined).length}</div><p className="text-xs text-muted-foreground">Recebendo</p></CardContent></Card>
        <Card><CardContent className="pt-6 text-center"><div className="text-2xl font-bold text-amber-600">{programs.filter(p => p.is_eligible && !p.has_joined).length}</div><p className="text-xs text-muted-foreground">Elegíveis (não aderiu)</p></CardContent></Card>
        <Card><CardContent className="pt-6 text-center"><div className="text-2xl font-bold text-destructive">{totalPotencial > 0 ? `R$ ${((totalPotencial - totalEstimado) / 1000).toFixed(0)}k` : "—"}</div><p className="text-xs text-muted-foreground">Gap potencial</p></CardContent></Card>
      </div>

      {categories.map((cat) => (
        <Card key={cat}>
          <CardHeader className="pb-3"><CardTitle className="text-base">{cat}</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Programa</TableHead>
                  <TableHead>Elegível</TableHead>
                  <TableHead>Aderiu</TableHead>
                  <TableHead>Valor Estimado</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {programs.filter(p => p.category === cat).map((prog) => (
                  <TableRow key={prog.id}>
                    <TableCell className="font-medium">{prog.program_name}</TableCell>
                    <TableCell>{prog.is_eligible ? "✅" : "❌"}</TableCell>
                    <TableCell>{prog.has_joined ? "✅" : "—"}</TableCell>
                    <TableCell>{prog.estimated_value ? `R$ ${prog.estimated_value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` : "—"}</TableCell>
                    <TableCell>{statusBadge(prog.status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
