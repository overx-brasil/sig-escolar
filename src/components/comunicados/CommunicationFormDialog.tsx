import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Plus, EyeOff, Send, Megaphone, ShieldCheck, Target, Zap, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const ROLE_LABELS: Record<string, string> = {
  secretaria_educacao: "Secretaria de Educação", diretor: "Diretor", secretario_escolar: "Secretário Escolar",
  professor: "Professor", pai_responsavel: "Pai/Responsável", monitor: "Monitor", contador: "Contador", bibliotecario: "Bibliotecário",
};

interface CommunicationFormDialogProps {
  schools: { id: string; name: string }[];
  onSubmit: (data: CommunicationFormData) => void;
  isPending: boolean;
  trigger?: React.ReactNode;
}

export interface CommunicationFormData {
  title: string;
  message: string;
  priority: string;
  schoolId: string;
  targetRoles: string[];
  requiresConfirmation: boolean;
  hideContent: boolean;
  contentPreview: string;
}

export default function CommunicationFormDialog({ schools, onSubmit, isPending, trigger }: CommunicationFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState("normal");
  const [schoolId, setSchoolId] = useState("all");
  const [targetRoles, setTargetRoles] = useState<string[]>([]);
  const [requiresConfirmation, setRequiresConfirmation] = useState(false);
  const [hideContent, setHideContent] = useState(false);
  const [contentPreview, setContentPreview] = useState("");

  const toggleRole = (role: string) =>
    setTargetRoles(prev => prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]);

  const resetForm = () => {
    setTitle(""); setMessage(""); setPriority("normal"); setSchoolId("all");
    setTargetRoles([]); setRequiresConfirmation(false); setHideContent(false); setContentPreview("");
  };

  const handleSubmit = () => {
    onSubmit({ title, message, priority, schoolId, targetRoles, requiresConfirmation, hideContent, contentPreview });
    resetForm();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="h-12 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-100 transition-all active:scale-95 gap-2">
            <Plus className="h-4 w-4" /> Novo Comunicado
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-white/90 backdrop-blur-2xl border-none shadow-premium rounded-[3rem] p-0 overflow-hidden">
        <div className="bg-primary p-10 text-white relative overflow-hidden">
           <div className="relative z-10 space-y-2">
              <Badge className="bg-white/20 text-white border-none rounded-full px-3 h-5 text-[9px] font-black uppercase tracking-widest mb-1 shadow-inner">Protocolo de Emissão Oficial</Badge>
              <h2 className="text-3xl font-black tracking-tighter uppercase leading-none">Mural de Comunicados</h2>
              <p className="text-white/60 text-[10px] font-black uppercase tracking-widest italic">Difusão de editais, portarias e avisos institucionais</p>
           </div>
           <Megaphone className="absolute -right-10 -bottom-10 h-48 w-48 text-white opacity-10 rotate-12" />
           <div className="absolute top-10 right-10 opacity-20">
              <Sparkles className="h-8 w-8 animate-pulse" />
           </div>
        </div>

        <div className="p-10 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
          <div className="space-y-6">
             <div className="space-y-2">
                <Label className="text-[10px] font-black text-indigo-900/30 uppercase tracking-widest ml-1">Título do Comunicado *</Label>
                <Input 
                  value={title} 
                  onChange={e => setTitle(e.target.value)} 
                  placeholder="Ex: Reunião Pedagógica Extraordinária" 
                  className="h-14 bg-white border-indigo-600/5 focus:ring-indigo-600/10 rounded-2xl font-bold text-sm shadow-inner"
                />
             </div>

             <div className="space-y-2">
                <Label className="text-[10px] font-black text-indigo-900/30 uppercase tracking-widest ml-1">Conteúdo da Mensagem *</Label>
                <Textarea 
                  value={message} 
                  onChange={e => setMessage(e.target.value)} 
                  placeholder="Descreva detalhadamente o teor do comunicado institucional..." 
                  rows={6}
                  className="bg-white border-indigo-600/5 focus:ring-indigo-600/10 rounded-2xl font-bold text-sm shadow-inner resize-none p-5"
                />
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                   <Label className="text-[10px] font-black text-indigo-900/30 uppercase tracking-widest ml-1">Nível de Prioridade</Label>
                   <Select value={priority} onValueChange={setPriority}>
                      <SelectTrigger className="h-14 bg-white border-indigo-600/5 rounded-2xl px-5 text-sm font-bold shadow-inner">
                         <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-2xl border-indigo-600/5">
                         <SelectItem value="normal" className="font-bold">Normal (Informativo)</SelectItem>
                         <SelectItem value="importante" className="font-bold text-amber-600">Importante (Alerta)</SelectItem>
                         <SelectItem value="urgente" className="font-bold text-rose-600">Urgente (Crítico)</SelectItem>
                      </SelectContent>
                   </Select>
                </div>
                <div className="space-y-2">
                   <Label className="text-[10px] font-black text-indigo-900/30 uppercase tracking-widest ml-1">Jurisdição de Destino</Label>
                   <Select value={schoolId} onValueChange={setSchoolId}>
                      <SelectTrigger className="h-14 bg-white border-indigo-600/5 rounded-2xl px-5 text-sm font-bold shadow-inner">
                         <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-2xl border-indigo-600/5">
                         <SelectItem value="all" className="font-bold">Todas as Unidades</SelectItem>
                         {schools.map(s => <SelectItem key={s.id} value={s.id} className="font-bold">{s.name}</SelectItem>)}
                      </SelectContent>
                   </Select>
                </div>
             </div>

             <div className="space-y-4 pt-4 border-t border-indigo-600/5">
                <div className="flex items-center gap-2 mb-2">
                   <Target className="h-4 w-4 text-indigo-600" />
                   <Label className="text-[10px] font-black text-indigo-900/40 uppercase tracking-widest">Segmentação por Perfil (Vazio = Público Geral)</Label>
                </div>
                <div className="flex flex-wrap gap-2">
                   {Object.entries(ROLE_LABELS).map(([role, label]) => (
                      <Badge 
                        key={role} 
                        variant={targetRoles.includes(role) ? "default" : "outline"} 
                        className={cn(
                          "h-10 px-4 rounded-xl cursor-pointer transition-all border-indigo-600/10 text-[10px] font-black uppercase tracking-widest",
                          targetRoles.includes(role) ? "bg-indigo-600 text-white shadow-lg" : "bg-white hover:bg-indigo-600/5 text-indigo-900/40"
                        )}
                        onClick={() => toggleRole(role)}
                      >
                         {label}
                      </Badge>
                   ))}
                </div>
             </div>

             <div className="space-y-4 p-8 rounded-[2.5rem] bg-indigo-600/5 border border-indigo-600/10">
                <div className="flex items-center justify-between">
                   <div className="space-y-0.5">
                      <Label className="text-sm font-black text-indigo-950 uppercase tracking-tighter flex items-center gap-2">
                         <ShieldCheck className="h-4 w-4 text-indigo-600" /> Auditoria de Leitura
                      </Label>
                      <p className="text-[10px] font-bold text-indigo-900/30 uppercase tracking-widest">Exigir confirmação formal do destinatário</p>
                   </div>
                   <Switch checked={requiresConfirmation} onCheckedChange={setRequiresConfirmation} className="data-[state=checked]:bg-indigo-600" />
                </div>
                
                {requiresConfirmation && (
                  <div className="space-y-4 pt-4 border-t border-indigo-600/10 animate-in slide-in-from-top-2 duration-300">
                    <div className="flex items-center justify-between">
                       <div className="space-y-0.5">
                          <Label className="text-sm font-black text-indigo-950 uppercase tracking-tighter flex items-center gap-2">
                             <EyeOff className="h-4 w-4 text-indigo-600" /> Embargo de Conteúdo
                          </Label>
                          <p className="text-[10px] font-bold text-indigo-900/30 uppercase tracking-widest">Ocultar mensagem até protocolo de leitura</p>
                       </div>
                       <Switch checked={hideContent} onCheckedChange={setHideContent} className="data-[state=checked]:bg-indigo-600" />
                    </div>
                    
                    {hideContent && (
                      <div className="space-y-2 animate-in zoom-in-95 duration-300">
                         <Label className="text-[10px] font-black text-indigo-900/30 uppercase tracking-widest ml-1">Prévia Estrutural (Visível antes do aceite)</Label>
                         <Input 
                           value={contentPreview} 
                           onChange={e => setContentPreview(e.target.value)} 
                           placeholder="Ex: Assunto referente à nova portaria de RH..." 
                           className="h-12 bg-white border-indigo-600/5 rounded-xl font-bold text-xs shadow-inner"
                         />
                      </div>
                    )}
                  </div>
                )}
             </div>
          </div>

          <div className="flex gap-4">
             <Button 
                variant="ghost" 
                onClick={() => setOpen(false)}
                className="flex-1 h-16 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-indigo-900/40 hover:bg-indigo-600/5"
             >
                Cancelar Operação
             </Button>
             <Button 
                className="flex-[2] h-16 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-indigo-100 transition-all active:scale-95 gap-3" 
                onClick={handleSubmit} 
                disabled={!title.trim() || !message.trim() || isPending}
             >
                {isPending ? <Zap className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                {isPending ? "Validando Protocolo..." : "Publicar no Mural Oficial"}
             </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
