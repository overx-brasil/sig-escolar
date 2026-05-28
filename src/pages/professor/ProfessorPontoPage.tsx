import { useState, useEffect } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { PageTransition } from "@/components/ui/page-transition";
import { MapPin, Clock, ShieldCheck, Stethoscope, Loader2, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function ProfessorPontoPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [atestadoUrl, setAtestadoUrl] = useState("");
  const hoje = new Date();

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      });
    }
  }, []);

  const handleCheckIn = async (status: 'presente' | 'atestado') => {
    if (status === 'atestado' && !atestadoUrl) {
      toast.error("Anexe o link do atestado para registrar ausência médica.");
      return;
    }
    
    // Fallback if no location is available, we still allow but warn
    if (!location && status === 'presente') {
      toast.warning("Localização não disponível, batendo ponto sem geolocalização.");
    }

    setLoading(true);
    // Find the teacher id, profile might not have it directly available in auth context if role="professor"
    // Usually teacher_id is derived or we assume profile.id if profile.id == teacher.user_id
    // Wait, the migration we did links teacher_id UUID. Let's get teacher by user_id
    const { data: teacher, error: teacherErr } = await supabase
      .from("teachers")
      .select("id")
      .eq("user_id", profile?.id!)
      .single();

    if (teacherErr || !teacher) {
      toast.error("Perfil de Professor não encontrado ou não vinculado.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("teacher_attendance").insert({
      teacher_id: teacher.id,
      status: status,
      latitude: location?.lat || null,
      longitude: location?.lng || null,
      medical_certificate_url: status === 'atestado' ? atestadoUrl : null,
    });

    setLoading(false);

    if (error) {
      toast.error("Erro ao registrar ponto: " + error.message);
    } else {
      toast.success(status === 'presente' ? "Ponto registrado com sucesso!" : "Atestado submetido com sucesso!");
      navigate("/professor");
    }
  };

  return (
    <PageTransition>
      <div className="max-w-4xl mx-auto space-y-6 pt-6 px-4">
        <Button variant="ghost" className="gap-2 text-muted-foreground hover:text-primary" onClick={() => navigate(-1)}>
           <ArrowLeft className="h-4 w-4" /> Voltar
        </Button>
        <div className="flex flex-col gap-2">
           <h1 className="text-3xl font-black text-indigo-950 uppercase tracking-tighter">Ponto Eletrônico</h1>
           <p className="text-sm font-bold text-muted-foreground">Registre sua presença diária ou submeta atestados médicos.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-primary/5 shadow-premium rounded-[2.5rem] bg-white overflow-hidden text-center relative group">
            <CardHeader className="bg-primary/5 pb-8 relative">
               <div className="mx-auto w-16 h-16 bg-white rounded-[2rem] shadow-sm flex items-center justify-center text-primary mb-2">
                  <Clock className="w-8 h-8" />
               </div>
               <CardTitle className="text-2xl font-black">{format(hoje, "HH:mm")}</CardTitle>
               <p className="text-xs uppercase tracking-widest font-black text-muted-foreground">{format(hoje, "dd 'de' MMMM", { locale: ptBR })}</p>
            </CardHeader>
            <CardContent className="pt-6 pb-8 space-y-6">
               <div className="flex items-center justify-center gap-2 text-xs font-bold text-muted-foreground bg-muted/20 w-fit mx-auto px-4 py-2 rounded-2xl">
                  <MapPin className="w-4 h-4 text-emerald-500" />
                  {location ? "GPS Ativo - Localização Capturada" : "Aguardando GPS..."}
               </div>

               <Button 
                 onClick={() => handleCheckIn("presente")} 
                 disabled={loading}
                 className="w-full h-14 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-emerald-500/20"
               >
                 {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShieldCheck className="w-5 h-5 mr-2" />} 
                 Bater Ponto - Presença
               </Button>
            </CardContent>
          </Card>

          <Card className="border-rose-500/10 shadow-premium rounded-[2.5rem] bg-white overflow-hidden relative">
             <CardHeader className="bg-rose-500/5">
                <CardTitle className="text-lg font-black uppercase text-rose-950 flex items-center gap-2">
                   <Stethoscope className="w-5 h-5 text-rose-500" /> Justificativa Médica
                </CardTitle>
             </CardHeader>
             <CardContent className="pt-6 space-y-4">
                <div className="space-y-2">
                   <Label className="text-xs font-black uppercase tracking-widest">Link do Atestado (Drive/Nuvem)</Label>
                   <Input 
                     value={atestadoUrl} 
                     onChange={e => setAtestadoUrl(e.target.value)} 
                     placeholder="https://..." 
                     className="h-12 bg-muted/20 border-primary/5 rounded-2xl"
                   />
                </div>
                <Button 
                 onClick={() => handleCheckIn("atestado")} 
                 disabled={loading || !atestadoUrl}
                 className="w-full h-12 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-rose-500/20 mt-4"
               >
                 {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Enviar Atestado e Mapear Falta"}
               </Button>
             </CardContent>
          </Card>
        </div>
      </div>
    </PageTransition>
  );
}
