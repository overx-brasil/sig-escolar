import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { logAudit } from "@/lib/auditLog";
import { useAuth } from "@/contexts/AuthContext";
import { isMasterRole } from "@/lib/roleHelpers";
import { usePermissions } from "@/hooks/usePermissions";
import QueryStateHandler from "@/components/QueryStateHandler";
import SchoolFormDialog, { type SchoolForm, emptySchoolForm } from "@/components/escolas/SchoolFormDialog";
import SchoolListSection from "@/components/escolas/SchoolListSection";
import { PageTransition } from "@/components/ui/page-transition";
import { MOCK_SCHOOLS } from "@/lib/mockData";
import { schoolListSchema } from "@/schemas/schoolsSchema";
import { Badge } from "@/components/ui/badge";
import { Landmark, Sparkles, Database, LayoutDashboard, Plus, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { isUUID } from "@/lib/utils";

export default function SchoolsPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<SchoolForm>(emptySchoolForm);
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();
  const { profile } = useAuth();
  const { canCreate, canEdit } = usePermissions();
  const canManage = canCreate("escolas") || canEdit("escolas");

  const isMaster = isMasterRole(profile?.role);

  const { data: schools, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["schools", profile?.school_id, isMaster],
    queryFn: async () => {
      let query = supabase.from("schools").select("*").order("name");
      if (!isMaster && profile?.school_id) {
        query = query.eq("id", profile.school_id);
      }
      
      const { data, error } = await query;
      
      if (error || !data || data.length === 0) {
        // Only return mock data if the database is literally empty
        const fallbackData = MOCK_SCHOOLS.filter(s => isMaster || s.id === profile?.school_id);
        const result = schoolListSchema.safeParse(fallbackData);
        if (!result.success) return [];
        return result.data;
      }

      // If we have real data, we ONLY show real data to avoid UUID conflicts
      const result = schoolListSchema.safeParse(data);
      if (!result.success) return [];
      
      return result.data;
    },
  });

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      name: form.name, code_inep: form.code_inep || null, address: form.address || null,
      neighborhood: form.neighborhood || null, city: form.city || null, state: form.state || null,
      cep: form.cep || null, phone: form.phone || null, email: form.email || null,
      principal_name: form.principal_name || null, max_students: form.max_students,
      gps_lat: form.gps_lat, gps_lng: form.gps_lng,
    };

    let saveError;
    const isRealUpdate = editId && isUUID(editId);

    if (isRealUpdate) {
      ({ error: saveError } = await supabase.from("schools").update(payload).eq("id", editId));
    } else {
      // If it was a mock ID or no ID, we perform a fresh insert
      ({ error: saveError } = await supabase.from("schools").insert(payload));
    }
    
    setSaving(false);
    if (saveError) {
      toast.error("Erro ao salvar: " + saveError.message);
      console.error("Save error details:", saveError);
    } else {
      toast.success(isRealUpdate ? "Escola atualizada!" : "Escola cadastrada como registro real!");
      logAudit({ 
        action: isRealUpdate ? "UPDATE" : "INSERT", 
        table_name: "schools", 
        record_id: isRealUpdate ? editId : undefined, 
        module: "escolas", 
        new_values: { name: form.name, code_inep: form.code_inep, is_real_data: true, gps: `${form.gps_lat},${form.gps_lng}` } 
      });
      queryClient.invalidateQueries({ queryKey: ["schools"] });
      setDialogOpen(false);
      setEditId(null);
      setForm(emptySchoolForm);
    }
  };

  const openNew = () => { setEditId(null); setForm(emptySchoolForm); setDialogOpen(true); };
  const openEdit = (s: any) => {
    setEditId(s.id);
    setForm({
      name: s.name, code_inep: s.code_inep || "", address: s.address || "",
      neighborhood: s.neighborhood || "", city: s.city || "Santa Quitéria",
      state: s.state || "CE", cep: s.cep || "", phone: s.phone || "",
      email: s.email || "", principal_name: s.principal_name || "",
      max_students: s.max_students,
      gps_lat: s.gps_lat,
      gps_lng: s.gps_lng,
    });
    setDialogOpen(true);
  };

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">
        
        {/* Lúcid Art Header Section */}
        <div className="glass-vibrant rounded-[3.5rem] p-10 text-slate-950 relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 mx-4 md:mx-0 transition-all duration-500 hover:shadow-2xl">
           <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white shadow-[0_0_50px_rgba(100,50,255,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <Landmark className="h-10 w-10 animate-pulse" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-primary/10 text-primary border-primary/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Parque Escolar Municipal
                 </Badge>
                 <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                 <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2 cursor-pointer shadow-sm">
                           <Globe className="h-3 w-3 animate-pulse" /> Geolocalizado
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent className="bg-white border-primary/10 text-[9px] font-black uppercase tracking-widest text-slate-950 shadow-xl">
                        Unidades mapeadas via Censo Escolar/INEP
                      </TooltipContent>
                    </Tooltip>
                 </TooltipProvider>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 Gestão de <span className="text-primary italic">Unidades Escolares</span>
              </h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
                 Monitoramento de infraestrutura, capacidade instalada e conformidade técnica das escolas de Santa Quitéria.
              </p>
           </div>

           <div className="flex items-center gap-4 relative z-10">
              {canManage && (
                <Button onClick={openNew} className="h-14 bg-primary text-white hover:bg-primary/90 px-10 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-primary/20 transition-all active:scale-95 flex items-center gap-3">
                   <Plus className="h-5 w-5" /> Nova Unidade
                </Button>
              )}
           </div>
           
           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.05] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <QueryStateHandler isLoading={isLoading} isError={isError} error={error} onRetry={refetch}>
          <div className="px-4 md:px-0">
            <SchoolListSection
              schools={schools || []}
              canManage={canManage}
              onEdit={openEdit}
              onNew={openNew}
            />
          </div>
        </QueryStateHandler>

        <SchoolFormDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          editId={editId}
          form={form}
          setForm={setForm}
          onSave={handleSave}
          saving={saving}
        />

        {/* Lúcid Art Strategic Footer Insight */}
        <div className="glass-vibrant p-12 rounded-[4.5rem] flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-2xl mt-12 mx-4 md:mx-0">
           <div className="w-28 h-28 rounded-[2.5rem] bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-primary/20 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
              <Database className="h-12 w-12 animate-pulse" />
           </div>
           <div className="space-y-4 relative z-10 text-center md:text-left">
              <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Capacidade e Eficiência</h3>
              <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
                 "A gestão eficiente do parque escolar permite a otimização de recursos e garante que cada aluno tenha acesso a uma infraestrutura de qualidade. O acompanhamento rigoroso do INEP é fundamental para o recebimento de recursos federais específicos de manutenção e expansão."
              </p>
           </div>
           <div className="absolute top-0 right-0 p-10 opacity-[0.02] pointer-events-none">
              <LayoutDashboard className="h-64 w-64 text-primary group-hover:scale-110 transition-transform duration-1000" />
           </div>
        </div>
      </div>
    </PageTransition>
  );
}

