import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  CheckCircle, AlertTriangle, ShieldCheck, 
  UserCircle, Mail, Phone, Lock, Sparkles, Zap, Fingerprint
} from "lucide-react";
import { ROLES, ROLE_DESCRIPTIONS } from "@/config/userRoles";
import { cn } from "@/lib/utils";

interface UserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: { full_name: string; email: string; phone: string; role: string; school_id: string; is_active: boolean; password?: string };
  setForm: (fn: (prev: any) => any) => void;
  editingUser: any;
  schools: any[];
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
}

export default function UserFormDialog({
  open, onOpenChange, form, setForm, editingUser, schools, saving, onSave, onCancel,
}: UserFormDialogProps) {
  const [existingDirector, setExistingDirector] = useState<string | null>(null);

  useEffect(() => {
    if (form.role !== "diretor" || !form.school_id) {
      setExistingDirector(null);
      return;
    }
    const check = async () => {
      let query = supabase.from("profiles").select("full_name").eq("school_id", form.school_id).eq("role", "diretor").eq("is_active", true);
      if (editingUser) query = query.neq("id", editingUser.id);
      const { data } = await query;
      setExistingDirector(data && data.length > 0 ? data[0].full_name : null);
    };
    check();
  }, [form.role, form.school_id, editingUser]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden border-none bg-white rounded-[2.5rem] shadow-premium max-h-[95vh] flex flex-col scale-100 duration-500">
        <div className="p-8 bg-primary/5 border-b border-primary/10 flex items-center justify-between shrink-0">
           <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-[1.5rem] bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
                 <ShieldCheck className="h-8 w-8" />
              </div>
              <div>
                 <DialogTitle className="text-2xl font-black tracking-tighter text-indigo-950 uppercase">
                    {editingUser ? "Atualizar Outorga" : "Outorga de Acesso"}
                 </DialogTitle>
                 <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-1 flex items-center gap-2">
                    <Fingerprint className="h-3.5 w-3.5" /> Identidade Federada SIGESCOLAR
                 </p>
              </div>
           </div>
        </div>

        <div className="p-10 space-y-8 overflow-y-auto scrollbar-hide flex-1">
           <div className="space-y-6">
              <div className="flex items-center gap-3 px-1">
                 <UserCircle className="h-4 w-4 text-primary" />
                 <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Perfil de Identidade</h4>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                   <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Nome Completo *</label>
                   <Input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} className="h-14 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs" placeholder="Nome completo do operador" />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">E-mail Institucional *</label>
                     <div className="relative group">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40 group-focus-within:text-primary transition-all" />
                        <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="h-12 pl-11 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs" disabled={!!editingUser} placeholder="exemplo@educacao.gov.br" />
                     </div>
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Telefone / WhatsApp</label>
                     <div className="relative group">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40 group-focus-within:text-primary transition-all" />
                        <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="h-12 pl-11 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs" placeholder="(00) 00000-0000" />
                     </div>
                  </div>
                </div>

                {!editingUser && (
                  <div className="space-y-2 pt-2">
                    <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Senha de Acesso (Opcional)</label>
                    <div className="relative group">
                       <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40 group-focus-within:text-primary transition-all" />
                       <Input 
                         type="text" 
                         value={form.password || ""} 
                         onChange={e => setForm(f => ({ ...f, password: e.target.value }))} 
                         className="h-12 pl-11 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs"
                         placeholder="Deixe em branco para gerar automaticamente"
                       />
                    </div>
                    <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-tight mt-1 opacity-60">Protocolo de segurança exige troca no primeiro acesso.</p>
                  </div>
                )}
              </div>
           </div>

           <div className="space-y-6">
              <div className="flex items-center gap-3 px-1">
                 <ShieldCheck className="h-4 w-4 text-primary" />
                 <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Atribuições & Privilégios</h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Nível de Permissão *</label>
                  <Select value={form.role} onValueChange={v => setForm(f => ({ ...f, role: v }))}>
                    <SelectTrigger className="h-14 bg-muted/20 border-primary/5 rounded-2xl font-black text-[10px] uppercase tracking-widest px-4"><SelectValue /></SelectTrigger>
                    <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                      {ROLES.map(r => <SelectItem key={r.value} value={r.value} className="text-xs font-bold uppercase">{r.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {form.role && <p className="text-[9px] font-bold text-primary/60 uppercase tracking-widest mt-1 italic">{ROLE_DESCRIPTIONS[form.role]}</p>}
                </div>

                {form.role !== "secretaria_educacao" && (
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Jurisdição / Unidade *</label>
                    <Select value={form.school_id} onValueChange={v => setForm(f => ({ ...f, school_id: v }))}>
                      <SelectTrigger className="h-14 bg-muted/20 border-primary/5 rounded-2xl font-black text-[10px] uppercase tracking-widest px-4">
                        <SelectValue placeholder="Selecione a unidade" />
                      </SelectTrigger>
                      <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                        {schools.map((s: any) => <SelectItem key={s.id} value={s.id} className="text-xs font-bold uppercase">{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {form.role === "secretaria_educacao" && (
                <div className="p-4 rounded-2xl bg-indigo-500/5 border border-indigo-500/10 flex items-center gap-3">
                   <Sparkles className="h-5 w-5 text-indigo-600" />
                   <p className="text-[11px] font-black text-indigo-900 uppercase tracking-tight">Acesso Global: Esta identidade possui jurisdição sobre toda a rede municipal.</p>
                </div>
              )}

              {form.role === "diretor" && (
                <div className={cn("p-4 rounded-2xl border flex items-center gap-3 transition-all", 
                   existingDirector ? "bg-amber-500/5 border-amber-500/10 text-amber-600" : "bg-emerald-500/5 border-emerald-500/10 text-emerald-600")}>
                   {existingDirector ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle className="h-5 w-5" />}
                   <p className="text-[11px] font-black uppercase tracking-tight">
                      {existingDirector 
                         ? `Conflito: A unidade já possui o Diretor ${existingDirector} ativo.` 
                         : "Diretriz FUNDEB: Apenas uma outorga de diretor permitida por unidade."}
                   </p>
                </div>
              )}
           </div>
        </div>

        <DialogFooter className="p-8 bg-muted/5 border-t border-primary/5 flex gap-4 shrink-0">
          <Button variant="ghost" onClick={onCancel} className="flex-1 h-14 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-rose-600 transition-all">Cancelar</Button>
          <Button 
             onClick={onSave} 
             disabled={saving || (form.role === "diretor" && !!existingDirector)}
             className="flex-[2] h-14 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium hover:shadow-xl transition-all duration-300 group"
          >
            {saving ? <Zap className="h-5 w-5 animate-spin mr-2" /> : <ShieldCheck className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />}
            {editingUser ? "Atualizar Outorga" : "Homologar Acesso"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
