import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { UserCog, Trash2, Plus, Info } from "lucide-react";
import { logAudit } from "@/lib/auditLog";

const MODULES = [
  "alunos", "auditoria", "aulas_remotas", "biblioteca", "busca_ativa",
  "calendario", "cardapio", "comunicados", "configuracoes", "documentos",
  "escolas", "financeiro", "frequencia", "matriculas", "merenda",
  "metas", "notas", "planejamento", "professores", "relatorios",
  "transporte", "turmas", "usuarios", "vagas",
];

const MODULE_LABELS: Record<string, string> = {
  alunos: "Alunos", auditoria: "Auditoria", aulas_remotas: "Aulas Remotas",
  biblioteca: "Biblioteca", busca_ativa: "Busca Ativa", calendario: "Calendário",
  cardapio: "Cardápio", comunicados: "Comunicados", configuracoes: "Configurações",
  documentos: "Documentos", escolas: "Escolas", financeiro: "Financeiro",
  frequencia: "Frequência", matriculas: "Matrículas", merenda: "Merenda",
  metas: "Metas", notas: "Notas", planejamento: "Planejamento",
  professores: "Professores", relatorios: "Relatórios", transporte: "Transporte",
  turmas: "Turmas", usuarios: "Usuários", vagas: "Vagas",
};

const PERM_COLS = ["can_view", "can_create", "can_edit", "can_delete", "can_export"] as const;
const PERM_LABELS: Record<string, string> = {
  can_view: "Ver", can_create: "Criar", can_edit: "Editar", can_delete: "Excluir", can_export: "Exportar",
};

interface UserPerm {
  id: string;
  user_id: string;
  module: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_export: boolean;
}

export default function UserPermissionsTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [newModule, setNewModule] = useState<string>("");

  const { data: users = [] } = useQuery({
    queryKey: ["profiles-for-perms"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, role")
        .eq("is_active", true)
        .order("full_name");
      if (error) throw error;
      return data;
    },
  });

  const { data: userPerms = [], isLoading } = useQuery({
    queryKey: ["user-permissions-admin", selectedUserId],
    queryFn: async () => {
      if (!selectedUserId) return [];
      const { data, error } = await supabase
        .from("user_permissions")
        .select("*")
        .eq("user_id", selectedUserId)
        .order("module");
      if (error) throw error;
      return data as UserPerm[];
    },
    enabled: !!selectedUserId,
  });

  const upsertPerm = useMutation({
    mutationFn: async (perm: Partial<UserPerm> & { user_id: string; module: string }) => {
      const { error } = await supabase.from("user_permissions").upsert(
        { ...perm, granted_by: profile?.id },
        { onConflict: "user_id,module" }
      );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-permissions-admin", selectedUserId] });
    },
  });

  const deletePerm = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("user_permissions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-permissions-admin", selectedUserId] });
      toast.success("Permissão removida");
      logAudit({ action: "DELETE", table_name: "user_permissions", module: "configuracoes" });
    },
  });

  const handleToggle = (perm: UserPerm, col: typeof PERM_COLS[number]) => {
    upsertPerm.mutate({
      id: perm.id,
      user_id: perm.user_id,
      module: perm.module,
      [col]: !perm[col],
    });
    logAudit({
      action: "UPDATE",
      table_name: "user_permissions",
      module: "configuracoes",
      record_id: perm.id,
      new_values: { [col]: !perm[col], module: perm.module },
    });
  };

  const handleAddModule = () => {
    if (!newModule || !selectedUserId) return;
    if (userPerms.some(p => p.module === newModule)) {
      toast.error("Módulo já adicionado para este usuário");
      return;
    }
    upsertPerm.mutate(
      { user_id: selectedUserId, module: newModule, can_view: true, can_create: false, can_edit: false, can_delete: false, can_export: false },
      {
        onSuccess: () => {
          toast.success(`Permissão para ${MODULE_LABELS[newModule] || newModule} adicionada`);
          setNewModule("");
          logAudit({ action: "INSERT", table_name: "user_permissions", module: "configuracoes", new_values: { user_id: selectedUserId, module: newModule } });
        },
      }
    );
  };

  const selectedUser = users.find((u: any) => u.id === selectedUserId);
  const availableModules = MODULES.filter(m => !userPerms.some(p => p.module === m));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserCog className="h-5 w-5" />
          Permissões Individuais por Usuário
        </CardTitle>
        <CardDescription className="flex items-center gap-1">
          <Info className="h-4 w-4" />
          Sobrescreve as permissões do cargo. Apenas módulos adicionados aqui terão efeito customizado.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* User selector */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end">
          <div className="flex-1 w-full">
            <label className="text-sm font-medium mb-1 block">Selecionar Usuário</label>
            <Select value={selectedUserId} onValueChange={v => { setSelectedUserId(v); setNewModule(""); }}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Escolha um usuário..." />
              </SelectTrigger>
              <SelectContent>
                {users.map((u: any) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.full_name} — <span className="text-muted-foreground">{u.email}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {selectedUser && (
            <Badge variant="outline" className="whitespace-nowrap">
              Cargo: {selectedUser.role}
            </Badge>
          )}
        </div>

        {selectedUserId && (
          <>
            {/* Add module */}
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="text-sm font-medium mb-1 block">Adicionar Módulo</label>
                <Select value={newModule} onValueChange={setNewModule}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um módulo..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableModules.map(m => (
                      <SelectItem key={m} value={m}>{MODULE_LABELS[m] || m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleAddModule} disabled={!newModule} size="sm">
                <Plus className="h-4 w-4 mr-1" /> Adicionar
              </Button>
            </div>

            {/* Permissions table */}
            {isLoading ? (
              <p className="text-center text-muted-foreground py-4">Carregando...</p>
            ) : userPerms.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Nenhuma permissão individual configurada. As permissões do cargo serão usadas.
              </p>
            ) : (
              <div className="border rounded-md overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Módulo</TableHead>
                      {PERM_COLS.map(col => (
                        <TableHead key={col} className="text-center w-20">{PERM_LABELS[col]}</TableHead>
                      ))}
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {userPerms.map(perm => (
                      <TableRow key={perm.id}>
                        <TableCell className="font-medium">{MODULE_LABELS[perm.module] || perm.module}</TableCell>
                        {PERM_COLS.map(col => (
                          <TableCell key={col} className="text-center">
                            <Checkbox
                              checked={perm[col]}
                              onCheckedChange={() => handleToggle(perm, col)}
                            />
                          </TableCell>
                        ))}
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => deletePerm.mutate(perm.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
