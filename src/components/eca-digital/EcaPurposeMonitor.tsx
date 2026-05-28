import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import QueryStateHandler from "@/components/QueryStateHandler";
import { AlertTriangle, CheckCircle, Eye, Shield } from "lucide-react";
import { format } from "date-fns";

const PRIVACY_GUARANTEES = [
  { id: "iii", label: "Minimização de dados", desc: "Art. 24, III" },
  { id: "iv", label: "Não discriminação", desc: "Art. 24, IV" },
  { id: "v", label: "Interesse superior da criança", desc: "Art. 24, V" },
  { id: "vi", label: "Transparência no tratamento", desc: "Art. 24, VI" },
  { id: "vii", label: "Segurança dos dados", desc: "Art. 24, VII" },
  { id: "viii", label: "Prestação de contas", desc: "Art. 24, VIII" },
];

const PRIVACY_CHECKLIST = [
  "Coleta mínima de dados necessários",
  "Consentimento do responsável registrado",
  "Finalidade documentada para cada dado",
  "Exclusão automatizada de dados desnecessários",
  "Criptografia em trânsito e em repouso",
  "Logs de acesso a dados sensíveis",
  "Avaliação de impacto (DPIA) realizada",
  "Canal de exercício de direitos disponível",
];

export default function EcaPurposeMonitor() {
  const { data: items = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["eca-purpose-monitor"],
    queryFn: async () => {
      const { data, error } = await supabase.from("eca_purpose_monitor").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const compliant = items.filter(i => i.is_compliant).length;
  const nonCompliant = items.filter(i => !i.is_compliant);
  const pct = items.length > 0 ? Math.round((compliant / items.length) * 100) : 100;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-primary" />
              <div>
                <p className="text-2xl font-bold">{items.length}</p>
                <p className="text-sm text-muted-foreground">Finalidades Monitoradas</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-primary" />
              <div>
                <p className="text-2xl font-bold">{pct}%</p>
                <p className="text-sm text-muted-foreground">Conformidade de Finalidade</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <div>
                <p className="text-2xl font-bold text-destructive">{nonCompliant.length}</p>
                <p className="text-sm text-muted-foreground">Desvios Detectados</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Garantias Mínimas de Privacidade (Art. 24, III-VIII)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {PRIVACY_GUARANTEES.map(g => (
              <div key={g.id} className="flex items-center gap-2 p-2 rounded-md border">
                <Shield className="h-4 w-4 text-primary shrink-0" />
                <div>
                  <p className="text-sm font-medium">{g.label}</p>
                  <p className="text-xs text-muted-foreground">{g.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Checklist Privacy by Design</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {PRIVACY_CHECKLIST.map((item, i) => (
              <li key={i} className="flex items-center gap-2 text-sm">
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
                {item}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <QueryStateHandler isLoading={isLoading} isError={isError} error={error} onRetry={() => refetch()} isEmpty={items.length === 0} emptyMessage="Nenhum registro de finalidade cadastrado">
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-sm">Registro de Finalidades por Módulo</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Módulo</TableHead>
                  <TableHead>Finalidade Declarada</TableHead>
                  <TableHead>Uso Real</TableHead>
                  <TableHead>Conforme</TableHead>
                  <TableHead>Data</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map(item => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.module_name}</TableCell>
                    <TableCell className="max-w-[180px] truncate">{item.declared_purpose}</TableCell>
                    <TableCell className="max-w-[180px] truncate">{item.actual_usage || "—"}</TableCell>
                    <TableCell>
                      {item.is_compliant
                        ? <Badge variant="default" className="text-xs">Conforme</Badge>
                        : <Badge variant="destructive" className="text-xs">Desvio</Badge>}
                    </TableCell>
                    <TableCell className="text-xs">{item.created_at ? format(new Date(item.created_at), "dd/MM/yyyy") : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </QueryStateHandler>
    </div>
  );
}
