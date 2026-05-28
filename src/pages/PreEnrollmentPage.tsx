import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { formatCPF, formatPhone } from "@/lib/validators";
import { compressAndValidate } from "@/lib/imageCompressor";
import {
   Loader2, CheckCircle2, Search, School, FileText, Phone,
   CalendarDays, ClipboardList, Heart, GraduationCap,
   BookOpen, Star, MapPin, Users, CheckCircle, Smartphone,
   Sparkles, ShieldCheck, Globe, Info, Fingerprint, MessageSquare, Building2, Landmark, Compass
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { PageTransition } from "@/components/ui/page-transition";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const heroImg = "/pwa-icon-512.png";
const iconMap: Record<string, any> = { FileText, Phone, CalendarDays, Heart, GraduationCap, BookOpen, Star, ClipboardList };
const grades = ["Creche", "Pré-escola I", "Pré-escola II", "1º Ano", "2º Ano", "3º Ano", "4º Ano", "5º Ano", "6º Ano", "7º Ano", "8º Ano", "9º Ano", "EJA I", "EJA II"];
const shifts = ["Matutino", "Vespertino", "Noturno", "Integral"];

interface SectionItem {
   id: string;
   type: string;
   visible: boolean;
   order: number;
}

export default function PreEnrollmentPage() {
   const [mode, setMode] = useState<"landing" | "form" | "lookup" | "success">("landing");
   const [step, setStep] = useState(1);
   const [saving, setSaving] = useState(false);
   const [protocol, setProtocol] = useState<string | null>(null);
   const [accepted, setAccepted] = useState(false);
   const [lookupProtocol, setLookupProtocol] = useState("");
   const [lookupResult, setLookupResult] = useState<any>(null);

   const [student, setStudent] = useState({ name: "", birth_date: "", cpf: "", gender: "", grade: "", shift: "", school_id: "" });
   const [guardian, setGuardian] = useState({ name: "", cpf: "", phone: "", email: "", address: "" });
   const [documents, setDocuments] = useState<{ birth_certificate_url?: string; proof_of_address_url?: string; vaccination_card_url?: string; photo_url?: string }>({});
   const [uploading, setUploading] = useState<string | null>(null);
   const [specialNeeds, setSpecialNeeds] = useState({
      has_special_needs: false,
      special_needs_type: [] as string[],
      disability_description: "",
      has_medical_report: false,
      needs_mediator: false,
      needs_aee: false,
      current_therapies: "",
      accessibility_needs: [] as string[],
      special_needs_observations: "",
      previous_school_support_description: "",
   });

   const { data: schools } = useQuery({
      queryKey: ["public-schools"],
      queryFn: async () => {
         const { data } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
         return data || [];
      },
   });

   const { data: classesData } = useQuery({
      queryKey: ["public-classes-vacancies"],
      queryFn: async () => {
         const { data } = await supabase.from("classes").select("id, name, grade, shift, school_id, max_students").eq("is_active", true);
         return data || [];
      },
   });

   const { data: enrollmentsData } = useQuery({
      queryKey: ["public-enrollments-count"],
      queryFn: async () => {
         const { data } = await supabase.from("enrollments").select("class_id, status").eq("status", "Matriculado");
         return data || [];
      },
   });

   const { data: landingConfig } = useQuery({
      queryKey: ["landing-page-config-public"],
      queryFn: async () => {
         const { data, error } = await (supabase as any).from("landing_page_config").select("*").eq("page_key", "pre_enrollment").maybeSingle();
         if (error) return null;
         return data as any;
      },
   });

   const generateProtocol = () => {
      const year = new Date().getFullYear();
      const num = String(Math.floor(Math.random() * 99999) + 1).padStart(5, "0");
      return `PRE-${year}-${num}`;
   };

   const uploadDocument = async (file: File, docType: string) => {
      if (file.size > 10 * 1024 * 1024) { toast.error("Arquivo muito grande (máx. 10MB)"); return; }
      setUploading(docType);
      const result = await compressAndValidate(file, 1200, 0.7);
      if (!result) { toast.error("Falha na validação do arquivo."); setUploading(null); return; }
      const uploadFile = result.file;
      const fileName = `${docType}_${Date.now()}_${uploadFile.name}`;
      const { error: upErr } = await supabase.storage.from("pre-enrollment-docs").upload(fileName, uploadFile);
      setUploading(null);
      if (upErr) { toast.error("Erro no upload: " + upErr.message); return; }
      setDocuments(prev => ({ ...prev, [`${docType}_url`]: fileName }));
      toast.success("Documento enviado com sucesso!");
   };

   const handleSubmit = async () => {
      if (!accepted) { toast.error("Aceite os termos de declaração"); return; }
      setSaving(true);
      const proto = generateProtocol();
      const payload: any = {
         protocol: proto,
         student_name: student.name,
         student_birth_date: student.birth_date || null,
         student_cpf: student.cpf || null,
         student_gender: student.gender || null,
         desired_grade: student.grade,
         desired_shift: student.shift,
         desired_school_id: student.school_id || null,
         guardian_name: guardian.name,
         guardian_cpf: guardian.cpf || null,
         guardian_phone: guardian.phone,
         guardian_email: guardian.email || null,
         guardian_address: guardian.address || null,
         status: "Aguardando",
         birth_certificate_url: documents.birth_certificate_url || null,
         proof_of_address_url: documents.proof_of_address_url || null,
         vaccination_card_url: documents.vaccination_card_url || null,
         photo_url: documents.photo_url || null,
      };
      if (specialNeeds.has_special_needs) {
         payload.has_special_needs = true;
         payload.special_needs_type = specialNeeds.special_needs_type;
         payload.disability_description = specialNeeds.disability_description || null;
         payload.has_medical_report = specialNeeds.has_medical_report;
         payload.needs_mediator = specialNeeds.needs_mediator;
         payload.needs_aee = specialNeeds.needs_aee;
         payload.current_therapies = specialNeeds.current_therapies || null;
         payload.accessibility_needs = specialNeeds.accessibility_needs;
         payload.special_needs_observations = specialNeeds.special_needs_observations || null;
         payload.previous_school_support_description = specialNeeds.previous_school_support_description || null;
      }
      const { error } = await supabase.from("pre_enrollments").insert(payload);
      setSaving(false);
      if (error) toast.error("Erro ao processar solicitação: " + error.message);
      else { setProtocol(proto); setMode("success"); window.scrollTo(0, 0); }
   };

   const handleLookup = async () => {
      if (!lookupProtocol.trim()) return;
      const { data, error } = await supabase.rpc("lookup_pre_enrollment_by_protocol", { p_protocol: lookupProtocol.trim().toUpperCase() });
      if (error || !data || (Array.isArray(data) && data.length === 0)) { toast.error("Protocolo não localizado"); setLookupResult(null); }
      else { setLookupResult(Array.isArray(data) ? data[0] : data); }
   };

   const resetForm = () => {
      setStep(1); setProtocol(null); setAccepted(false);
      setStudent({ name: "", birth_date: "", cpf: "", gender: "", grade: "", shift: "", school_id: "" });
      setGuardian({ name: "", cpf: "", phone: "", email: "", address: "" });
      setMode("landing"); window.scrollTo(0, 0);
   };

   const cfg = landingConfig || {};
   const heroTitle = cfg.hero_title || "Pré-Matrícula Digital 2026";
   const heroSubtitle = cfg.hero_subtitle || "Garanta a vaga do seu filho na rede municipal de ensino";
   const _gradientStart = cfg.hero_gradient_start || "#6366F1";
   const _gradientEnd = cfg.hero_gradient_end || "#8B5CF6";
   const footerText = cfg.footer_text || "Secretaria Municipal de Educação";

   const infoCards: any[] = cfg.info_cards?.length ? cfg.info_cards : [
      { title: "Documentos", icon: "FileText", color: "#6366F1", lines: ["Certidão de Nascimento", "CPF do responsável", "Comprovante de residência"] },
      { title: "Período", icon: "CalendarDays", color: "#8B5CF6", lines: ["Ciclo 2026 Aberto", "24h por dia", "Online e Gratuito"] },
      { title: "Atendimento", icon: "Phone", color: "#EC4899", lines: ["(88) 3614-0000", "Seg a Sex — 8h às 14h"] },
      { title: "Inclusão", icon: "Heart", color: "#F59E0B", lines: ["Apoio especializado", "Matrícula Garantida", "Equipe Multidisciplinar"] },
   ];

   // ─── LANDING PAGE ─────────────────────────────────────────────
   if (mode === "landing") {
      return (
         <PageTransition>
            <div className="min-h-screen bg-[#FDFCFE]">
               {/* Lucid Art Hero */}
               <section className="relative min-h-[90vh] flex items-center overflow-hidden bg-white">
                  {/* Dynamic Mesh Gradient Background */}
                  <div className="absolute inset-0 z-0">
                     <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/5 blur-[120px] animate-pulse" />
                     <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] rounded-full bg-rose-500/5 blur-[100px] animate-bounce" style={{ animationDuration: '8s' }} />
                     <div className="absolute top-[5%] left-[40%] w-[20%] h-[20%] rounded-full bg-[#00689D]/10 blur-[80px]" />
                  </div>

                  <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-16 items-center relative z-10 py-20">
                     <div className="space-y-10 text-center md:text-left">
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
                           <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-6">
                              <Badge className="bg-primary/5 text-primary border-none rounded-full px-5 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] shadow-inner">
                                 Governo de Santa Quitéria
                              </Badge>
                              <Badge className="bg-[#C3192D]/10 text-[#C3192D] border-none rounded-full px-4 py-1.5 text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5">
                                 <GraduationCap className="h-3 w-3" /> ODS 4
                              </Badge>
                              <Badge className="bg-[#E11484]/10 text-[#E11484] border-none rounded-full px-4 py-1.5 text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5">
                                 <Users className="h-3 w-3" /> ODS 10
                              </Badge>
                           </div>
                           <h1 className="text-6xl md:text-8xl font-black text-foreground tracking-tighter leading-[0.9] mb-8">
                              {heroTitle.split(" ").map((w, i) => i === 1 ? <span key={i} className="text-primary block">{w}</span> : <span key={i}>{w} </span>)}
                           </h1>
                           <p className="text-xl md:text-2xl text-muted-foreground font-medium max-w-xl leading-relaxed">
                              {heroSubtitle}. Um processo 100% digital, seguro e focado no futuro de quem você ama.
                           </p>
                        </motion.div>

                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }} className="flex flex-col sm:flex-row gap-5 justify-center md:justify-start">
                           <Button aria-label="Iniciar formulário de pré-matrícula digital" onClick={() => setMode("form")} size="lg" className="h-16 px-10 bg-[#00689D] text-white hover:bg-[#003B5C] rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl hover:shadow-2xl transition-all active:scale-95 group border-none">
                              <Globe className="mr-3 h-5 w-5" aria-hidden="true" /> Iniciar Matrícula Digital
                           </Button>
                           <Button aria-label="Autenticar usando conta Gov.br" onClick={() => setMode("form")} variant="outline" size="lg" className="h-16 px-10 rounded-[2rem] border-primary/20 bg-white/50 backdrop-blur-md text-primary font-black text-xs uppercase tracking-widest hover:bg-white shadow-soft transition-all flex items-center gap-3">
                              <Fingerprint className="h-5 w-5 text-indigo-600" aria-hidden="true" /> Entrar com Gov.br
                           </Button>
                        </motion.div>

                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.4 }} className="flex items-center gap-8 justify-center md:justify-start text-muted-foreground/40 font-black text-[10px] uppercase tracking-widest">
                           <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Dados Criptografados</span>
                           <span className="flex items-center gap-2"><Globe className="h-4 w-4" /> Nuvem Federada</span>
                        </motion.div>
                     </div>

                     <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1, type: "spring" }} className="relative hidden md:block">
                        <div className="absolute -inset-4 bg-gradient-to-tr from-primary/20 via-indigo-500/20 to-rose-500/20 rounded-[4rem] blur-3xl opacity-30 animate-pulse" />
                        <div className="relative bg-white/40 backdrop-blur-2xl rounded-[4rem] p-12 border border-white/20 shadow-2xl relative overflow-hidden group">
                           <div className="absolute top-0 right-0 p-8">
                              <div className="w-16 h-16 rounded-[1.5rem] bg-primary/10 flex items-center justify-center text-primary group-hover:rotate-12 transition-transform">
                                 <GraduationCap className="h-8 w-8" aria-hidden="true" />
                              </div>
                           </div>
                           <img src={heroImg} alt="Ilustração representativa da educação digital conectada" className="w-full max-w-[400px] mx-auto drop-shadow-2xl brightness-110" />
                           <div className="mt-8 space-y-4">
                              <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-primary/40">
                                 <span>Sincronização 2026</span>
                                 <span>98% Pronto</span>
                              </div>
                              <div className="h-2 rounded-full bg-primary/5 overflow-hidden">
                                 <motion.div initial={{ width: 0 }} animate={{ width: "98%" }} transition={{ duration: 2, delay: 1 }} className="h-full bg-primary shadow-[0_0_15px_rgba(99,102,241,0.5)]" />
                              </div>
                           </div>
                        </div>
                     </motion.div>
                  </div>
               </section>

               {/* Info Cards Lucid Art */}
               <section className="max-w-7xl mx-auto px-6 py-32">
                  <div className="text-center mb-20 space-y-4">
                     <Badge className="bg-primary/5 text-primary border-none rounded-full px-5 py-1 text-[10px] font-black uppercase tracking-widest shadow-inner">Inovação em Governo Digital</Badge>
                     <h2 className="text-4xl md:text-6xl font-black text-foreground tracking-tighter uppercase leading-[0.9]">Cidadania em <br /><span className="text-primary italic">Alta Definição</span></h2>
                     <p className="text-muted-foreground font-medium max-w-2xl mx-auto italic text-lg opacity-80">Conectando a administração pública aos objetivos globais de desenvolvimento sustentável.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                     {infoCards.map((c: any, i: number) => {
                        const Icon = iconMap[c.icon] || Info;
                        return (
                           <motion.div key={i} whileHover={{ y: -10 }} className="p-8 rounded-[3rem] bg-white border border-primary/5 shadow-soft hover:shadow-premium transition-all group overflow-hidden relative">
                              <div className="w-16 h-16 rounded-[1.5rem] bg-primary/5 flex items-center justify-center mb-8 group-hover:rotate-6 transition-transform relative z-10" style={{ color: c.color }}>
                                 <Icon className="h-8 w-8" />
                              </div>
                              <h3 className="text-xl font-black text-foreground uppercase tracking-tighter mb-4 relative z-10">{c.title}</h3>
                              <ul className="space-y-2 relative z-10">
                                 {c.lines.map((l: string, idx: number) => (
                                    <li key={idx} className="text-xs text-muted-foreground font-bold tracking-tight opacity-70 flex items-center gap-2">
                                       <div className="w-1.5 h-1.5 rounded-full bg-primary/20" /> {l}
                                    </li>
                                 ))}
                              </ul>
                              <Sparkles className="absolute -right-8 -top-8 h-32 w-32 text-primary/5 group-hover:rotate-45 transition-transform" />
                           </motion.div>
                        );
                     })}
                  </div>
               </section>

               {/* Institutional Banner Lucid Art */}
               <section className="max-w-7xl mx-auto px-6 py-20 pb-40">
                  <div className="bg-gradient-to-br from-primary via-indigo-600 to-indigo-800 rounded-[4rem] p-16 md:p-24 text-center md:text-left flex flex-col md:flex-row items-center gap-16 relative overflow-hidden shadow-2xl">
                     <div className="absolute inset-0 opacity-10">
                        <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full blur-[100px]" />
                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-200 rounded-full blur-[80px]" />
                     </div>

                     <div className="relative z-10 space-y-8 flex-1">
                        <h2 className="text-5xl md:text-7xl font-black text-white tracking-tighter leading-[0.9] uppercase">
                           O Saber não pode <br /><span className="text-indigo-200">Esperar.</span>
                        </h2>
                        <p className="text-white/70 text-lg md:text-xl font-medium max-w-xl italic">
                           "A educação é o único caminho para a liberdade intelectual e progresso social. Em Santa Quitéria, conectamos tecnologia e afeto."
                        </p>
                        <Button aria-label="Fazer a pré-matrícula escolar agora preenchendo o formulário digital" onClick={() => setMode("form")} className="h-16 px-12 bg-white text-primary rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl hover:bg-white/90 active:scale-95 transition-all">
                           Fazer Pré-Matrícula Agora
                        </Button>
                     </div>

                     <div className="relative z-10 shrink-0">
                        <div className="w-64 h-64 rounded-[4rem] bg-white/10 backdrop-blur-xl flex items-center justify-center p-8 border border-white/20 group hover:rotate-3 transition-transform">
                           <Landmark className="h-32 w-32 text-white/40 group-hover:text-white transition-colors" />
                        </div>
                     </div>
                  </div>
               </section>

               {/* Footer Lucid Art */}
               <footer className="bg-white border-t border-primary/5 py-20">
                  <div className="max-w-7xl mx-auto px-6 text-center space-y-10">
                     <div className="flex justify-center gap-10">
                        <GraduationCap className="h-8 w-8 text-primary/20" />
                        <Building2 className="h-8 w-8 text-primary/20" />
                        <Compass className="h-8 w-8 text-primary/20" />
                     </div>
                     <div className="space-y-4">
                        <p className="text-xl font-black text-foreground uppercase tracking-widest">{footerText}</p>
                        <p className="text-xs text-muted-foreground font-black uppercase tracking-[0.4em] opacity-40">Santa Quitéria • Ceará • Brasil</p>
                     </div>
                     <div className="pt-10 flex flex-col md:flex-row items-center justify-between gap-6 border-t border-primary/5 text-[9px] font-black text-muted-foreground/40 uppercase tracking-[0.2em]">
                        <span>© 2026 SigEscolar Platform — Camada de Acesso Público</span>
                        <div className="flex gap-8">
                           <a href="#" aria-label="Ler os Termos de Uso" className="hover:text-primary transition-colors">Termos de Uso</a>
                           <a href="#" aria-label="Ler a Política de Privacidade" className="hover:text-primary transition-colors">Privacidade</a>
                        </div>
                     </div>
                  </div>
               </footer>
            </div>
         </PageTransition>
      );
   }

   // ─── CONSULTA DE PROTOCOLO ────────────────────────────────────
   if (mode === "lookup") {
      const statusSteps = [
         { key: "Aguardando", label: "Recebido", icon: ClipboardList, color: "#6366F1" },
         { key: "Chamado", label: "Convocado", icon: MessageSquare, color: "#8B5CF6" },
         { key: "Matriculado", label: "Finalizado", icon: CheckCircle2, color: "#10B981" },
      ];
      const currentIdx = lookupResult ? statusSteps.findIndex(s => s.key === lookupResult.status) : -1;
      const isRejected = lookupResult?.status === "Indeferido" || lookupResult?.status === "Desistente";

      return (
         <PageTransition>
            <div className="min-h-screen bg-[#FDFCFE] flex items-center justify-center p-6 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-fixed opacity-[0.98]">
               <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-xl">
                  <Card className="border-primary/5 shadow-2xl bg-white/70 backdrop-blur-2xl rounded-[3rem] overflow-hidden">
                     <div className="p-12 text-center border-b border-primary/5 bg-primary/[0.02]">
                        <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 mx-auto mb-6">
                           <Search className="h-12 w-12" />
                        </div>
                        <CardTitle className="text-3xl font-black text-foreground tracking-tighter uppercase">Rastreamento de Vaga</CardTitle>
                        <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest mt-2">Auditando protocolo na nuvem federada</p>
                     </div>

                     <CardContent className="p-12 space-y-8">
                        <div className="space-y-3">
                           <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1" htmlFor="protocol-input">Protocolo de Registro</Label>
                           <div className="relative group">
                              <Fingerprint className="absolute left-6 top-1/2 -translate-y-1/2 h-6 w-6 text-primary/20 group-focus-within:text-primary transition-all" aria-hidden="true" />
                              <Input id="protocol-input" aria-label="Digite seu protocolo de registro" value={lookupProtocol} onChange={e => setLookupProtocol(e.target.value.toUpperCase())} placeholder="PRE-2026-XXXXX" className="h-16 pl-16 rounded-[1.5rem] bg-white/60 border-primary/5 focus:ring-primary/10 font-black text-xl tracking-[0.2em]" />
                           </div>
                        </div>

                        <Button aria-label="Auditar o status do registro escolar" onClick={handleLookup} className="w-full h-16 bg-primary text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-premium hover:shadow-2xl transition-all">
                           Auditar Status do Aluno
                        </Button>

                        <AnimatePresence>
                           {lookupResult && !isRejected && (
                              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-8 rounded-[2rem] bg-primary/[0.03] border border-primary/5 space-y-8">
                                 <div className="text-center">
                                    <p className="text-[9px] text-primary/40 font-black uppercase tracking-widest mb-1">Identificação do Estudante</p>
                                    <h3 className="text-xl font-black text-foreground tracking-tight">{lookupResult.student_name}</h3>
                                    <Badge className="mt-2 bg-primary/10 text-primary border-none text-[9px] font-black uppercase px-3">{lookupResult.desired_grade}</Badge>
                                 </div>

                                 <div className="grid grid-cols-3 gap-2">
                                    {statusSteps.map((s, i) => {
                                       const reached = i <= currentIdx;
                                       const _isCurrent = i === currentIdx;
                                       return (
                                          <div key={i} className="flex flex-col items-center gap-3">
                                             <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-700 shadow-inner", reached ? "bg-primary text-white shadow-lg" : "bg-primary/5 text-primary/20")}>
                                                <s.icon className="h-6 w-6" />
                                             </div>
                                             <span className={cn("text-[9px] font-black uppercase tracking-widest text-center", reached ? "text-primary" : "text-muted-foreground/30")}>{s.label}</span>
                                          </div>
                                       );
                                    })}
                                 </div>

                                 <div className="flex justify-center">
                                    <div className="px-6 py-3 rounded-2xl bg-white shadow-soft border border-primary/5 text-center">
                                       <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Posição na Fila Digital</p>
                                       <p className="text-2xl font-black text-primary tracking-tighter">{lookupResult.position_in_queue || "—"}º</p>
                                    </div>
                                 </div>
                              </motion.div>
                           )}
                        </AnimatePresence>

                        <Button variant="ghost" onClick={() => setMode("landing")} className="w-full h-12 font-black text-[10px] uppercase tracking-widest text-muted-foreground hover:text-primary">← Retornar ao Portal Principal</Button>
                     </CardContent>
                  </Card>
               </motion.div>
            </div>
         </PageTransition>
      );
   }

   // ─── SUCESSO ──────────────────────────────────────────────────
   if (mode === "success" && protocol) {
      return (
         <PageTransition>
            <div className="min-h-screen bg-[#FDFCFE] flex items-center justify-center p-6">
               <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-lg text-center space-y-10">
                  <div className="relative inline-block">
                     <div className="absolute inset-0 bg-primary/20 blur-3xl animate-pulse" />
                     <div className="relative w-32 h-32 mx-auto rounded-[3rem] bg-primary flex items-center justify-center text-white shadow-2xl">
                        <CheckCircle2 className="h-16 w-16" />
                     </div>
                  </div>

                  <div className="space-y-4">
                     <h2 className="text-4xl font-black text-foreground tracking-tighter uppercase leading-none">Matrícula Registrada!</h2>
                     <p className="text-muted-foreground font-medium italic">Sua solicitação foi enviada para processamento na rede municipal.</p>
                  </div>

                  <div className="p-12 rounded-[3.5rem] bg-white border border-primary/5 shadow-premium space-y-6">
                     <div className="space-y-1">
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-40">Identificador Vital de Protocolo</p>
                        <p className="text-5xl font-black text-primary tracking-tighter select-all">{protocol}</p>
                     </div>
                     <Badge className="bg-primary/5 text-primary border-none rounded-full px-5 py-1 text-[9px] font-black uppercase tracking-widest">Auditado via Blockchain SigEscolar</Badge>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                     <Button aria-label="Visualizar a fila de chamadas em tempo real" onClick={() => { setMode("lookup"); setLookupProtocol(protocol); }} className="h-16 bg-primary text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-premium hover:shadow-2xl transition-all">
                        Visualizar Fila em Tempo Real
                     </Button>
                     <Button aria-label="Iniciar um novo cadastro de matrícula" variant="ghost" onClick={resetForm} className="h-14 font-black text-xs uppercase tracking-widest text-muted-foreground hover:text-primary">Iniciar Novo Cadastro</Button>
                  </div>
               </motion.div>
            </div>
         </PageTransition>
      );
   }

   // ─── FORMULÁRIO MULTI-STEP LUCID ART ──────────────────────────
   return (
      <PageTransition>
         <div className="min-h-screen bg-[#FDFCFE] pb-32">
            {/* Dynamic Nav Header */}
            <div className="sticky top-0 z-50 bg-white/70 backdrop-blur-md border-b border-primary/5 px-6 h-20 flex items-center justify-between">
               <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-lg">
                     <School className="h-6 w-6" />
                  </div>
                  <span className="text-sm font-black text-foreground uppercase tracking-widest hidden sm:block">Matrícula Digital 2026</span>
               </div>

               <div className="flex items-center gap-2">
                  {[1, 2, 3, 4].map(s => (
                     <div key={s} className={cn("h-1.5 w-12 rounded-full transition-all duration-700", s <= step ? "bg-primary shadow-[0_0_10px_rgba(99,102,241,0.3)]" : "bg-primary/10")} />
                  ))}
               </div>

               <Button variant="ghost" onClick={resetForm} className="text-[10px] font-black uppercase tracking-widest">Sair</Button>
            </div>

            <div className="max-w-4xl mx-auto px-6 pt-16 space-y-12">
               {/* Gov.br EFGD Alignment Section */}
               <div className="bg-white/60 backdrop-blur-xl p-10 rounded-[3rem] border border-primary/5 shadow-premium space-y-8 group hover:bg-white transition-all duration-500">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                     <div className="space-y-2">
                        <div className="flex items-center gap-2 mb-2">
                           <Badge className="bg-[#003B5C] text-white border-none rounded-full px-3 py-0.5 text-[8px] font-black uppercase tracking-widest shadow-lg">EFGD 2024-2027</Badge>
                           <span className="h-1 w-1 rounded-full bg-slate-300" />
                           <ShieldCheck className="h-4 w-4 text-emerald-500 animate-pulse" />
                        </div>
                        <h2 className="text-3xl font-black text-slate-950 uppercase tracking-tighter leading-none">Identidade Digital Única</h2>
                        <p className="text-xs text-slate-500 font-bold max-w-xl leading-relaxed italic opacity-70">
                           Sincronize sua conta GOV.BR para preenchimento automático via CIN. Níveis Prata e Ouro são recomendados para validade jurídica plena.
                        </p>
                     </div>
                     <div className="flex items-center gap-3">
                        {["Bronze", "Prata", "Ouro"].map((level) => (
                           <TooltipProvider key={level}>
                              <Tooltip>
                                 <TooltipTrigger asChild>
                                    <div className={cn(
                                       "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all cursor-help",
                                       level === "Ouro" ? "bg-amber-100 text-amber-700 border-amber-200" :
                                          level === "Prata" ? "bg-slate-100 text-slate-600 border-slate-200" :
                                             "bg-orange-50 text-orange-600 border-orange-100 opacity-40 shadow-inner"
                                    )}>
                                       {level}
                                    </div>
                                 </TooltipTrigger>
                                 <TooltipContent className="bg-white border-primary/10 text-[10px] font-black uppercase tracking-widest text-slate-950 shadow-xl p-4">
                                    {level === "Ouro" ? "Acesso Total e Assinatura Eletrônica Liberada." :
                                       level === "Prata" ? "Acesso a Serviços Públicos Digitais." :
                                          "Acesso Básico. Requer validação para assinatura escolar."}
                                 </TooltipContent>
                              </Tooltip>
                           </TooltipProvider>
                        ))}
                     </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4">
                     <Button
                        aria-label="Conectar usando a plataforma Gov.br"
                        onClick={() => toast.success("Simulando Autenticação GOV.BR...", {
                           description: "Sincronizando dados da Base Nacional de Estudantes e CIN (Carteira de Identidade Nacional)."
                        })}
                        className="h-20 w-full bg-[#003B5C] text-white hover:bg-black px-12 rounded-[25rem] font-black text-xs uppercase tracking-[0.25em] shadow-2xl transition-all active:scale-95 flex items-center justify-center gap-4 group"
                     >
                        <ShieldCheck className="h-7 w-7 group-hover:scale-110 transition-transform text-emerald-400" aria-hidden="true" />
                        Conectar via GOV.BR
                     </Button>
                     <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center px-4 leading-relaxed max-w-[200px]">
                        Governo Digital: Simples, Seguro e Sustentável.
                     </p>
                  </div>
               </div>
               <div className="text-center space-y-4">
                  <Badge className="bg-primary/5 text-primary border-none rounded-full px-5 py-1 text-[10px] font-black uppercase tracking-widest">Módulo de Cadastramento</Badge>
                  <h2 className="text-4xl md:text-6xl font-black text-foreground tracking-tighter uppercase leading-none">
                     Passo <span className="text-primary">{step}</span> de 4
                  </h2>
                  <p className="text-muted-foreground font-medium italic">
                     {step === 1 ? "Iniciação com dados biográficos do estudante" :
                        step === 2 ? "Vínculos de responsabilidade legal" :
                           step === 3 ? "Processamento e auditoria de documentos" :
                              "Consolidação final dos dados transacionais"}
                  </p>
               </div>

               <Card className="border-primary/5 shadow-premium bg-white rounded-[3rem] overflow-hidden">
                  <CardContent className="p-10 md:p-16 space-y-12">
                     <AnimatePresence mode="wait">
                        {step === 1 && (
                           <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-10">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                 <div className="space-y-3">
                                    <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">Nome Completo do Aluno *</Label>
                                    <Input value={student.name} onChange={e => setStudent({ ...student, name: e.target.value })} className="h-16 rounded-[1.5rem] bg-primary/[0.01] border-primary/5 focus:ring-primary/10 font-bold" />
                                 </div>
                                 <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-3">
                                       <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">Nascimento *</Label>
                                       <Input type="date" value={student.birth_date} onChange={e => setStudent({ ...student, birth_date: e.target.value })} className="h-16 rounded-[1.5rem] bg-primary/[0.01] border-primary/5 focus:ring-primary/10 font-bold" />
                                    </div>
                                    <div className="space-y-3">
                                       <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">CPF (Opcional)</Label>
                                       <Input value={student.cpf} onChange={e => setStudent({ ...student, cpf: formatCPF(e.target.value) })} className="h-16 rounded-[1.5rem] bg-primary/[0.01] border-primary/5 focus:ring-primary/10 font-bold" />
                                    </div>
                                 </div>
                                 <div className="space-y-3">
                                    <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">Identidade de Gênero</Label>
                                    <Select value={student.gender} onValueChange={v => setStudent({ ...student, gender: v })}>
                                       <SelectTrigger className="h-16 rounded-[1.5rem] bg-primary/[0.01] border-primary/5 font-bold"><SelectValue placeholder="Selecione" /></SelectTrigger>
                                       <SelectContent className="rounded-[1.5rem] border-primary/10"><SelectItem value="Masculino">Masculino</SelectItem><SelectItem value="Feminino">Feminino</SelectItem></SelectContent>
                                    </Select>
                                 </div>
                                 <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-3">
                                       <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">Série *</Label>
                                       <Select value={student.grade} onValueChange={v => setStudent({ ...student, grade: v })}>
                                          <SelectTrigger className="h-16 rounded-[1.5rem] bg-primary/[0.01] border-primary/5 font-bold"><SelectValue placeholder="Série" /></SelectTrigger>
                                          <SelectContent className="rounded-[1.5rem] border-primary/10">{grades.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                                       </Select>
                                    </div>
                                    <div className="space-y-3">
                                       <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">Turno *</Label>
                                       <Select value={student.shift} onValueChange={v => setStudent({ ...student, shift: v })}>
                                          <SelectTrigger className="h-16 rounded-[1.5rem] bg-primary/[0.01] border-primary/5 font-bold"><SelectValue placeholder="Turno" /></SelectTrigger>
                                          <SelectContent className="rounded-[1.5rem] border-primary/10">{shifts.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                                       </Select>
                                    </div>
                                 </div>
                              </div>

                              <div className="space-y-3">
                                 <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">Unidade Escolar de Preferência</Label>
                                 <Select value={student.school_id} onValueChange={v => setStudent({ ...student, school_id: v })}>
                                    <SelectTrigger className="h-16 rounded-[1.5rem] bg-primary/[0.01] border-primary/5 font-bold"><SelectValue placeholder="Selecione a escola mais próxima" /></SelectTrigger>
                                    <SelectContent className="rounded-[1.5rem] border-primary/10">{schools?.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                                 </Select>
                              </div>

                              <div className={cn("p-8 rounded-[2.5rem] border transition-all duration-700", specialNeeds.has_special_needs ? "bg-rose-50/50 border-rose-500/20" : "bg-primary/[0.01] border-primary/5")}>
                                 <div className="flex items-center gap-4 mb-6">
                                    <Checkbox checked={specialNeeds.has_special_needs} onCheckedChange={v => setSpecialNeeds(prev => ({ ...prev, has_special_needs: !!v }))} id="special-needs" className="h-6 w-6 rounded-lg data-[state=checked]:bg-rose-500" />
                                    <Label htmlFor="special-needs" className="text-sm font-black uppercase tracking-tight cursor-pointer">Protocolo de Necessidades Especiais (Inclusão)</Label>
                                 </div>
                                 {specialNeeds.has_special_needs && (
                                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} className="space-y-6 pt-6 border-t border-rose-500/10">
                                       <p className="text-[10px] text-rose-600 font-bold uppercase tracking-widest leading-relaxed italic">
                                          ✨ Matrícula inclusiva garantida conforme Lei 13.146/2015. Nos ajude a preparar o acolhimento perfeito.
                                       </p>
                                       <div className="flex flex-wrap gap-2">
                                          {["TEA", "TDAH", "PcD", "Altas Habilidades", "Outro"].map(type => (
                                             <Badge key={type} onClick={() => setSpecialNeeds(prev => ({ ...prev, special_needs_type: prev.special_needs_type.includes(type) ? prev.special_needs_type.filter(t => t !== type) : [...prev.special_needs_type, type] }))}
                                                className={cn("h-10 px-6 rounded-2xl cursor-pointer text-[10px] font-black uppercase tracking-widest transition-all", specialNeeds.special_needs_type.includes(type) ? "bg-rose-500 text-white shadow-lg" : "bg-white text-rose-600 border-rose-500/20")}>
                                                {type}
                                             </Badge>
                                          ))}
                                       </div>
                                       <Textarea value={specialNeeds.disability_description} onChange={e => setSpecialNeeds(prev => ({ ...prev, disability_description: e.target.value }))} placeholder="Descreva brevemente para nossa equipe multidisciplinar..." className="bg-white/60 border-rose-500/10 rounded-2xl min-h-[100px]" />
                                    </motion.div>
                                 )}
                              </div>
                           </motion.div>
                        )}

                        {step === 2 && (
                           <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-10">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                 <div className="space-y-3">
                                    <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">Nome do Responsável Legal *</Label>
                                    <Input value={guardian.name} onChange={e => setGuardian({ ...guardian, name: e.target.value })} className="h-16 rounded-[1.5rem] bg-primary/[0.01] border-primary/5 focus:ring-primary/10 font-bold" />
                                 </div>
                                 <div className="space-y-3">
                                    <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">CPF do Responsável *</Label>
                                    <Input value={guardian.cpf} onChange={e => setGuardian({ ...guardian, cpf: formatCPF(e.target.value) })} className="h-16 rounded-[1.5rem] bg-primary/[0.01] border-primary/5 focus:ring-primary/10 font-bold" />
                                 </div>
                                 <div className="space-y-3">
                                    <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">WhatsApp / Telefone *</Label>
                                    <Input value={guardian.phone} onChange={e => setGuardian({ ...guardian, phone: formatPhone(e.target.value) })} className="h-16 rounded-[1.5rem] bg-primary/[0.01] border-primary/5 focus:ring-primary/10 font-bold" />
                                 </div>
                                 <div className="space-y-3">
                                    <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">E-mail de Contato (Opcional)</Label>
                                    <Input value={guardian.email} onChange={e => setGuardian({ ...guardian, email: e.target.value })} className="h-16 rounded-[1.5rem] bg-primary/[0.01] border-primary/5 focus:ring-primary/10 font-bold" />
                                 </div>
                              </div>
                              <div className="space-y-3">
                                 <Label className="text-[10px] font-black uppercase tracking-widest text-primary/40 ml-1">Endereço de Residência / Localização</Label>
                                 <Textarea value={guardian.address} onChange={e => setGuardian({ ...guardian, address: e.target.value })} className="bg-primary/[0.01] border-primary/5 rounded-[1.5rem] min-h-[120px] font-bold" />
                              </div>
                           </motion.div>
                        )}

                        {step === 3 && (
                           <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-12">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                                 {[
                                    { id: "birth_certificate", label: "Certidão de Nascimento", icon: FileText },
                                    { id: "proof_of_address", label: "Provante de Residência", icon: MapPin },
                                    { id: "vaccination_card", label: "Cartão de Vacina", icon: ShieldCheck },
                                    { id: "photo", label: "Foto do Estudante (3x4)", icon: Smartphone },
                                 ].map(doc => (
                                    <div key={doc.id} className="relative group/doc">
                                       <div className={cn("p-8 rounded-[2.5rem] border-2 border-dashed transition-all flex flex-col items-center justify-center text-center gap-4 h-56 relative overflow-hidden",
                                          (documents as any)[`${doc.id}_url`] ? "bg-emerald-50/50 border-emerald-500/20" : "bg-primary/[0.01] border-primary/10 hover:border-primary/30")}>
                                          <div className={cn("w-16 h-16 rounded-3xl flex items-center justify-center shadow-inner transition-transform group-hover/doc:scale-110",
                                             (documents as any)[`${doc.id}_url`] ? "bg-emerald-500 text-white" : "bg-primary/5 text-primary/40")}>
                                             <doc.icon className="h-8 w-8" />
                                          </div>
                                          <div>
                                             <p className="text-[11px] font-black uppercase tracking-widest leading-none mb-1">{(documents as any)[`${doc.id}_url`] ? "Enviado com Sucesso" : doc.label}</p>
                                             <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-tighter">Máx. 10MB • JPG/PNG/PDF</p>
                                          </div>

                                          <input type="file" onChange={e => e.target.files?.[0] && uploadDocument(e.target.files[0], doc.id)} className="absolute inset-0 opacity-0 cursor-pointer" disabled={!!uploading} />

                                          {uploading === doc.id && (
                                             <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center">
                                                <Loader2 className="h-8 w-8 text-primary animate-spin" />
                                             </div>
                                          )}

                                          {(documents as any)[`${doc.id}_url`] && (
                                             <div className="absolute top-4 right-4 bg-emerald-500 text-white rounded-full p-1 shadow-lg">
                                                <CheckCircle className="h-4 w-4" />
                                             </div>
                                          )}
                                       </div>
                                    </div>
                                 ))}
                              </div>
                              <div className="p-6 rounded-[2rem] bg-indigo-50/50 border border-indigo-100/50 text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-4 italic italic">
                                 <Info className="h-5 w-5 shrink-0" />
                                 O envio dos documentos no ato da pré-matrícula agiliza o processo de classificação, mas pode ser complementado na secretaria da escola física.
                              </div>
                           </motion.div>
                        )}

                        {step === 4 && (
                           <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-12">
                              <div className="bg-primary/5 rounded-[3rem] p-12 space-y-10 border border-primary/5">
                                 <div className="space-y-6">
                                    <h4 className="text-[10px] font-black uppercase tracking-widest text-primary/40 border-b border-primary/5 pb-2">Dossier Consolidado</h4>
                                    <div className="grid grid-cols-2 gap-x-12 gap-y-6 font-bold text-sm">
                                       <div><p className="text-[9px] text-muted-foreground uppercase mb-1">Estudante</p><p className="tracking-tight">{student.name}</p></div>
                                       <div><p className="text-[9px] text-muted-foreground uppercase mb-1">Série/Turno</p><p className="tracking-tight">{student.grade} ({student.shift})</p></div>
                                       <div><p className="text-[9px] text-muted-foreground uppercase mb-1">Responsável</p><p className="tracking-tight">{guardian.name}</p></div>
                                       <div><p className="text-[9px] text-muted-foreground uppercase mb-1">WhatsApp</p><p className="tracking-tight">{guardian.phone}</p></div>
                                    </div>
                                 </div>

                                 <div className="flex items-start gap-4 p-8 rounded-[2rem] bg-white border border-primary/10 shadow-sm">
                                    <Checkbox checked={accepted} onCheckedChange={v => setAccepted(!!v)} id="terms" className="h-6 w-6 mt-1 rounded-lg data-[state=checked]:bg-primary" />
                                    <Label htmlFor="terms" className="text-xs font-bold leading-relaxed cursor-pointer opacity-70">
                                       Declaro sob as penas da lei que as informações fornecidas são verídicas. Estou ciente de que a pré-matrícula NÃO garante a vaga imediata, estando sujeita à disponibilidade e conformidade documental.
                                    </Label>
                                 </div>
                              </div>
                           </motion.div>
                        )}
                     </AnimatePresence>

                     <div className="pt-10 flex border-t border-primary/5 gap-6">
                        {step > 1 && (
                           <Button variant="ghost" onClick={() => setStep(step - 1)} className="h-16 px-10 rounded-[2rem] font-black text-[10px] uppercase tracking-widest text-muted-foreground">Voltar</Button>
                        )}
                        <Button onClick={() => step < 4 ? setStep(step + 1) : handleSubmit()} disabled={saving || (step === 1 && (!student.name || !student.grade || !student.shift)) || (step === 2 && (!guardian.name || !guardian.cpf || !guardian.phone))}
                           className={cn("h-16 flex-1 rounded-[2.5rem] font-black text-xs uppercase tracking-[0.2em] shadow-premium hover:shadow-xl transition-all duration-500", step === 4 ? "bg-emerald-500 hover:bg-emerald-600 text-white" : "bg-primary text-white")}>
                           {saving ? "Processando Protocolo..." : step === 4 ? "Consolidar Inscrição" : "Avançar para Próxima Etapa"}
                        </Button>
                     </div>
                  </CardContent>
               </Card>
            </div>
         </div>
      </PageTransition>
   );
}
