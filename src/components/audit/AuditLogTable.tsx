import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Search, Eye } from "lucide-react";

const ACTION_LABELS: Record<string, string> = {
  INSERT: "Criação",
  UPDATE: "Edição",
  DELETE: "Exclusão",
};

const ACTION_COLORS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  INSERT: "default",
  UPDATE: "secondary",
  DELETE: "destructive",
};

const TABLE_LABELS: Record<string, string> = {
  expenses: "Despesas",
  budget_programs: "Programas Orçamentários",
};

interface Props {
  logs: any[];
  isLoading: boolean;
}

export default function AuditLogTable({ logs, isLoading }: Props) {
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [detailLog, setDetailLog] = useState<any>(null);

  const filtered = logs.filter(l => {
    if (moduleFilter !== "all" && l.module !== moduleFilter) return false;
    if (actionFilter !== "all" && l.action !== actionFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return (
        (l.user_name || "").toLowerCase().includes(s) ||
        (l.table_name || "").toLowerCase().includes(s) ||
        JSON.stringify(l.new_values || {}).toLowerCase().includes(s) ||
        JSON.stringify(l.old_values || {}).toLowerCase().includes(s)
      );
    }
    return true;
  });

  const modules = [...new Set(logs.map(l => l.module).filter(Boolean))];

  const renderValues = (values: any) => {
    if (!values) return <span className="text-muted-foreground italic">—</span>;
    return (
      <div className="space-y-1 text-xs">
        {Object.entries(values).map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <span className="font-medium text-muted-foreground min-w-[120px]">{k}:</span>
            <span className="break-all">{String(v ?? "—")}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <>
      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por usuário, tabela ou conteúdo..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={moduleFilter} onValueChange={setModuleFilter}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Módulo" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os módulos</SelectItem>
                {modules.map(m => (
                  <SelectItem key={m} value={m!}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="Ação" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as ações</SelectItem>
                <SelectItem value="INSERT">Criação</SelectItem>
                <SelectItem value="UPDATE">Edição</SelectItem>
                <SelectItem value="DELETE">Exclusão</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Log Table */}
      <Card>
        <CardHeader>
          <CardTitle>Registros de Auditoria</CardTitle>
          <CardDescription>{filtered.length} registro(s) encontrado(s)</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">{[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-10" />)}</div>
          ) : filtered.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Nenhum registro de auditoria encontrado.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data/Hora</TableHead>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Tabela</TableHead>
                  <TableHead>Resumo</TableHead>
                  <TableHead className="text-center">Detalhes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(l => {
                  const summary = l.action === "DELETE"
                    ? (l.old_values as any)?.description || (l.old_values as any)?.name || ""
                    : (l.new_values as any)?.description || (l.new_values as any)?.name || "";
                  return (
                    <TableRow key={l.id}>
                      <TableCell className="text-xs whitespace-nowrap">
                        {new Date(l.created_at!).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" })}
                      </TableCell>
                      <TableCell className="text-sm">{l.user_name || "—"}</TableCell>
                      <TableCell>
                        <Badge variant={ACTION_COLORS[l.action] || "outline"}>
                          {ACTION_LABELS[l.action] || l.action}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{TABLE_LABELS[l.table_name] || l.table_name}</TableCell>
                      <TableCell className="text-sm max-w-[200px] truncate">{summary}</TableCell>
                      <TableCell className="text-center">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDetailLog(l)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={!!detailLog} onOpenChange={() => setDetailLog(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Detalhes da Alteração</DialogTitle>
          </DialogHeader>
          {detailLog && (
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-muted-foreground">Data/Hora</p>
                    <p className="font-medium">{new Date(detailLog.created_at).toLocaleString("pt-BR")}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Usuário</p>
                    <p className="font-medium">{detailLog.user_name || "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Ação</p>
                    <Badge variant={ACTION_COLORS[detailLog.action] || "outline"}>
                      {ACTION_LABELS[detailLog.action] || detailLog.action}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Módulo</p>
                    <p className="font-medium">{detailLog.module || "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Tabela</p>
                    <p className="font-medium">{TABLE_LABELS[detailLog.table_name] || detailLog.table_name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">ID do Registro</p>
                    <p className="font-medium text-xs break-all">{detailLog.record_id || "—"}</p>
                  </div>
                </div>

                {detailLog.action === "UPDATE" && detailLog.old_values && (
                  <div>
                    <h4 className="font-semibold text-sm mb-2 text-muted-foreground">Valores Anteriores</h4>
                    <div className="bg-destructive/5 border border-destructive/20 rounded-md p-3">
                      {renderValues(detailLog.old_values)}
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="font-semibold text-sm mb-2 text-muted-foreground">
                    {detailLog.action === "DELETE" ? "Valores Excluídos" : "Valores Novos"}
                  </h4>
                  <div className={`border rounded-md p-3 ${detailLog.action === "DELETE" ? "bg-destructive/5 border-destructive/20" : "bg-primary/5 border-primary/20"}`}>
                    {renderValues(detailLog.action === "DELETE" ? detailLog.old_values : detailLog.new_values)}
                  </div>
                </div>
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
