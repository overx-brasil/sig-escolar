import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import QueryStateHandler from "@/components/QueryStateHandler";
import { exportToCsv } from "@/lib/exportCsv";
import { Download, Plus } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";

const MODULES = [
  "Aulas Remotas",
  "Biblioteca Digital",
  "Avaliações Online",
  "Comunicados",
  "Portal do Responsável",
  "Matrícula Online",
  "Agente IA",
];

const ACTION_TYPES = [
  "Acesso à plataforma",
  "Publicação de conteúdo",
  "Compartilhamento de dados",
  "Interação em chat",
  "Download de material",
  "Cadastro de conta",
];

const METHODS = [
  "Declaração do responsável",
  "Validação por CPF",
  "Confirmação de matrícula",
  "Consentimento parental digital",
];

const RESULTS = ["aprovado", "contestado", "pendente"];

const RESULT_LABELS: Record<string, string> = {
  aprovado: "Aprovado",
  contestado: "Contestado",
  pendente: "Pendente",
};

export default function EcaAgeVerificationLog() {
  const queryClient = useQueryClient();
  const [moduleFilter, setModuleFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newRecord, setNewRecord] = useState({
    module_name: "",
    action_type: "",
    method_used: "",
    result: "",
  });

  const { data: items = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["eca-age-verification-log"],
    queryFn: async () => {
      const { data, error } = await supabase.from("eca_age_verification_log").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const insertMutation = useMutation({
    mutationFn: async (record: typeof newRecord) => {
      const { error } = await supabase.from("eca_age_verification_log").insert(record);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Verificação registrada com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["eca-age-verification-log"] });
      setDialogOpen(false);
      setNewRecord({ module_name: "", action_type: "", method_used: "", result: "" });
    },
    onError: () => toast.error("Erro ao registrar verificação."),
  });

  const filtered = items.filter(i => {
    if (moduleFilter !== "all" && i.module_name !== moduleFilter) return false;
    if (actionFilter !== "all" && i.action_type !== actionFilter) return false;
    return true;
  });

  const handleExportCsv = () => {
    exportToCsv("eca_age_verification_log.csv",
      ["Data", "Módulo", "Ação", "Método", "Resultado"],
      filtered.map(i => [
        i.created_at ? format(new Date(i.created_at), "dd/MM/yyyy HH:mm") : "",
        i.module_name, i.action_type, i.method_used, i.result
      ])
    );
  };

  const canSave = newRecord.module_name && newRecord.action_type && newRecord.method_used && newRecord.result;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{items.length}</p><p className="text-sm text-muted-foreground">Total de Verificações</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{[...new Set(items.map(i => i.method_used))].length}</p><p className="text-sm text-muted-foreground">Métodos Utilizados</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{items.filter(i => i.result === "contestado").length}</p><p className="text-sm text-muted-foreground">Contestações</p></CardContent></Card>
      </div>

      <div className="flex flex-wrap gap-3 items-end">
        <div>
          <p className="text-xs text-muted-foreground mb-1">Módulo</p>
          <Select value={moduleFilter} onValueChange={setModuleFilter}>
            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {MODULES.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <p className="text-xs text-muted-foreground mb-1">Tipo de Ação</p>
          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {ACTION_TYPES.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" size="sm" onClick={handleExportCsv}><Download className="h-4 w-4 mr-1" />Exportar CSV</Button>
        <Button size="sm" onClick={() => setDialogOpen(true)}><Plus className="h-4 w-4 mr-1" />Registrar Verificação</Button>
      </div>

      <QueryStateHandler isLoading={isLoading} isError={isError} error={error} onRetry={() => refetch()} isEmpty={filtered.length === 0} emptyMessage="Nenhum registro de aferição encontrado">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Módulo</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Método</TableHead>
                  <TableHead>Resultado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(item => (
                  <TableRow key={item.id}>
                    <TableCell className="text-xs">{item.created_at ? format(new Date(item.created_at), "dd/MM/yyyy HH:mm") : "—"}</TableCell>
                    <TableCell>{item.module_name}</TableCell>
                    <TableCell>{item.action_type}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{item.method_used}</Badge></TableCell>
                    <TableCell>
                      <Badge variant={item.result === "aprovado" ? "default" : item.result === "contestado" ? "destructive" : "secondary"} className="text-xs">
                        {item.result}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </QueryStateHandler>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar Verificação de Idade</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium mb-1">Módulo</p>
              <Select value={newRecord.module_name} onValueChange={v => setNewRecord(r => ({ ...r, module_name: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione o módulo" /></SelectTrigger>
                <SelectContent>
                  {MODULES.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <p className="text-sm font-medium mb-1">Tipo de Ação</p>
              <Select value={newRecord.action_type} onValueChange={v => setNewRecord(r => ({ ...r, action_type: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione a ação" /></SelectTrigger>
                <SelectContent>
                  {ACTION_TYPES.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <p className="text-sm font-medium mb-1">Método de Verificação</p>
              <Select value={newRecord.method_used} onValueChange={v => setNewRecord(r => ({ ...r, method_used: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione o método" /></SelectTrigger>
                <SelectContent>
                  {METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <p className="text-sm font-medium mb-1">Resultado</p>
              <Select value={newRecord.result} onValueChange={v => setNewRecord(r => ({ ...r, result: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione o resultado" /></SelectTrigger>
                <SelectContent>
                  {RESULTS.map(r => <SelectItem key={r} value={r}>{RESULT_LABELS[r]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={() => insertMutation.mutate(newRecord)} disabled={!canSave || insertMutation.isPending}>
              {insertMutation.isPending ? "Salvando..." : "Salvar Verificação"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
