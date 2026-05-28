import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSchoolSelector } from "@/hooks/useSchoolSelector";
import { SchoolSelector } from "@/components/professor/SchoolSelector";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, BookCheck, AlertTriangle, MessageSquare, Bell } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const QUICK_LINKS = [
  { label: "Biblioteca", icon: BookOpen, href: "/biblioteca" },
  { label: "Comunicados", icon: MessageSquare, href: "/comunicados" },
  { label: "Notificações", icon: Bell, href: "/notificacoes" },
];

export default function BibliotecarioDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { isMaster, schools, selectedSchoolId, setSelectedSchoolId, effectiveSchoolId } = useSchoolSelector();

  const { data: metrics, isLoading } = useQuery({
    queryKey: ["bibliotecario-metrics", effectiveSchoolId],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      const now = new Date();
      const curMonthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
      const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prevMonthStart = `${prevMonth.getFullYear()}-${String(prevMonth.getMonth() + 1).padStart(2, "0")}-01`;
      const prevMonthEnd = curMonthStart;

      let booksQuery = supabase.from("library_books").select("id, category", { count: "exact" }).eq("is_active", true);
      let activeLoansQuery = supabase.from("library_loans").select("id", { count: "exact", head: true }).eq("status", "Emprestado");
      let overdueQuery = supabase.from("library_loans").select("id", { count: "exact", head: true }).eq("status", "Emprestado").lt("due_date", today);
      let curLoansQuery = supabase.from("library_loans").select("id", { count: "exact", head: true }).gte("loan_date", curMonthStart);
      let prevLoansQuery = supabase.from("library_loans").select("id", { count: "exact", head: true }).gte("loan_date", prevMonthStart).lt("loan_date", prevMonthEnd);

      // Top books
      let topBooksQuery = supabase.from("library_loans").select("book_id, library_books(title)").eq("status", "Emprestado");

      if (effectiveSchoolId) {
        booksQuery = booksQuery.eq("school_id", effectiveSchoolId);
        activeLoansQuery = activeLoansQuery.eq("school_id", effectiveSchoolId);
        overdueQuery = overdueQuery.eq("school_id", effectiveSchoolId);
        curLoansQuery = curLoansQuery.eq("school_id", effectiveSchoolId);
        prevLoansQuery = prevLoansQuery.eq("school_id", effectiveSchoolId);
        topBooksQuery = topBooksQuery.eq("school_id", effectiveSchoolId);
      }

      const [booksRes, loansRes, overdueRes, curLoansRes, prevLoansRes, topBooksRes] = await Promise.all([
        booksQuery, activeLoansQuery, overdueQuery, curLoansQuery, prevLoansQuery, topBooksQuery,
      ]);

      // Books by category
      const catMap = new Map<string, number>();
      for (const b of booksRes.data ?? []) {
        const cat = b.category || "Geral";
        catMap.set(cat, (catMap.get(cat) || 0) + 1);
      }
      const booksByCategory = Array.from(catMap.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 6);

      // Top 5 most loaned books
      const bookCount = new Map<string, { title: string; count: number }>();
      for (const loan of topBooksRes.data ?? []) {
        const title = (loan.library_books as any)?.title || "Sem título";
        const id = loan.book_id || title;
        const entry = bookCount.get(id) || { title, count: 0 };
        entry.count++;
        bookCount.set(id, entry);
      }
      const topBooks = Array.from(bookCount.values()).sort((a, b) => b.count - a.count).slice(0, 5);

      const curLoans = curLoansRes.count ?? 0;
      const prevLoans = prevLoansRes.count ?? 0;
      const loansDiff = curLoans - prevLoans;

      return {
        books: booksRes.count ?? 0,
        activeLoans: loansRes.count ?? 0,
        overdue: overdueRes.count ?? 0,
        booksByCategory,
        topBooks,
        loansTrend: prevLoans > 0 ? { value: `${Math.abs(loansDiff)}`, direction: loansDiff > 0 ? "up" as const : loansDiff < 0 ? "down" as const : "neutral" as const } : undefined,
      };
    },
  });

  const firstName = profile?.full_name?.split(" ")[0] || "Bibliotecário(a)";

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Olá, {firstName}! 📚</h1>
        <p className="text-muted-foreground">Painel da Biblioteca — gerencie acervo e empréstimos.</p>
      </div>

      {isMaster && schools && (
        <SchoolSelector schools={schools} value={selectedSchoolId} onChange={setSelectedSchoolId} />
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard title="Total de Livros" value={metrics?.books ?? 0} icon={<BookOpen className="h-6 w-6 text-primary" />} borderColor="border-l-primary" />
        <MetricCard
          title="Empréstimos Ativos"
          value={metrics?.activeLoans ?? 0}
          icon={<BookCheck className="h-6 w-6 text-accent" />}
          borderColor="border-l-accent"
          trend={metrics?.loansTrend}
        />
        <MetricCard
          title="Livros Atrasados"
          value={metrics?.overdue ?? 0}
          icon={<AlertTriangle className="h-6 w-6 text-destructive" />}
          borderColor="border-l-destructive"
          valueColor={metrics?.overdue ? "text-destructive" : undefined}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {metrics?.booksByCategory && metrics.booksByCategory.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-lg">Acervo por Categoria</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={metrics.booksByCategory} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {metrics?.topBooks && metrics.topBooks.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-lg">📖 Livros Mais Emprestados</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {metrics.topBooks.map((book, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-primary w-5">{i + 1}º</span>
                      <span className="text-sm font-medium truncate">{book.title}</span>
                    </div>
                    <span className="text-xs font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-full">{book.count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-3">Acesso Rápido</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {QUICK_LINKS.map(link => (
            <Card key={link.href} className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => navigate(link.href)}>
              <CardContent className="p-6 flex flex-col items-center gap-3 text-center">
                <link.icon className="h-8 w-8 text-primary" />
                <span className="font-medium">{link.label}</span>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
