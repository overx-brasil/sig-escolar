import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { 
  Loader2, BookOpen, Building2, Clock, Users, 
  DoorOpen, ShieldCheck, Fingerprint, LayoutPanelTop
} from "lucide-react";

interface ClassForm {
  school_id: string; name: string; grade: string; education_level: string;
  shift: string; max_students: number; room: string; academic_year: number;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editId: string | null;
  form: ClassForm;
  setForm: (f: ClassForm) => void;
  schools: { id: string; name: string }[];
  saving: boolean;
  onSave: () => void;
}

export default function ClassFormDialog({ open, onOpenChange, editId, form, setForm, schools, saving, onSave }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden border-none bg-white rounded-[2.5rem] shadow-premium max-h-[95vh] flex flex-col scale-100 duration-500">
        <div className="p-8 bg-primary/5 border-b border-primary/10 flex items-center justify-between shrink-0">
           <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-[1.5rem] bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
                 <LayoutPanelTop className="h-8 w-8" />
              </div>
              <div>
                 <DialogTitle className="text-2xl font-black tracking-tighter text-indigo-950 uppercase">
                    {editId ? "Configuração de Turma" : "Instalação de Turma"}
                 </DialogTitle>
                 <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-1 flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5" /> Matriz Acadêmica SIGESCOLAR
                 </p>
              </div>
           </div>
        </div>

        <div className="p-8 space-y-8 overflow-y-auto scrollbar-hide flex-1">
          {/* Unidade Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 px-1">
               <Building2 className="h-4 w-4 text-primary" />
               <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Unidade Escolástica</h4>
            </div>
            
            <div className="relative group">
              <Select value={form.school_id} onValueChange={v => setForm({...form, school_id: v})}>
                <SelectTrigger className="h-14 bg-muted/20 border-primary/5 rounded-2xl font-black text-[11px] uppercase px-6 focus:ring-primary/10 transition-all hover:bg-white text-foreground">
                  <SelectValue placeholder="Selecione a Unidade de Ensino" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                  {schools?.map(s => <SelectItem key={s.id} value={s.id} className="text-xs font-bold">{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Identificação Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 px-1">
               <Fingerprint className="h-4 w-4 text-primary" />
               <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Identificação & Série</h4>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Nome da Turma *</Label>
                <div className="relative group">
                   <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40 group-focus-within:text-primary transition-all" />
                   <Input 
                      value={form.name} 
                      onChange={e => setForm({...form, name: e.target.value})} 
                      className="h-12 pl-11 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs" 
                      placeholder="Ex: 5º ANO A"
                   />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Série / Etapa *</Label>
                <Input 
                    value={form.grade} 
                    onChange={e => setForm({...form, grade: e.target.value})} 
                    className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs" 
                    placeholder="Ex: 5º ANO"
                 />
              </div>
            </div>
          </div>

          {/* Nível & Turno Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 px-1">
               <Clock className="h-4 w-4 text-primary" />
               <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Ciclo & Turno</h4>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Nível de Ensino *</Label>
                <Select value={form.education_level} onValueChange={v => setForm({...form, education_level: v})}>
                  <SelectTrigger className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs uppercase px-4">
                    <SelectValue placeholder="Selecione o Nível" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                    {["Creche","Pré-escola","Fund. 1","Fund. 2","EJA"].map(l => (
                       <SelectItem key={l} value={l} className="text-xs font-bold uppercase tracking-tight">{l}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Turno Letivo *</Label>
                <Select value={form.shift} onValueChange={v => setForm({...form, shift: v})}>
                  <SelectTrigger className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs uppercase px-4">
                    <SelectValue placeholder="Selecione o Turno" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                    {["Matutino","Vespertino","Noturno","Integral"].map(s => (
                       <SelectItem key={s} value={s} className="text-xs font-bold">{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Infraestrutura Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 px-1">
               <DoorOpen className="h-4 w-4 text-primary" />
               <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Infraestrutura & Vagas</h4>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Sala Física</Label>
                <Input value={form.room} onChange={e => setForm({...form, room: e.target.value})} className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Lotação Máxima</Label>
                <div className="relative group">
                   <Users className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40 group-focus-within:text-primary transition-all" />
                   <Input 
                      type="number" 
                      value={form.max_students} 
                      onChange={e => setForm({...form, max_students: Number(e.target.value)})} 
                      className="h-12 pl-11 bg-muted/20 border-primary/5 rounded-2xl font-black text-xs" 
                   />
                </div>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="p-8 bg-muted/5 border-t border-primary/5 flex gap-4 shrink-0">
          <Button 
             variant="ghost" 
             onClick={() => onOpenChange(false)} 
             className="flex-1 h-14 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white transition-all border border-transparent hover:border-primary/5"
          >
             Cancelar
          </Button>
          <Button 
             onClick={onSave} 
             disabled={saving} 
             className="flex-[2] h-14 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium hover:shadow-xl transition-all duration-300 group"
          >
            {saving ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : <ShieldCheck className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />} 
            Salvar Registro
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
