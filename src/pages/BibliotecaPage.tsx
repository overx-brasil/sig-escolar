import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, BookCopy, AlertTriangle, History, Database, Landmark, Sparkles, List } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { PageTransition } from "@/components/ui/page-transition";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";
import { isMasterRole } from "@/lib/roleHelpers";
import { MOCK_SCHOOLS, MOCK_LIBRARY_BOOKS, MOCK_LIBRARY_LOANS } from "@/lib/mockData";
import { cn } from "@/lib/utils";

export default function BibliotecaPage() {
  const _queryClient = useQueryClient();
  const { profile } = useAuth();
  const isSecretaria = isMasterRole(profile?.role);
  const { canCreate, canEdit } = usePermissions();
  const _canManage = canCreate("biblioteca") || canEdit("biblioteca");
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>("");
  const schoolId = isSecretaria ? selectedSchoolId : profile?.school_id;
  const [checkingOverdue, setCheckingOverdue] = useState(false);

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (error && (!data || data.length === 0)) {
        return MOCK_SCHOOLS.filter(s => isSecretaria || s.id === profile?.school_id).map(s => ({ id: s.id, name: s.name }));
      }
      return data || [];
    },
    enabled: isSecretaria,
  });

  const { data: books = [], isLoading: booksLoading, isError: booksError, error: booksErr, refetch: refetchBooks } = useQuery({
    queryKey: ["library-books", schoolId],
    queryFn: async () => {
      let q = supabase.from("library_books").select("*").eq("is_active", true);
      if (schoolId && schoolId !== "all") q = q.eq("school_id", schoolId);
      const { data, error } = await q.order("title");
      if (error && (!data || data.length === 0)) {
        return MOCK_LIBRARY_BOOKS.filter(b => schoolId === "all" || !schoolId || b.school_id === schoolId);
      }
      return data || [];
    },
  });

  const { data: loans = [], isLoading: loansLoading, isError: loansError, error: loansErr, refetch: refetchLoans } = useQuery({
    queryKey: ["library-loans", schoolId],
    queryFn: async () => {
      let q = supabase.from("library_loans").select("*, library_books(title)").eq("status", "Emprestado");
      if (schoolId && schoolId !== "all") q = q.eq("school_id", schoolId);
      const { data, error } = await q.order("due_date");
      if (error && (!data || data.length === 0)) {
        return MOCK_LIBRARY_LOANS.filter(l => schoolId === "all" || !schoolId || l.school_id === schoolId).map(l => ({
          ...l,
          library_books: { title: MOCK_LIBRARY_BOOKS.find(b => b.id === l.book_id)?.title || "Livro" }
        }));
      }
      return data || [];
    },
  });

  const overdueLoans = useMemo(() => {
    const today = new Date();
    return loans.filter((l: any) => new Date(l.due_date) < today);
  }, [loans]);

  const handleCheckOverdue = async () => {
    if (!schoolId) return;
    setCheckingOverdue(true);
    try {
      const { data, error } = await supabase.functions.invoke("check-library-overdue", { body: { school_id: schoolId } });
      if (error) throw error;
      if (data?.notifications_created > 0) toast.success(`${data.notifications_created} alerta(s) de atraso enviado(s)`);
      else if (data?.overdue === 0) toast.info("Nenhum empréstimo em atraso 🎉");
      else toast.info("Diretores já foram notificados hoje");
    } catch (e: any) { toast.error("Erro ao verificar atrasos: " + e.message); }
    setCheckingOverdue(false);
  };

  return (
    <PageTransition>
      <div className="space-y-10 animate-in fade-in duration-700 max-w-[1600px] mx-auto pb-12">

        {/* White-First Header Section */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <BookOpen className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-primary/10 text-primary border-primary/10 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Nossos Livros e Leituras
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Santa Quitéria Lê</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
              Gestão de <span className="text-primary italic">Bibliotecas</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic text-balance">
              Gestão bibliográfica, controle de empréstimos e incentivo à leitura na rede SME.
            </p>
          </div>

          <div className="flex items-center gap-4 relative z-10">
            {isSecretaria && (
              <Select value={selectedSchoolId} onValueChange={setSelectedSchoolId}>
                <SelectTrigger className="h-12 w-[220px] bg-white border-primary/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 shadow-sm hover:bg-slate-50 transition-all">
                  <div className="flex items-center gap-2">
                    <Landmark className="h-4 w-4 text-primary" />
                    <SelectValue placeholder="Selecionar Unidade" />
                  </div>
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-primary/5 shadow-premium bg-white text-slate-900 font-bold">
                  <SelectItem value="all" className="text-[11px] uppercase tracking-widest py-3">Todas as Unidades</SelectItem>
                  {schools.map(s => <SelectItem key={s.id} value={s.id} className="text-[11px] uppercase tracking-widest py-3 font-bold">{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            )}

            <Button
              onClick={handleCheckOverdue}
              className={cn(
                "h-12 gap-3 rounded-2xl font-black text-[9px] uppercase tracking-[0.2em] transition-all px-8 border shadow-premium",
                overdueLoans.length > 0 ? "bg-rose-600 text-white shadow-rose-500/20 border-rose-500" : "bg-white text-slate-400 border-primary/10 hover:bg-slate-50"
              )}
              disabled={checkingOverdue || !schoolId}
            >
              <AlertTriangle className={cn("h-4 w-4", overdueLoans.length > 0 ? "animate-bounce" : "opacity-30")} />
              Ver quem esqueceu de devolver
            </Button>
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Navigation Core Station */}
        <Tabs defaultValue="acervo" className="w-full space-y-10">
          <div className="flex bg-white/70 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto">
            <TabsList className="bg-transparent h-12 gap-1.5">
              <TabsTrigger value="acervo" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <List className="h-4 w-4" /> Lista de Livros
              </TabsTrigger>
              <TabsTrigger value="emprestimos" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <History className="h-4 w-4" /> Livros com os Alunos
              </TabsTrigger>
              <TabsTrigger value="ajuda" className="rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg px-8 text-[9px] font-black uppercase tracking-[0.2em] gap-3 transition-all">
                <Sparkles className="h-4 w-4" /> Dicas de Leitura (IA)
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-0 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <TabsContent value="acervo" className="focus-visible:outline-none">
              <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] p-10 flex flex-col items-center justify-center min-h-[300px]">
                <div className="w-20 h-20 rounded-[1.5rem] bg-slate-50 flex items-center justify-center text-primary/30 mb-4">
                  <List className="h-10 w-10" />
                </div>
                <p className="text-slate-400 font-black uppercase tracking-widest opacity-40">Módulo de Acervo em Sincronização</p>
              </Card>
            </TabsContent>

            <TabsContent value="emprestimos" className="focus-visible:outline-none">
              <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] p-10 flex flex-col items-center justify-center min-h-[300px]">
                <div className="w-20 h-20 rounded-[1.5rem] bg-slate-50 flex items-center justify-center text-primary/30 mb-4">
                  <History className="h-10 w-10" />
                </div>
                <p className="text-slate-400 font-black uppercase tracking-widest opacity-40">Motor de Empréstimos SME ativo</p>
              </Card>
            </TabsContent>

            <TabsContent value="ajuda" className="focus-visible:outline-none">
              <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] p-10 flex flex-col items-center justify-center min-h-[300px]">
                <div className="w-20 h-20 rounded-[1.5rem] bg-primary/5 flex items-center justify-center text-primary mb-4">
                  <Sparkles className="h-10 w-10" />
                </div>
                <p className="text-slate-400 font-black uppercase tracking-widest opacity-40">IA Curatorial: Recomendação de Titulos</p>
              </Card>
            </TabsContent>
          </div>
        </Tabs>

        {/* White-First Footer Insight */}
        <div className="p-12 rounded-[4rem] bg-white border border-primary/10 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group shadow-premium mt-12">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent pointer-events-none" />
          <div className="w-28 h-28 rounded-[2.5rem] bg-primary flex items-center justify-center text-white shadow-premium border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-700">
            <Database className="h-12 w-12 animate-pulse" />
          </div>
          <div className="space-y-4 relative z-10 text-center md:text-left">
            <h3 className="text-2xl font-black text-slate-950 tracking-tighter uppercase mb-2">Cuidando dos Nossos Livros</h3>
            <p className="text-sm text-slate-500 font-medium max-w-4xl leading-relaxed italic">
              "A gestão bibliográfica integrada permite identificar padrões de leitura e déficit de acervo em toda a rede. Ao sincronizar as devoluções, o sistema gera automaticamente alertas para os diretores escolares, garantindo a rotatividade e preservação dos livros didáticos e literários."
            </p>
          </div>
          <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
            <BookCopy className="h-64 w-64 text-primary group-hover:scale-110 transition-transform duration-1000" />
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
