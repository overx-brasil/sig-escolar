import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { logAudit } from "@/lib/auditLog";
import { 
  Shield, ShieldCheck, ShieldAlert, Zap, 
  Lock, LayoutGrid, Key
} from "lucide-react";
import { ROLES, ROLE_DESCRIPTIONS, MODULES, MODULE_LABELS } from "@/config/userRoles";
import { cn } from "@/lib/utils";

export default function RolePermissionsManager() {
  const queryClient = useQueryClient();
  const [selectedRole, setSelectedRole] = useState(ROLES[0].value);

  const { data: allRolePermissions = [], isLoading } = useQuery({
    queryKey: ["all-role-permissions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("role_permissions").select("*").order("role").order("module");
      if (error) throw error;
      return data || [];
    },
  });

  const updatePermission = useMutation({
    mutationFn: async ({ id, field, value }: { id: string; field: string; value: boolean }) => {
      const { error } = await supabase.from("role_permissions").update({ [field]: value }).eq("id", id);
      if (error) throw error;
      await logAudit({ action: "UPDATE_ROLE_PERMISSION", table_name: "role_permissions", record_id: id, module: "usuarios", new_values: { field, value } });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["all-role-permissions"] }); toast.success("Matriz de privilégios atualizada!"); },
    onError: (e: any) => toast.error(e.message),
  });

  const rolePerms = allRolePermissions.filter((p: any) => p.role === selectedRole);
  const getPermForModule = (mod: string) => rolePerms.find((p: any) => p.module === mod);

  const BINDING_RULES = [
    { role: "Secretaria de Educação", rule: "Jurisdição Global: Gestão direta sobre toda a rede municipal.", color: "text-indigo-600 bg-indigo-500/5", icon: Globe },
    { role: "Presidente CME", rule: "Acesso Consultivo: Visualização global para fins de fiscalização técnica.", color: "text-indigo-600 bg-indigo-500/5", icon: LayoutGrid },
    { role: "Diretor", rule: "Lotação Exclusiva: Vínculo único com 1 unidade escolar.", color: "text-amber-600 bg-amber-500/5", icon: Building2 },
    { role: "Demais perfis", rule: "Vínculo Obrigatório: Vínculo único para fins de auditoria.", color: "text-muted-foreground bg-muted/20", icon: Key },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Role Selection Lucid Art */}
      <div className="bg-white/50 backdrop-blur-xl p-8 rounded-[2.5rem] border border-primary/5 shadow-premium space-y-6">
         <div className="flex items-center gap-3 px-1">
            <Lock className="h-4 w-4 text-primary" />
            <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Seleção de Perfil Funcional</h4>
         </div>
         
         <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {ROLES.map(r => (
               <button 
                  key={r.value} 
                  onClick={() => setSelectedRole(r.value)}
                  className={cn("p-4 rounded-2xl border transition-all text-left flex flex-col gap-2 group", 
                     selectedRole === r.value 
                        ? "bg-primary border-primary text-white shadow-lg shadow-primary/20 -translate-y-1" 
                        : "bg-white/60 border-primary/5 text-indigo-950 hover:bg-white hover:border-primary/20")}
               >
                  <span className="text-[10px] font-black uppercase tracking-widest leading-none">{r.label}</span>
                  <span className={cn("text-[9px] font-medium line-clamp-1 opacity-60", 
                     selectedRole === r.value ? "text-white" : "text-muted-foreground")}>{ROLE_DESCRIPTIONS[r.value]}</span>
               </button>
            ))}
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
         {/* Permissions Matrix Lucid Art */}
         <Card className="lg:col-span-8 border-primary/5 shadow-premium overflow-hidden bg-white/70 backdrop-blur-md rounded-[2.5rem]">
            <Table>
               <TableHeader>
                  <TableRow className="bg-primary/[0.02] border-b border-primary/5">
                     <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px]">Módulo Integrado</TableHead>
                     <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] text-center">Ver</TableHead>
                     <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] text-center">Criar</TableHead>
                     <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] text-center">Editar</TableHead>
                     <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] text-center">Delt</TableHead>
                     <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] text-center">Exp</TableHead>
                  </TableRow>
               </TableHeader>
               <TableBody>
                  {isLoading ? (
                     <TableRow><TableCell colSpan={6} className="p-12 text-center text-xs font-bold text-muted-foreground animate-pulse uppercase tracking-widest">Sincronizando Matriz...</TableCell></TableRow>
                  ) : (
                     MODULES.map(mod => {
                        const perm = getPermForModule(mod);
                        return (
                           <TableRow key={mod} className="group border-b border-primary/5 hover:bg-primary/[0.03] transition-all">
                              <TableCell className="p-6">
                                 <span className="text-xs font-black text-indigo-950 uppercase tracking-tight">{MODULE_LABELS[mod] || mod}</span>
                              </TableCell>
                              {["can_view", "can_create", "can_edit", "can_delete", "can_export"].map(field => (
                                 <TableCell key={field} className="p-6 text-center">
                                    {perm ? (
                                       <Checkbox 
                                          checked={(perm as any)[field] ?? false} 
                                          onCheckedChange={(checked) => updatePermission.mutate({ id: perm.id, field, value: !!checked })}
                                          className="data-[state=checked]:bg-primary data-[state=checked]:border-primary w-5 h-5 rounded-md"
                                       />
                                    ) : <span className="text-[10px] font-black text-primary/10 tracking-widest">N/A</span>}
                                 </TableCell>
                              ))}
                           </TableRow>
                        );
                     })
                  )}
               </TableBody>
            </Table>
         </Card>

         {/* Rules & Insights Lucid Art */}
         <div className="lg:col-span-4 space-y-8">
            <Card className="border-primary/5 shadow-premium p-8 bg-white/70 backdrop-blur-md rounded-[2.5rem] relative overflow-hidden group">
               <h3 className="text-sm font-black text-indigo-950 uppercase tracking-widest flex items-center gap-2 mb-6">
                  <ShieldAlert className="h-4 w-4 text-primary" /> Regras de Vínculo
               </h3>
               <div className="space-y-4">
                  {BINDING_RULES.map((r, i) => (
                     <div key={i} className={cn("p-4 rounded-2xl border border-transparent shadow-sm flex gap-4 items-start transition-all hover:bg-white", r.color)}>
                        <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center shadow-sm shrink-0">
                           <ShieldCheck className="h-4 w-4 opacity-40" />
                        </div>
                        <div className="space-y-1">
                           <p className="text-[10px] font-black uppercase tracking-widest">{r.role}</p>
                           <p className="text-[10px] font-bold leading-relaxed opacity-80 italic">{r.rule}</p>
                        </div>
                     </div>
                  ))}
               </div>
               <div className="absolute -right-6 -bottom-6 opacity-[0.02] group-hover:scale-110 transition-transform">
                  <Shield className="h-32 w-32" />
               </div>
            </Card>

            <div className="p-8 rounded-[2.5rem] bg-emerald-500/10 border border-emerald-500/20 flex flex-col gap-4 text-emerald-900 shadow-sm">
               <div className="flex items-center gap-3">
                  <Zap className="h-5 w-5 text-emerald-600 animate-sparkle" />
                  <p className="text-xs font-black uppercase tracking-widest leading-none">Proteção Ativa</p>
               </div>
               <p className="text-[10px] font-bold leading-relaxed italic opacity-80">
                  Devido à **Sincronia Quântica**, as alterações na matriz de privilégios são replicadas em tempo real para todos os operadores homologados sob este perfil. Não é necessário realizar logout para a propagação de novas permissões.
               </p>
            </div>
         </div>
      </div>
    </div>
  );
}

// Missing imports in previous view but probably needed for my code if they are icons
import { Globe, Building2 } from "lucide-react";
