import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { 
  Loader2, Building2, Fingerprint, MapPin, Phone, 
  Mail, User, Users, ShieldCheck, MapPinHouse, Navigation, Globe, Building 
} from "lucide-react";
import MecField from "@/components/MecField";
import MecBanner from "@/components/MecBanner";
import { toast } from "sonner";

export interface SchoolForm {
  name: string;
  code_inep: string;
  address: string;
  neighborhood: string;
  city: string;
  state: string;
  cep: string;
  phone: string;
  email: string;
  principal_name: string;
  max_students: number | null;
}

export const emptySchoolForm: SchoolForm = {
  name: "", code_inep: "", address: "", neighborhood: "", city: "Santa Quitéria",
  state: "CE", cep: "", phone: "", email: "", principal_name: "", max_students: null,
};

interface SchoolFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editId: string | null;
  form: SchoolForm;
  setForm: (form: SchoolForm) => void;
  onSave: () => Promise<void>;
  saving: boolean;
}

export default function SchoolFormDialog({ open, onOpenChange, editId, form, setForm, onSave, saving }: SchoolFormDialogProps) {
  const [showErrors, setShowErrors] = useState(false);
  const [fetchingGeo, setFetchingGeo] = useState(false);

  const mecMissing = (field: string) => showErrors && !field?.trim();

  const fetchCep = async (cep: string) => {
    const clean = cep.replace(/\D/g, "");
    if (clean.length !== 8) return;
    try {
      const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
      const data = await res.json();
      if (!data.erro) {
        setForm({
          ...form,
          address: data.logradouro || form.address,
          neighborhood: data.bairro || form.neighborhood,
          city: data.localidade || form.city,
          state: data.uf || form.state,
        });
        toast.success("Endereço localizado via CEP");
      }
    } catch { /* ignore */ }
  };

  const fetchCoordinates = async () => {
    if (!form.address || !form.city || !form.state) {
      toast.error("Preencha logradouro, cidade e estado para buscar as coordenadas.");
      return;
    }
    setFetchingGeo(true);
    try {
      const query = encodeURIComponent(`${form.address}, ${form.city}, ${form.state}, Brasil`);
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${query}&limit=1`);
      const data = await res.json();
      if (data && data.length > 0) {
        setForm({ ...form, gps_lat: parseFloat(data[0].lat), gps_lng: parseFloat(data[0].lon) });
        toast.success("Coordenadas geográficas localizadas via satélite!");
      } else {
        toast.error("Não foi possível localizar o endereço com precisão no mapa.");
      }
    } catch (error) {
      toast.error("Erro na comunicação com o serviço de mapas.");
    } finally {
      setFetchingGeo(false);
    }
  };

  const handleSave = async () => {
    const missing: string[] = [];
    if (!form.name?.trim()) missing.push("Nome");
    if (!form.code_inep?.trim()) missing.push("Código INEP");
    if (!form.address?.trim()) missing.push("Endereço");
    if (!form.cep?.trim()) missing.push("CEP");
    if (!form.phone?.trim()) missing.push("Telefone");
    
    if (missing.length > 0) {
      setShowErrors(true);
      toast.error(`Protocolo MEC incompleto: ${missing.join(", ")}`);
      return;
    }
    setShowErrors(false);
    await onSave();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden border-none bg-white rounded-[2.5rem] shadow-2xl max-h-[95vh] flex flex-col scale-100 duration-500">
        <div className="p-8 glass-vibrant border-b border-primary/10 flex items-center justify-between shrink-0">
           <div className="flex items-center gap-6 relative z-10">
              <div className="w-16 h-16 rounded-[1.5rem] bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-primary/20">
                 <Building2 className="h-8 w-8" />
              </div>
              <div>
                 <DialogTitle className="text-2xl font-black tracking-tighter text-slate-950 uppercase">
                    {editId ? "Gestão de Unidade" : "Acreditação Escolar"}
                 </DialogTitle>
                 <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-1 flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5" /> Cadastro Centralizado SIGESCOLAR
                 </p>
              </div>
           </div>
           <div className="hidden md:block relative z-10">
              <MecBanner compact />
           </div>
        </div>

        <div className="p-8 space-y-8 overflow-y-auto scrollbar-hide flex-1">
          {/* Identificação Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 px-1">
               <Fingerprint className="h-4 w-4 text-primary" />
               <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Identificação Institucional</h4>
            </div>
            
            <div className="space-y-4">
              <MecField label="Nome da Escola" required mec showError={mecMissing(form.name)}>
                <div className="relative group">
                   <Building className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40 group-focus-within:text-primary transition-all" />
                   <Input 
                      value={form.name} 
                      onChange={(e) => setForm({ ...form, name: e.target.value })} 
                      className="h-14 pl-11 bg-slate-50/50 border-primary/5 rounded-2xl font-bold text-xs focus:ring-primary/10 focus:bg-white transition-all hover:bg-white" 
                      placeholder="Ex: E.M.E.F. Santa Quitéria"
                   />
                </div>
              </MecField>
              
              <div className="grid grid-cols-2 gap-4">
                <MecField label="Código INEP" required mec showError={mecMissing(form.code_inep)}>
                  <Input 
                     value={form.code_inep} 
                     onChange={(e) => setForm({ ...form, code_inep: e.target.value })} 
                     className="h-12 bg-slate-50/50 border-primary/5 rounded-2xl font-bold text-xs focus:ring-primary/10 focus:bg-white" 
                     placeholder="00000000"
                  />
                </MecField>
                <MecField label="Capacidade Máxima (Alunos)" mec>
                  <div className="relative group">
                     <Users className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40 group-focus-within:text-primary transition-all" />
                      <Input 
                         type="number" 
                         value={form.max_students ?? ""} 
                         onChange={(e) => setForm({ ...form, max_students: e.target.value ? Number(e.target.value) : null })} 
                         className="h-12 pl-11 bg-slate-50/50 border-primary/5 rounded-2xl font-bold text-xs focus:ring-primary/10 focus:bg-white" 
                         placeholder="Ex: 500"
                      />
                  </div>
                </MecField>
              </div>
            </div>
          </div>

          {/* Localização Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 px-1">
               <Navigation className="h-4 w-4 text-primary" />
               <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Geolocalização & Endereço</h4>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <MecField label="CEP (Busca Automática)" required mec showError={mecMissing(form.cep)}>
                   <div className="relative group">
                      <MapPinHouse className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40 group-focus-within:text-primary transition-all" />
                      <Input 
                         value={form.cep} 
                         onChange={(e) => setForm({ ...form, cep: e.target.value })} 
                         onBlur={() => fetchCep(form.cep)} 
                         placeholder="00000-000" 
                         className="h-12 pl-11 bg-slate-50/50 border-primary/5 rounded-2xl font-bold text-xs focus:bg-white" 
                      />
                   </div>
                </MecField>
                <div>
                   <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Bairro</Label>
                   <Input 
                      value={form.neighborhood} 
                      onChange={(e) => setForm({ ...form, neighborhood: e.target.value })} 
                      className="h-12 bg-slate-50/50 border-primary/5 rounded-2xl font-bold text-xs mt-2 focus:bg-white" 
                   />
                </div>
              </div>

              <MecField label="Logradouro Completo" required mec showError={mecMissing(form.address)}>
                <div className="relative group">
                   <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40" />
                   <Input 
                      value={form.address} 
                      onChange={(e) => setForm({ ...form, address: e.target.value })} 
                      className="h-12 pl-11 bg-slate-50/50 border-primary/5 rounded-2xl font-bold text-xs focus:bg-white" 
                      placeholder="Rua, Número, Complemento..."
                   />
                </div>
              </MecField>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Cidade</Label>
                  <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="h-12 bg-slate-50/50 border-primary/5 rounded-2xl font-bold text-xs mt-2 focus:bg-white" />
                </div>
                <div>
                  <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Estado (UF)</Label>
                  <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="h-12 bg-slate-50/50 border-primary/5 rounded-2xl font-bold text-xs mt-2 focus:bg-white" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 p-4 bg-primary/5 rounded-[1.5rem] border border-primary/10 relative">
                <div className="col-span-2 flex items-center justify-between">
                  <Label className="text-[9px] font-black text-primary uppercase tracking-widest px-1">Geolocalização (Satélite)</Label>
                  <Button 
                    type="button"
                    variant="outline" 
                    size="sm" 
                    className="h-8 rounded-xl text-[9px] font-black uppercase tracking-widest border-primary/20 text-primary hover:bg-primary/10"
                    onClick={fetchCoordinates}
                    disabled={fetchingGeo}
                  >
                    {fetchingGeo ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <MapPin className="h-3 w-3 mr-1" />}
                    Buscar no Mapa
                  </Button>
                </div>
                <div className="space-y-1">
                  <Input 
                    type="number" 
                    step="0.000001"
                    value={form.gps_lat ?? ""} 
                    onChange={(e) => setForm({ ...form, gps_lat: e.target.value ? Number(e.target.value) : null })} 
                    className="h-10 bg-white border-none rounded-xl font-bold text-xs focus:ring-primary/20" 
                    placeholder="Latitude (-3.000)"
                  />
                </div>
                <div className="space-y-1">
                  <Input 
                    type="number" 
                    step="0.000001"
                    value={form.gps_lng ?? ""} 
                    onChange={(e) => setForm({ ...form, gps_lng: e.target.value ? Number(e.target.value) : null })} 
                    className="h-10 bg-white border-none rounded-xl font-bold text-xs focus:ring-primary/20" 
                    placeholder="Longitude (-40.000)"
                  />
                </div>
                <p className="col-span-2 text-[8px] font-bold text-primary/60 uppercase tracking-tighter text-center mt-1 italic">
                  * Necessário para monitoramento ambiental e clima (INMET/INPE)
                </p>
              </div>
            </div>
          </div>

          {/* Comunicação Section */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 px-1">
               <Globe className="h-4 w-4 text-primary" />
               <h4 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em]">Canais de Contato & Gestão</h4>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <MecField label="Telefone Institucional" required mec showError={mecMissing(form.phone)}>
                <div className="relative group">
                   <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40" />
                   <Input 
                      value={form.phone} 
                      onChange={(e) => setForm({ ...form, phone: e.target.value })} 
                      className="h-12 pl-11 bg-slate-50/50 border-primary/5 rounded-2xl font-bold text-xs focus:bg-white" 
                   />
                </div>
              </MecField>
              <div>
                <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">E-mail Corporativo</Label>
                <div className="relative group mt-2">
                   <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40" />
                   <Input 
                      value={form.email} 
                      onChange={(e) => setForm({ ...form, email: e.target.value })} 
                      className="h-12 pl-11 bg-slate-50/50 border-primary/5 rounded-2xl font-bold text-xs focus:bg-white" 
                   />
                </div>
              </div>
            </div>

            <div>
              <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Gestor(a) Responsável (Diretor)</Label>
              <div className="relative group mt-2">
                 <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40" />
                 <Input 
                    value={form.principal_name} 
                    onChange={(e) => setForm({ ...form, principal_name: e.target.value })} 
                    className="h-14 pl-11 bg-slate-50/50 border-primary/5 rounded-2xl font-bold text-xs focus:bg-white" 
                    placeholder="Nome completo do diretor(a) da unidade"
                 />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="p-8 bg-muted/5 border-t border-primary/5 flex gap-4 shrink-0">
          <Button 
             variant="ghost" 
             onClick={() => onOpenChange(false)} 
             className="flex-1 h-14 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-rose-600 transition-all border border-transparent hover:border-rose-100"
          >
             Cancelar Operação
          </Button>
          <Button 
             onClick={handleSave} 
             disabled={saving} 
             className="flex-[2] h-14 bg-primary hover:bg-primary-dark text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium hover:shadow-xl transition-all duration-300 group"
          >
            {saving ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : <ShieldCheck className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />} 
            Finalizar Homologação
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
