import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Download, Eye, Pencil, Ban, Check, 
  KeyRound, FileText, Users, Search, Building2, UserCircle } from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";
import { ROLES, getRoleBadge as getRoleBadgeConfig } from "@/config/userRoles";
import { cn } from "@/lib/utils";

function getRoleBadge(role: string) {
  const info = getRoleBadgeConfig(role);
  return info.found
    ? <Badge className={`${info.color} border-0 rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase tracking-widest leading-none`}>{info.label}</Badge>
    : <Badge variant="outline" className="rounded-full px-2 py-0 h-5 text-[9px] font-black uppercase tracking-widest leading-none">{role}</Badge>;
}

interface UserListTabProps {
  profiles: any[];
  filtered: any[];
  search: string;
  setSearch: (v: string) => void;
  roleFilter: string;
  setRoleFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  schoolFilter: string;
  setSchoolFilter: (v: string) => void;
  schools: any[];
  isSecretaria: boolean;
  canManageUsers: boolean;
  resettingUserId: string | null;
  onNewUser: () => void;
  onViewUser: (user: any) => void;
  onEditUser: (user: any) => void;
  onResetPassword: (user: any) => void;
  onToggleStatus: (user: any) => void;
}

export default function UserListTab({
  profiles, filtered, search, setSearch, roleFilter, setRoleFilter,
  statusFilter, setStatusFilter, schoolFilter, setSchoolFilter,
  schools, isSecretaria, canManageUsers, resettingUserId,
  onNewUser, onViewUser, onEditUser, onResetPassword, onToggleStatus,
}: UserListTabProps) {
  const activeCount = profiles.filter((p: any) => p.is_active).length;
  const inactiveCount = profiles.filter((p: any) => !p.is_active).length;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* KPI Stats Lucid Art */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="p-6 rounded-[2.5rem] bg-white/70 backdrop-blur-md border border-primary/5 shadow-premium flex items-center gap-4 group hover:bg-white transition-all">
            <div className="w-12 h-12 rounded-[1.5rem] bg-primary/5 flex items-center justify-center text-primary group-hover:rotate-6 transition-transform">
               <Users className="h-6 w-6" />
            </div>
            <div>
               <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Total Geral</p>
               <p className="text-xl font-black text-foreground tracking-tighter">{profiles.length} Identidades</p>
            </div>
         </div>
         <div className="p-6 rounded-[2.5rem] bg-white/70 backdrop-blur-md border border-emerald-500/10 shadow-premium flex items-center gap-4 group hover:bg-white transition-all">
            <div className="w-12 h-12 rounded-[1.5rem] bg-emerald-500/5 flex items-center justify-center text-emerald-600 group-hover:rotate-6 transition-transform">
               <Check className="h-6 w-6" />
            </div>
            <div>
               <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Ativos em Rede</p>
               <p className="text-xl font-black text-emerald-900 tracking-tighter">{activeCount} Homologados</p>
            </div>
         </div>
         <div className="p-6 rounded-[2.5rem] bg-white/70 backdrop-blur-md border border-rose-500/10 shadow-premium flex items-center gap-4 group hover:bg-white transition-all">
            <div className="w-12 h-12 rounded-[1.5rem] bg-rose-500/5 flex items-center justify-center text-rose-600 group-hover:rotate-6 transition-transform">
               <Ban className="h-6 w-6" />
            </div>
            <div>
               <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Acessos Revogados</p>
               <p className="text-xl font-black text-rose-900 tracking-tighter">{inactiveCount} Inativos</p>
            </div>
         </div>
      </div>

      {/* Filter & Action Toolbelt Lucid Art */}
      <div className="bg-white/50 backdrop-blur-xl p-6 rounded-[2.5rem] border border-primary/5 shadow-premium space-y-6">
         <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1 relative group">
               <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/40 group-focus-within:text-primary transition-all" />
               <Input 
                  placeholder="Localizar por nome ou e-mail institucional..." 
                  value={search} 
                  onChange={e => setSearch(e.target.value)} 
                  className="h-14 pl-14 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-2xl font-bold text-xs transition-all hover:bg-white" 
               />
            </div>
            <div className="flex items-center gap-2">
               <Button onClick={() => exportToCsv("usuarios.csv", ["Nome", "E-mail", "Perfil", "Escola", "Status"], filtered.map((p: any) => [p.full_name, p.email, ROLES.find(r => r.value === p.role)?.label || p.role, p.schools?.name || "—", p.is_active ? "Ativo" : "Inativo"]))} variant="ghost" className="h-14 bg-white/60 border border-primary/5 rounded-2xl px-6 text-[10px] font-black uppercase tracking-widest hover:bg-white transition-all text-primary/40 flex gap-2">
                  <Download className="h-4 w-4" /> CSV
               </Button>
               <Button onClick={() => exportToPdf({ title: "Relatório de Governança", headers: ["Nome", "E-mail", "Perfil", "Escola", "Status"], rows: filtered.map((p: any) => [p.full_name, p.email, ROLES.find(r => r.value === p.role)?.label || p.role, p.schools?.name || "—", p.is_active ? "Ativo" : "Inativo"]), filename: "governança.pdf" })} variant="ghost" className="h-14 bg-white/60 border border-primary/5 rounded-2xl px-6 text-[10px] font-black uppercase tracking-widest hover:bg-white transition-all text-primary/40 flex gap-2">
                  <FileText className="h-4 w-4" /> PDF
               </Button>
            </div>
         </div>
         
         <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Select value={roleFilter} onValueChange={setRoleFilter}>
               <SelectTrigger className="h-12 bg-white/60 border-primary/5 rounded-2xl px-5 text-[10px] font-black uppercase tracking-widest shadow-sm">
                  <SelectValue placeholder="Perfil" />
               </SelectTrigger>
               <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                  <SelectItem value="all" className="text-xs font-bold uppercase">Todos os Perfis</SelectItem>
                  {ROLES.map(r => <SelectItem key={r.value} value={r.value} className="text-xs font-bold uppercase">{r.label}</SelectItem>)}
               </SelectContent>
            </Select>

            {isSecretaria && (
               <Select value={schoolFilter} onValueChange={setSchoolFilter}>
                  <SelectTrigger className="h-12 bg-white/60 border-primary/5 rounded-2xl px-5 text-[10px] font-black uppercase tracking-widest shadow-sm">
                     <SelectValue placeholder="Unidade Escolar" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                     <SelectItem value="all" className="text-xs font-bold uppercase">Todas as Escolas</SelectItem>
                     {schools.map((s: any) => <SelectItem key={s.id} value={s.id} className="text-xs font-bold uppercase">{s.name}</SelectItem>)}
                  </SelectContent>
               </Select>
            )}

            <Select value={statusFilter} onValueChange={setStatusFilter}>
               <SelectTrigger className="h-12 bg-white/60 border-primary/5 rounded-2xl px-5 text-[10px] font-black uppercase tracking-widest shadow-sm">
                  <SelectValue placeholder="Status de Acesso" />
               </SelectTrigger>
               <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                  <SelectItem value="all" className="text-xs font-bold uppercase">Todos os Status</SelectItem>
                  <SelectItem value="active" className="text-xs font-bold uppercase">Acesso Ativo</SelectItem>
                  <SelectItem value="inactive" className="text-xs font-bold uppercase">Acesso Bloqueado</SelectItem>
               </SelectContent>
            </Select>
            
            <div className="flex items-center justify-end">
               <Badge className="bg-primary/5 text-primary border-none rounded-full px-3 h-6 text-[10px] font-black uppercase tracking-widest">
                  {filtered.length} LOCALIZADOS
               </Badge>
            </div>
         </div>
      </div>

      {/* Identidades Table Lucid Art */}
      <Card className="border-primary/5 shadow-premium overflow-hidden bg-white/70 backdrop-blur-md rounded-[2.5rem]">
         <Table>
            <TableHeader>
               <TableRow className="bg-primary/[0.02] border-b border-primary/5">
                  <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px]">Identidade / E-mail</TableHead>
                  <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px]">Perfil de Acesso</TableHead>
                  <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px]">Unidade Vinculada</TableHead>
                  <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] text-center">Status</TableHead>
                  <TableHead className="p-6 text-muted-foreground uppercase tracking-widest font-black text-[10px] text-right">Controle</TableHead>
               </TableRow>
            </TableHeader>
            <TableBody>
               {filtered.map((p: any) => (
                  <TableRow key={p.id} className="group border-b border-primary/5 hover:bg-primary/[0.03] transition-all cursor-pointer">
                     <TableCell className="p-6">
                        <div className="flex items-center gap-4">
                           <div className="w-12 h-12 rounded-[1.2rem] bg-white flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all shadow-sm border border-primary/5 group-hover:rotate-6">
                              <UserCircle className="h-6 w-6" />
                           </div>
                           <div className="flex flex-col">
                              <span className="text-sm font-black text-foreground tracking-tighter group-hover:text-primary transition-colors uppercase">{p.full_name}</span>
                              <span className="text-[10px] text-muted-foreground/60 font-bold lowercase tracking-tight">{p.email}</span>
                           </div>
                        </div>
                     </TableCell>
                     <TableCell className="p-6">
                        {getRoleBadge(p.role)}
                     </TableCell>
                     <TableCell className="p-6">
                        <div className="flex items-center gap-2 text-muted-foreground font-black text-[10px] uppercase tracking-tight">
                           <Building2 className="h-3.5 w-3.5 opacity-40" />
                           {p.schools?.name || "REDE MUNICIPAL"}
                        </div>
                     </TableCell>
                     <TableCell className="p-6 text-center">
                        <Badge className={cn("rounded-full px-3 py-0.5 h-6 text-[10px] font-black uppercase tracking-tighter border-none shadow-sm", 
                           p.is_active ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600")}>
                           {p.is_active ? "ATIVO" : "BLOQUEADO"}
                        </Badge>
                     </TableCell>
                     <TableCell className="p-6 text-right">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all duration-300">
                           <Button variant="ghost" size="icon" onClick={() => onViewUser(p)} className="h-10 w-10 hover:bg-primary/10 hover:text-primary rounded-xl transition-all" title="Ver Perfil">
                              <Eye className="h-4 w-4" />
                           </Button>
                           <Button variant="ghost" size="icon" onClick={() => onEditUser(p)} className="h-10 w-10 hover:bg-indigo-500/10 hover:text-indigo-600 rounded-xl transition-all" title="Editar Outorga">
                              <Pencil className="h-4 w-4" />
                           </Button>
                           <Button variant="ghost" size="icon" 
                              onClick={() => onResetPassword(p)}
                              disabled={resettingUserId === p.id}
                              className="h-10 w-10 hover:bg-amber-500/10 hover:text-amber-600 rounded-xl transition-all" 
                              title="Resetar Credenciais">
                              <KeyRound className="h-4 w-4" />
                           </Button>
                           <Button variant="ghost" size="icon" 
                              onClick={() => onToggleStatus(p)}
                              className={cn("h-10 w-10 rounded-xl transition-all", 
                                 p.is_active ? "hover:bg-rose-500/10 hover:text-rose-600 text-rose-300" : "hover:bg-emerald-500/10 hover:text-emerald-600 text-emerald-300")}
                              title={p.is_active ? "Bloquear Acesso" : "Homologar Acesso"}>
                              {p.is_active ? <Ban className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                           </Button>
                        </div>
                     </TableCell>
                  </TableRow>
               ))}
               {filtered.length === 0 && (
                  <TableRow>
                     <TableCell colSpan={5} className="text-center py-24">
                        <div className="flex flex-col items-center gap-4 opacity-30">
                           <Users className="h-12 w-12" />
                           <p className="font-black text-xs uppercase tracking-widest">Nenhuma identidade localizada</p>
                        </div>
                     </TableCell>
                  </TableRow>
               )}
            </TableBody>
         </Table>
      </Card>
    </div>
  );
}
