import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { 
  Loader2, ShieldCheck, User, Calendar, Home, Users, 
  Stethoscope, Heart, Info, MapPin, Phone, 
  Mail, Fingerprint, GraduationCap, Sparkles,
  Puzzle, Eye, Brain, Dumbbell, Activity
} from "lucide-react";
import { isValidCPF, formatCPF, formatPhone } from "@/lib/validators";
import { useGovApi } from "@/hooks/useGovApi";
import { logAudit } from "@/lib/auditLog";
import MecField from "@/components/MecField";
import MecBanner from "@/components/MecBanner";
import { cn, isUUID } from "@/lib/utils";

const F = ({ label, icon: Icon, children }: { label: string; icon?: any; children: React.ReactNode }) => (
  <div className="space-y-2">
    <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1 flex items-center gap-2">
       {Icon && <Icon className="h-3 w-3" />} {label}
    </Label>
    {children}
  </div>
);

const DISABILITY_CATEGORIES = [
  { key: "def_baixa_visao", label: "Baixa Visão", icon: Eye },
  { key: "def_cegueira", label: "Cegueira", icon: ShieldCheck },
  { key: "def_auditiva", label: "Auditiva", icon: Activity },
  { key: "def_surdez", label: "Surdez", icon: Activity },
  { key: "def_surdocegueira", label: "Surdocegueira", icon: Activity },
  { key: "def_fisica", label: "Física", icon: Dumbbell },
  { key: "def_intelectual", label: "Intelectual", icon: Brain },
  { key: "def_multipla", label: "Múltipla", icon: Puzzle },
  { key: "def_tea", label: "TEA", icon: Puzzle },
  { key: "def_altas_habilidades", label: "Superdotação", icon: Sparkles },
] as const;

export const defaultStudent = {
  full_name: "", social_name: "", birth_date: "", gender: "" as string, cpf: "", rg: "",
  race_color: "" as string, nationality: "Brasileira", naturalness_state: "", naturalness_city: "",
  address_cep: "", address_street: "", address_number: "", address_complement: "",
  address_neighborhood: "", address_city: "Santa Quitéria", address_state: "CE",
  zone: "" as string, phone: "", email: "",
  father_name: "", father_cpf: "", father_phone: "",
  mother_name: "", mother_cpf: "", mother_phone: "",
  guardian_name: "", guardian_cpf: "", guardian_phone: "", guardian_email: "",
  guardian_benefits: [] as string[], guardian_benefits_description: "",
  nis_number: "", receives_bolsa_familia: false, receives_uniform: false,
  has_disability: false, disability_type: "", disability_cid: "", has_aee: false,
  def_baixa_visao: false, def_cegueira: false, def_auditiva: false, def_surdez: false,
  def_surdocegueira: false, def_fisica: false, def_intelectual: false, def_multipla: false,
  def_tea: false, def_altas_habilidades: false,
  medications: "", allergies: [] as string[], has_special_diet: false, special_diet_details: "",
  notes: "", school_id: "", situation: "Ativo",
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editId: string | null;
  initialForm: typeof defaultStudent;
  initialDisability: "" | "none" | "yes";
  initialMedications: "" | "none" | "yes";
  initialAllergies: "" | "none" | "yes";
  schools: any[];
  profileId?: string;
}

