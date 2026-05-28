import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { ROLES, MODULES, MODULE_LABELS } from "@/config/userRoles";

interface Props {
  user: any;
  schools: any[];
  onClose: () => void;
  isAdmin: boolean;
  currentUserId: string;
}

export default function UserProfileView({ user, schools, onClose, isAdmin, currentUserId }: Props) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("dados");

  const { data: rolePermissions = [] } = useQuery({
    queryKey: ["role-perms-for-user", user.role],
    queryFn: async () => { const { data } = await supabase.from("role_permissions").select("*").eq("role", user.role); return data || []; },
  });

  const { data: userPerms = [] } = useQuery({
    queryKey: ["user-perms-for-user", user.id],
    queryFn: async () => { const { data } = await supabase.from("user_permissions").select("*").eq("user_id", user.id); return data || []; },
  });

  const { data: loginHistory = [] } = useQuery({
    queryKey: ["login-history", user.id],
    queryFn: async () => { const { data } = await supabase.from("login_history").select("*").eq("user_id", user.id).order("login_at", { ascending: false }).limit(50); return data || []; },
  });

  const savePerm = useMutation({
    mutationFn: async ({ module, field, value }: { module: string; field: string; value: boolean }) => {
      const existing = userPerms.find((p: any) => p.module === module);
      if (existing) {
        const { error } = await supabase.from("user_permissions").update({ [field]: value }).eq("id", existing.id);
        if (error) throw error;
      } else {
        const rolePerm = rolePermissions.find((p: any) => p.module === module);
        const newPerm: any = { user_id: user.id, module, granted_by: currentUserId, can_view: rolePerm?.can_view ?? false, can_create: rolePerm?.can_create ?? false, can_edit: rolePerm?.can_edit ?? false, can_delete: rolePerm?.can_delete ?? false, can_export: rolePerm?.can_export ?? false, [field]: value };
        const { error } = await supabase.from("user_permissions").insert(newPerm);
        if (error) throw error;
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["user-perms-for-user", user.id] }); toast.success("Permissão atualizada"); },
    onError: (e: any) => toast.error(e.message),
  });

  const resetAllPerms = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("user_permissions").delete().eq("user_id", user.id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["user-perms-for-user", user.id] }); toast.success("Permissões restauradas ao padrão"); },
  });

  const getPermValue = (module: string, field: string) => {
    const up = userPerms.find((p: any) => p.module === module);
    if (up) return { value: (up as any)[field] ?? false, custom: true };
    const rp = rolePermissions.find((p: any) => p.module === module);
    return { value: (rp as any)?.[field] ?? false, custom: false };
  };

  const getRoleBadgeLocal = (role: string) => {
    const r = ROLES.find(r => r.value === role);
    return r ? <Badge className={`${r.color} border-0`}>{r.label}</Badge> : <Badge variant="outline">{role}</Badge>;
  };

  return (
    <div className="flex-1 overflow-hidden">
      <div className="flex gap-4 mb-4">
        <div className="text-center space-y-2">
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center text-2xl font-bold text-muted-foreground mx-auto">{user.full_name?.charAt(0)?.toUpperCase()}</div>
          {getRoleBadgeLocal(user.role)}
          <Badge variant={user.is_active ? "default" : "secondary"}>{user.is_active ? "Ativo" : "Inativo"}</Badge>
        </div>
        <div className="flex-1 space-y-1">
          <h3 className="text-lg font-semibold">{user.full_name}</h3>
          <p className="text-sm text-muted-foreground">{user.email}</p>
          <p className="text-sm text-muted-foreground">{user.phone || "Sem telefone"}</p>
          <p className="text-sm text-muted-foreground">Escola: {user.schools?.name || "Todas"}</p>
          <p className="text-xs text-muted-foreground">Membro desde: {new Date(user.created_at).toLocaleDateString("pt-BR")}</p>
        </div>
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full"><TabsTrigger value="dados">Dados</TabsTrigger>{isAdmin && <TabsTrigger value="permissoes">Permissões</TabsTrigger>}{isAdmin && <TabsTrigger value="historico">Histórico</TabsTrigger>}</TabsList>
        <ScrollArea className="h-[400px] mt-4">
          <TabsContent value="dados" className="space-y-3 mt-0">
            <div className="grid grid-cols-2 gap-4">
              <div><label className="text-xs text-muted-foreground">Nome</label><p className="font-medium">{user.full_name}</p></div>
              <div><label className="text-xs text-muted-foreground">E-mail</label><p className="font-medium">{user.email}</p></div>
              <div><label className="text-xs text-muted-foreground">Telefone</label><p className="font-medium">{user.phone || "—"}</p></div>
              <div><label className="text-xs text-muted-foreground">Perfil</label><p>{getRoleBadgeLocal(user.role)}</p></div>
            </div>
          </TabsContent>
          {isAdmin && (
            <TabsContent value="permissoes" className="space-y-3 mt-0">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Perfil padrão: <strong>{ROLES.find(r => r.value === user.role)?.label}</strong></p>
                <Button variant="outline" size="sm" onClick={() => resetAllPerms.mutate()}><RotateCcw className="h-3 w-3 mr-1" /> Restaurar Padrão</Button>
              </div>
              <Table>
                <TableHeader><TableRow><TableHead>Módulo</TableHead><TableHead className="text-center w-20">Ver</TableHead><TableHead className="text-center w-20">Criar</TableHead><TableHead className="text-center w-20">Editar</TableHead><TableHead className="text-center w-20">Excluir</TableHead><TableHead className="text-center w-20">Exportar</TableHead></TableRow></TableHeader>
                <TableBody>
                  {MODULES.map(mod => (
                    <TableRow key={mod}>
                      <TableCell className="font-medium text-sm">{MODULE_LABELS[mod]}</TableCell>
                      {["can_view", "can_create", "can_edit", "can_delete", "can_export"].map(field => {
                        const pv = getPermValue(mod, field);
                        return <TableCell key={field} className="text-center"><Checkbox checked={pv.value} onCheckedChange={(checked) => savePerm.mutate({ module: mod, field, value: !!checked })} className={pv.custom ? "border-yellow-500 ring-1 ring-yellow-300" : ""} /></TableCell>;
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>
          )}
          {isAdmin && (
            <TabsContent value="historico" className="mt-0">
              {loginHistory.length === 0 ? <p className="text-center text-muted-foreground py-8">Nenhum acesso registrado</p> : (
                <Table>
                  <TableHeader><TableRow><TableHead>Data/Hora</TableHead><TableHead>IP</TableHead><TableHead>Resultado</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {loginHistory.map((l: any) => (
                      <TableRow key={l.id}>
                        <TableCell className="text-sm">{new Date(l.login_at).toLocaleString("pt-BR")}</TableCell>
                        <TableCell className="text-sm font-mono">{l.ip_address || "—"}</TableCell>
                        <TableCell><Badge variant={l.success ? "default" : "destructive"}>{l.success ? "Sucesso" : "Falha"}</Badge>{l.failure_reason && <span className="text-xs text-muted-foreground ml-2">{l.failure_reason}</span>}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>
          )}
        </ScrollArea>
      </Tabs>
    </div>
  );
}
