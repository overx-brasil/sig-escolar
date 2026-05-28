import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Server, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { MecStudentDrilldown, MecTeacherDrilldown } from "@/components/api-monitor/MecStatusDrilldown";

export default function ApiFederalTab() {
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: syncLogs, isLoading } = useQuery({
    queryKey: ["mec-sync-logs-full", statusFilter],
    queryFn: async () => {
      let query = supabase
        .from("mec_sync_log")
        .select("*")
        .order("started_at", { ascending: false })
        .limit(200);
      if (statusFilter !== "all") query = query.eq("status", statusFilter);
      const { data } = await query;
      return data || [];
    },
  });

  const { data: integrationConfig } = useQuery({
    queryKey: ["mec-integration-config"],
    queryFn: async () => {
      const { data } = await supabase.from("mec_integration_config").select("*").limit(1).maybeSingle();
      return data;
    },
  });

  return (
    <div className="space-y-6">
      {integrationConfig && (
        <Card>
          <CardContent className="py-4 flex flex-wrap gap-4 items-center">
            <Badge variant="outline" className="gap-1">
              <Server className="h-3 w-3" />
              {integrationConfig.environment === "production" ? "Produção" : "Homologação"}
            </Badge>
            <span className="text-sm text-muted-foreground">
              Município: <strong>{integrationConfig.municipality_name}</strong> ({integrationConfig.state_code})
            </span>
            {integrationConfig.last_sync && (
              <span className="text-sm text-muted-foreground">
                Último sync: {format(new Date(integrationConfig.last_sync), "dd/MM/yyyy HH:mm")}
              </span>
            )}
          </CardContent>
        </Card>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MecStudentDrilldown />
        <MecTeacherDrilldown />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Histórico de Sincronizações MEC</CardTitle>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="completed">Sucesso</SelectItem>
              <SelectItem value="failed">Falha</SelectItem>
              <SelectItem value="in_progress">Em andamento</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Ambiente</TableHead>
                    <TableHead>Registros</TableHead>
                    <TableHead>Sucesso</TableHead>
                    <TableHead>Erros</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {syncLogs?.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Nenhuma sincronização encontrada</TableCell></TableRow>
                  ) : syncLogs?.map(log => (
                    <TableRow key={log.id}>
                      <TableCell className="text-sm">{log.started_at ? format(new Date(log.started_at), "dd/MM/yyyy HH:mm") : "—"}</TableCell>
                      <TableCell><Badge variant="outline">{log.sync_type}</Badge></TableCell>
                      <TableCell className="text-sm">{log.environment || "—"}</TableCell>
                      <TableCell className="text-sm font-medium">{log.total_records || 0}</TableCell>
                      <TableCell className="text-sm text-green-600 font-medium">{log.success_count || 0}</TableCell>
                      <TableCell className="text-sm text-destructive font-medium">{log.error_count || 0}</TableCell>
                      <TableCell>
                        <Badge variant={log.status === "completed" ? "default" : log.status === "failed" ? "destructive" : "secondary"}>
                          {log.status === "completed" ? "Sucesso" : log.status === "failed" ? "Falha" : log.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