export default function StudentFormDialog({ open, onOpenChange, editId, initialForm, initialDisability, initialMedications, initialAllergies, schools }: Props) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [disabilityDecl, setDisabilityDecl] = useState(initialDisability);
  const [medicationsDecl, setMedicationsDecl] = useState(initialMedications);
  const [allergiesDecl, setAllergiesDecl] = useState(initialAllergies);

  const govCep = useGovApi("cep");
  const govCpf = useGovApi("cpf");

  useEffect(() => {
    if (open) {
      setForm(initialForm);
      setDisabilityDecl(initialDisability);
      setMedicationsDecl(initialMedications);
      setAllergiesDecl(initialAllergies);
      setShowErrors(false);
    }
  }, [open, initialForm, initialDisability, initialMedications, initialAllergies]);

  const fetchCep = async (cep: string) => {
    const clean = cep.replace(/\D/g, "");
    if (clean.length !== 8) return;
    const result = await govCep.invoke({ cep: clean });
    if (result.success && result.data) {
      const d = result.data;
      setForm(f => ({ ...f, address_street: d.logradouro || d.street || f.address_street, address_neighborhood: d.bairro || d.neighborhood || f.address_neighborhood, address_city: d.localidade || d.city || f.address_city, address_state: d.uf || d.state || f.address_state }));
      toast.success(`Endereço encontrado (${result.source || "gov.br"})`);
    }
  };

  const handleValidateCpf = async () => {
    const clean = form.cpf?.replace(/\D/g, "");
    if (!clean || clean.length !== 11) { toast.error("CPF deve ter 11 dígitos"); return; }
    if (!isValidCPF(clean)) { toast.error("CPF inválido"); return; }
    const result = await govCpf.invoke({ cpf: clean });
    if (result.success) toast.success(`CPF validado (${result.source || "gov.br"})`);
    else toast.warning(result.error || "CPF não localizado na base nacional");
  };

  const mecMissing = (val: string | undefined | null) => showErrors && !val?.trim();

  const handleSave = async () => {
    const missing: string[] = [];
    if (!form.full_name?.trim()) missing.push("Nome Completo");
    if (!form.birth_date?.trim()) missing.push("Data de Nascimento");
    if (!form.school_id?.trim()) missing.push("Escola");
    if (!form.gender?.trim()) missing.push("Sexo");
    if (!form.race_color?.trim()) missing.push("Raça/Cor");
    if (!form.mother_name?.trim()) missing.push("Nome da Mãe");
    if (!form.cpf?.trim() && !form.nis_number?.trim()) missing.push("CPF ou NIS");
    if (!form.address_street?.trim()) missing.push("Rua");
    if (!form.address_number?.trim()) missing.push("Número");
    if (!form.address_cep?.trim()) missing.push("CEP");
    if (!disabilityDecl) missing.push("Declaração de Deficiência");
    if (missing.length > 0) { setShowErrors(true); toast.error(`Protocolo MEC incompleto: ${missing.join(", ")}`); return; }
    if (form.cpf && !isValidCPF(form.cpf)) { toast.error("CPF inválido"); return; }
    setShowErrors(false);
    setSaving(true);

    if (disabilityDecl === "none") {
      DISABILITY_CATEGORIES.forEach(c => { (form as any)[c.key] = false; });
      form.has_disability = false; form.disability_cid = ""; form.disability_type = ""; form.has_aee = false;
    } else form.has_disability = true;
    if (medicationsDecl === "none") form.medications = "Não utiliza";
    if (allergiesDecl === "none") form.allergies = [];

    const payload: any = { ...form };
    delete payload.schools;
    Object.keys(payload).forEach(k => { if (payload[k] === "") payload[k] = null; });
    
    let saveError;
    const isRealUpdate = editId && isUUID(editId);

    if (isRealUpdate) {
      ({ error: saveError } = await supabase.from("students").update(payload).eq("id", editId));
    } else {
      ({ error: saveError } = await supabase.from("students").insert(payload));
    }
    
    setSaving(false);
    if (saveError) {
      toast.error("Erro ao persistir dados: " + saveError.message);
      console.error("Persistence error:", saveError);
    } else {
      toast.success(isRealUpdate ? "Prontuário atualizado!" : "Discente cadastrado como registro real!");
      logAudit({ 
        action: isRealUpdate ? "UPDATE" : "INSERT", 
        table_name: "students", 
        record_id: isRealUpdate ? editId : undefined, 
        module: "Alunos", 
        new_values: { full_name: payload.full_name, is_real_data: true } 
      });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden border-none bg-white rounded-[2.5rem] shadow-premium max-h-[95vh] flex flex-col scale-100 duration-500">
        <div className="p-8 bg-primary/5 border-b border-primary/10 flex items-center justify-between shrink-0">
           <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-[1.5rem] bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
                 <GraduationCap className="h-8 w-8" />
              </div>
              <div>
                 <DialogTitle className="text-2xl font-black tracking-tighter text-indigo-950 uppercase">
                    {editId ? "Prontuário de Aluno" : "Matrícula Sincronizada"}
                 </DialogTitle>
                 <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-1 flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5" /> Acreditação Dimensional SIGESCOLAR
                 </p>
              </div>
           </div>
           <div className="hidden md:block">
              <MecBanner compact />
           </div>
        </div>

        <Tabs defaultValue="pessoais" className="flex-1 flex flex-col overflow-hidden">
          <div className="px-8 pt-6 pb-2 bg-white sticky top-0 z-20 border-b border-primary/5">
            <TabsList className="w-full justify-start h-12 bg-primary/5 p-1 rounded-2xl gap-2">
              <TabsTrigger value="pessoais" className="rounded-xl font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6">Identidade</TabsTrigger>
              <TabsTrigger value="saude" className="rounded-xl font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6">Inclusão/Saúde</TabsTrigger>
              <TabsTrigger value="endereco" className="rounded-xl font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6">Localização</TabsTrigger>
              <TabsTrigger value="familia" className="rounded-xl font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6">Família</TabsTrigger>
              <TabsTrigger value="social" className="rounded-xl font-black text-[10px] uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6">Social</TabsTrigger>
            </TabsList>
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-hide p-8 space-y-8">
            <TabsContent value="pessoais" className="space-y-8 mt-0 focus-visible:ring-0">
               <div className="space-y-6">
                  <div className="flex items-center gap-3 px-1">
                     <User className="h-4 w-4 text-primary" />
                     <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Identidade do Discente</h4>
                  </div>
                  
                  <MecField label="Nome Completo (MEC)" required mec showError={mecMissing(form.full_name)}>
                     <div className="relative group">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40" />
                        <Input value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} className="h-14 pl-11 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs" placeholder="Nome completo conforme certidão" />
                     </div>
                  </MecField>
                  
                  <F label="Nome Social (Inclusivo)">
                     <Input value={form.social_name} onChange={e => setForm({...form, social_name: e.target.value})} className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs" />
                  </F>

                  <div className="grid grid-cols-2 gap-4">
                    <MecField label="Nascimento" required mec showError={mecMissing(form.birth_date)}>
                      <div className="relative group">
                         <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40" />
                         <Input type="date" value={form.birth_date} onChange={e => setForm({...form, birth_date: e.target.value})} className="h-12 pl-11 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs" />
                      </div>
                    </MecField>
                    <MecField label="Gênero (MEC)" required mec showError={mecMissing(form.gender)}>
                      <Select value={form.gender} onValueChange={v => setForm({...form, gender: v})}>
                        <SelectTrigger className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs uppercase px-4"><SelectValue placeholder="Selecione" /></SelectTrigger>
                        <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                           <SelectItem value="M" className="text-xs font-bold uppercase">Masculino</SelectItem>
                           <SelectItem value="F" className="text-xs font-bold uppercase">Feminino</SelectItem>
                           <SelectItem value="Outro" className="text-xs font-bold uppercase">Outro</SelectItem>
                        </SelectContent>
                      </Select>
                    </MecField>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <MecField label="Documento CPF" required={!form.nis_number} mec showError={showErrors && !form.cpf?.trim() && !form.nis_number?.trim()}>
                      <div className="flex gap-2">
                        <div className="relative group flex-1">
                           <Fingerprint className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40" />
                           <Input value={form.cpf} onChange={e => setForm({...form, cpf: formatCPF(e.target.value)})} className="h-12 pl-11 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs" placeholder="000.000.000-00" />
                        </div>
                        <Button aria-label="Validar CPF Dimensionalmente" type="button" variant="outline" size="icon" onClick={handleValidateCpf} className="h-12 w-12 rounded-2xl border-primary/5 bg-primary/5 text-primary hover:bg-primary hover:text-white transition-all shadow-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none">
                           {govCpf.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                        </Button>
                      </div>
                    </MecField>
                    <F label="Documento RG" icon={Fingerprint}>
                       <Input value={form.rg} onChange={e => setForm({...form, rg: e.target.value})} className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs" />
                    </F>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                     <MecField label="Raça/Cor (INEP)" required mec showError={mecMissing(form.race_color)}>
                       <Select value={form.race_color} onValueChange={v => setForm({...form, race_color: v})}>
                         <SelectTrigger className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs uppercase px-4"><SelectValue /></SelectTrigger>
                         <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                            {["Branca","Preta","Parda","Amarela","Indígena","Não declarada"].map(r => <SelectItem key={r} value={r} className="text-xs font-bold uppercase">{r}</SelectItem>)}
                         </SelectContent>
                       </Select>
                     </MecField>
                     <MecField label="Unidade Vinculada (MEC)" required mec showError={mecMissing(form.school_id)}>
                       <Select value={form.school_id} onValueChange={v => setForm({...form, school_id: v})}>
                         <SelectTrigger className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs uppercase px-4"><SelectValue /></SelectTrigger>
                         <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                            {schools?.map(s => <SelectItem key={s.id} value={s.id} className="text-xs font-bold">{s.name}</SelectItem>)}
                         </SelectContent>
                       </Select>
                     </MecField>
                  </div>
               </div>
            </TabsContent>

            <TabsContent value="saude" className="space-y-8 mt-0 focus-visible:ring-0">
               <div className="space-y-6">
                  <div className="flex items-center gap-3 px-1">
                     <Stethoscope className="h-4 w-4 text-primary" />
                     <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Inclusão & Necessidades Especiais</h4>
                  </div>
                  
                  <div className={cn("p-6 rounded-[2rem] border transition-all duration-500", 
                    showErrors && !disabilityDecl ? "bg-rose-50 border-rose-200" : "bg-white border-primary/5 shadow-premium")}>
                    <MecField label="Possui Deficiência ou TEA? (Obrigatório MEC)" required mec>
                       <div className="flex gap-3 mt-4">
                          <button 
                            type="button" 
                            onClick={() => { setDisabilityDecl("none"); setForm({...form, has_disability: false, disability_cid: "", disability_type: "", has_aee: false}); }}
                            className={cn("flex-1 h-14 rounded-2xl font-black text-[10px] uppercase tracking-widest border transition-all flex items-center justify-center gap-2", 
                              disabilityDecl === "none" ? "bg-emerald-500 text-white border-emerald-600 shadow-lg" : "bg-muted/20 border-primary/5 text-muted-foreground hover:bg-white")}
                          >
                             <ShieldCheck className="h-4 w-4" /> Não Possui
                          </button>
                          <button 
                            type="button" 
                            onClick={() => { setDisabilityDecl("yes"); setForm({...form, has_disability: true}); }}
                            className={cn("flex-1 h-14 rounded-2xl font-black text-[10px] uppercase tracking-widest border transition-all flex items-center justify-center gap-2", 
                              disabilityDecl === "yes" ? "bg-amber-500 text-white border-amber-600 shadow-lg" : "bg-muted/20 border-primary/5 text-muted-foreground hover:bg-white")}
                          >
                             <Info className="h-4 w-4" /> Sim, Possui
                          </button>
                       </div>
                    </MecField>

                    {disabilityDecl === "yes" && (
                       <div className="mt-8 space-y-6 animate-in slide-in-from-top-4 duration-500">
                          <Label className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-4 block">Categorias de Deficiência (Censo):</Label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                             {DISABILITY_CATEGORIES.map(cat => {
                               const isSelected = !!(form as any)[cat.key];
                               const Icon = cat.icon;
                               return (
                                 <button key={cat.key} type="button" onClick={() => setForm({ ...form, [cat.key]: !isSelected })}
                                   className={cn("flex items-center gap-3 p-3 rounded-2xl border text-left transition-all", 
                                     isSelected ? "bg-primary/5 border-primary text-primary" : "bg-muted/10 border-transparent text-muted-foreground hover:border-primary/20")}>
                                   <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center transition-all", isSelected ? "bg-primary text-white" : "bg-white")}>
                                      <Icon className="h-4 w-4" />
                                   </div>
                                   <span className="text-[10px] font-black uppercase leading-tight">{cat.label}</span>
                                 </button>
                               );
                             })}
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <F label="Código CID" icon={Fingerprint}>
                                <Input value={form.disability_cid || ""} onChange={e => setForm({...form, disability_cid: e.target.value.toUpperCase()})} placeholder="Ex: F84.0, G80.0" className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs" />
                             </F>
                             <div className="flex items-center gap-3 h-full pt-6">
                                <Checkbox id="has_aee" checked={form.has_aee} onCheckedChange={v => setForm({...form, has_aee: !!v})} className="h-5 w-5 rounded-lg border-primary/20" />
                                <Label htmlFor="has_aee" className="text-xs font-black text-indigo-950 uppercase tracking-tighter cursor-pointer">Frequenta Sala AEE</Label>
                             </div>
                          </div>
                       </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                     <F label="Registro de Medicamentos" icon={Activity}>
                        <div className="flex gap-2 mb-3">
                           <button onClick={() => { setMedicationsDecl("none"); setForm({...form, medications: "Não utiliza"}); }} className={cn("flex-1 h-10 rounded-xl font-black text-[9px] uppercase border transition-all", medicationsDecl === "none" ? "bg-emerald-500 text-white" : "bg-muted/10 text-muted-foreground")}>Livre</button>
                           <button onClick={() => setMedicationsDecl("yes")} className={cn("flex-1 h-10 rounded-xl font-black text-[9px] uppercase border transition-all", medicationsDecl === "yes" ? "bg-amber-500 text-white" : "bg-muted/10 text-muted-foreground")}>Monitorado</button>
                        </div>
                        {medicationsDecl === "yes" && <Textarea value={form.medications || ""} onChange={e => setForm({...form, medications: e.target.value})} placeholder="Descrição do fármaco e posologia..." className="bg-muted/20 border-primary/5 rounded-2xl text-xs font-bold min-h-[100px]" />}
                     </F>
                     
                     <F label="Restrições Alimentares" icon={Heart}>
                         <div className="flex gap-2 mb-3">
                           <button onClick={() => { setAllergiesDecl("none"); setForm({...form, allergies: []}); }} className={cn("flex-1 h-10 rounded-xl font-black text-[9px] uppercase border transition-all", allergiesDecl === "none" ? "bg-emerald-500 text-white" : "bg-muted/10 text-muted-foreground")}>Sem Restrição</button>
                           <button onClick={() => setAllergiesDecl("yes")} className={cn("flex-1 h-10 rounded-xl font-black text-[9px] uppercase border transition-all", allergiesDecl === "yes" ? "bg-rose-500 text-white" : "bg-muted/10 text-muted-foreground")}>Alérgico</button>
                        </div>
                        {allergiesDecl === "yes" && <Textarea value={(form.allergies || []).join(", ")} onChange={e => setForm({...form, allergies: e.target.value.split(",").map(s => s.trim()).filter(Boolean)})} placeholder="Ex: Lactose, Amendoim, Glúten..." className="bg-muted/20 border-primary/5 rounded-2xl text-xs font-bold min-h-[100px]" />}
                     </F>
                  </div>
               </div>
            </TabsContent>

            <TabsContent value="endereco" className="space-y-8 mt-0 focus-visible:ring-0">
               <div className="space-y-6">
                  <div className="flex items-center gap-3 px-1">
                     <Home className="h-4 w-4 text-primary" />
                     <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Georeferenciamento & Contato</h4>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                     <MecField label="CEP Residencial" required mec showError={mecMissing(form.address_cep)}>
                        <div className="flex gap-2">
                           <div className="relative group flex-1">
                              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40" />
                              <Input value={form.address_cep} onChange={e => setForm({...form, address_cep: e.target.value})} onBlur={() => fetchCep(form.address_cep)} className="h-12 pl-11 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs" placeholder="00000-000" />
                           </div>
                           {govCep.loading && <div className="h-12 w-12 flex items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>}
                        </div>
                     </MecField>
                     <F label="Zona de Residência" icon={MapPin}>
                        <Select value={form.zone} onValueChange={v => setForm({...form, zone: v})}>
                           <SelectTrigger className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs uppercase px-4"><SelectValue /></SelectTrigger>
                           <SelectContent className="rounded-2xl border-primary/5 shadow-premium">
                              <SelectItem value="Urbana" className="text-xs font-bold uppercase">Urbana</SelectItem>
                              <SelectItem value="Rural" className="text-xs font-bold uppercase">Rural</SelectItem>
                           </SelectContent>
                        </Select>
                     </F>
                  </div>

                  <MecField label="Logradouro" required mec showError={mecMissing(form.address_street)}>
                     <Input value={form.address_street} onChange={e => setForm({...form, address_street: e.target.value})} className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs px-6" />
                  </MecField>

                  <div className="grid grid-cols-3 gap-4">
                     <MecField label="Número" required mec showError={mecMissing(form.address_number)}>
                        <Input value={form.address_number} onChange={e => setForm({...form, address_number: e.target.value})} className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs px-6" />
                     </MecField>
                     <F label="Complemento">
                        <Input value={form.address_complement} onChange={e => setForm({...form, address_complement: e.target.value})} className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs px-6" />
                     </F>
                     <MecField label="Bairro" required mec showError={mecMissing(form.address_neighborhood)}>
                        <Input value={form.address_neighborhood} onChange={e => setForm({...form, address_neighborhood: e.target.value})} className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs px-6" />
                     </MecField>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <F label="Telefone Primário" icon={Phone}>
                       <Input value={form.phone} onChange={e => setForm({...form, phone: formatPhone(e.target.value)})} className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs px-6" placeholder="(00) 00000-0000" />
                    </F>
                    <F label="E-mail Pessoal" icon={Mail}>
                       <Input value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="h-12 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs px-6" placeholder="exemplo@servidor.com" />
                    </F>
                  </div>
               </div>
            </TabsContent>

            <TabsContent value="familia" className="space-y-8 mt-0 focus-visible:ring-0">
               <div className="space-y-6">
                  <div className="flex items-center gap-3 px-1">
                     <Users className="h-4 w-4 text-primary" />
                     <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Estrutura Familiar & Responsáveis</h4>
                  </div>
                  
                  <div className="p-6 rounded-[2.5rem] bg-primary/5 border border-primary/10 space-y-6">
                     <MecField label="Identificação da Mãe (Obrigatório MEC)" required mec showError={mecMissing(form.mother_name)}>
                        <Input value={form.mother_name} onChange={e => setForm({...form, mother_name: e.target.value})} className="h-12 bg-white/80 border-primary/5 rounded-2xl font-bold text-xs px-6" />
                     </MecField>
                     <div className="grid grid-cols-2 gap-4">
                        <F label="CPF Mãe"><Input value={form.mother_cpf} onChange={e => setForm({...form, mother_cpf: formatCPF(e.target.value)})} className="h-12 bg-white/80 border-primary/5 rounded-2xl font-bold text-xs px-6" /></F>
                        <F label="Fone Mãe"><Input value={form.mother_phone} onChange={e => setForm({...form, mother_phone: formatPhone(e.target.value)})} className="h-12 bg-white/80 border-primary/5 rounded-2xl font-bold text-xs px-6" /></F>
                     </div>
                  </div>

                  <div className="p-6 rounded-[2.5rem] bg-indigo-500/5 border border-indigo-500/10 space-y-6">
                     <F label="Identificação do Pai (Opcional)">
                        <Input value={form.father_name} onChange={e => setForm({...form, father_name: e.target.value})} className="h-12 bg-white/80 border-indigo-500/5 rounded-2xl font-bold text-xs px-6" />
                     </F>
                     <div className="grid grid-cols-2 gap-4">
                        <F label="CPF Pai"><Input value={form.father_cpf} onChange={e => setForm({...form, father_cpf: formatCPF(e.target.value)})} className="h-12 bg-white/80 border-indigo-500/5 rounded-2xl font-bold text-xs px-6" /></F>
                        <F label="Fone Pai"><Input value={form.father_phone} onChange={e => setForm({...form, father_phone: formatPhone(e.target.value)})} className="h-12 bg-white/80 border-indigo-500/5 rounded-2xl font-bold text-xs px-6" /></F>
                     </div>
                  </div>
               </div>
            </TabsContent>

            <TabsContent value="social" className="space-y-8 mt-0 focus-visible:ring-0">
               <div className="space-y-6">
                  <div className="flex items-center gap-3 px-1">
                     <ShieldCheck className="h-4 w-4 text-primary" />
                     <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Contexto Social & Observações</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <F label="Número NIS / NIT" icon={Fingerprint}>
                        <Input value={form.nis_number} onChange={e => setForm({...form, nis_number: e.target.value})} className="h-14 bg-muted/20 border-primary/5 rounded-2xl font-black text-sm tracking-widest px-6" />
                     </F>
                     <div className="flex flex-col gap-3 justify-center">
                        <div className="flex items-center gap-3">
                           <Checkbox id="bolsa_familia" checked={form.receives_bolsa_familia} onCheckedChange={v => setForm({...form, receives_bolsa_familia: !!v})} className="h-5 w-5 rounded-lg border-primary/20" />
                           <Label htmlFor="bolsa_familia" className="text-xs font-black text-indigo-950 uppercase tracking-tighter">Recebe Bolsa Família</Label>
                        </div>
                        <div className="flex items-center gap-3">
                           <Checkbox id="receives_uniform" checked={form.receives_uniform} onCheckedChange={v => setForm({...form, receives_uniform: !!v})} className="h-5 w-5 rounded-lg border-primary/20" />
                           <Label htmlFor="receives_uniform" className="text-xs font-black text-indigo-950 uppercase tracking-tighter">Recebe Fardamento</Label>
                        </div>
                     </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-primary/5 pt-6">
                     <F label="Benefícios Recebidos pelo Responsável" icon={Activity}>
                        <div className="flex flex-col gap-3 justify-center">
                           <div className="flex items-center gap-3">
                              <Checkbox id="benefit_bpc" checked={(form.guardian_benefits || []).includes("BPC/LOAS")} onCheckedChange={v => {
                                 const current = form.guardian_benefits || [];
                                 setForm({...form, guardian_benefits: v ? [...current, "BPC/LOAS"] : current.filter(b => b !== "BPC/LOAS")});
                              }} className="h-5 w-5 rounded-lg border-primary/20" />
                              <Label htmlFor="benefit_bpc" className="text-xs font-black text-indigo-950 uppercase tracking-tighter cursor-pointer">BPC/LOAS</Label>
                           </div>
                           <div className="flex items-center gap-3">
                              <Checkbox id="benefit_other" checked={(form.guardian_benefits || []).includes("Outros")} onCheckedChange={v => {
                                 const current = form.guardian_benefits || [];
                                 setForm({...form, guardian_benefits: v ? [...current, "Outros"] : current.filter(b => b !== "Outros")});
                              }} className="h-5 w-5 rounded-lg border-primary/20" />
                              <Label htmlFor="benefit_other" className="text-xs font-black text-indigo-950 uppercase tracking-tighter cursor-pointer">Outros</Label>
                           </div>
                           {(form.guardian_benefits || []).includes("Outros") && (
                             <Input placeholder="Especifique outros benefícios..." value={form.guardian_benefits_description || ""} onChange={e => setForm({...form, guardian_benefits_description: e.target.value})} className="h-10 bg-muted/20 border-primary/5 rounded-2xl font-bold text-xs px-4" />
                           )}
                        </div>
                     </F>
                  </div>

                  <F label="Anotações Pedagógicas / Observações" icon={Info}>
                     <Textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} rows={5} className="bg-muted/20 border-primary/5 rounded-[2rem] text-xs font-bold p-6" placeholder="Informações relevantes para o acompanhamento do aluno..." />
                  </F>
               </div>
            </TabsContent>
          </div>
        </Tabs>

        <DialogFooter className="p-8 bg-muted/5 border-t border-primary/5 flex gap-4 shrink-0">
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="flex-1 h-14 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-rose-600 transition-all">Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="flex-[2] h-14 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium hover:shadow-xl transition-all duration-300 group">
            {saving ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : <ShieldCheck className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />} 
            {editId ? "Finalizar Alterações" : "Homologar Vínculo Quântico"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
