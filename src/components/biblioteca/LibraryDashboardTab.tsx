import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { BookOpen, TrendingUp, Users, Award, Bookmark, DollarSign } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const COLORS = ["hsl(var(--primary))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

export default function LibraryDashboardTab({ schoolId }: { schoolId: string }) {
  const { data: loans = [] } = useQuery({
    queryKey: ["library-loans-dashboard", schoolId],
    queryFn: async () => {
      const { data } = await supabase
        .from("library_loans")
        .select("*, library_books(title, category), students(full_name)")
        .eq("school_id", schoolId);
      return data || [];
    },
    enabled: !!schoolId,
  });

  const { data: books = [] } = useQuery({
    queryKey: ["library-books-dashboard", schoolId],
    queryFn: async () => {
      const { data } = await supabase
        .from("library_books")
        .select("*")
        .eq("school_id", schoolId)
        .eq("is_active", true);
      return data || [];
    },
    enabled: !!schoolId,
  });

  const { data: reservations = [] } = useQuery({
    queryKey: ["library-reservations-dashboard", schoolId],
    queryFn: async () => {
      const { data } = await supabase
        .from("library_reservations")
        .select("id, status")
        .eq("school_id", schoolId)
        .in("status", ["pendente", "disponivel"]);
      return data || [];
    },
    enabled: !!schoolId,
  });

  const returned = loans.filter((l: any) => l.status === "Devolvido");
  const active = loans.filter((l: any) => l.status === "Emprestado");
  const overdue = active.filter((l: any) => l.due_date && new Date(l.due_date) < new Date());

  // Fine calculation
  const FINE_PER_DAY = 0.5;
  const totalFines = overdue.reduce((sum: number, l: any) => {
    if (!l.due_date) return sum;
    const days = Math.floor((new Date().getTime() - new Date(l.due_date).getTime()) / (1000 * 60 * 60 * 24));
    return sum + Math.max(0, days) * FINE_PER_DAY;
  }, 0);

  // Top books
  const bookCounts: Record<string, { title: string; count: number }> = {};
  loans.forEach((l: any) => {
    const title = l.library_books?.title || "?";
    if (!bookCounts[title]) bookCounts[title] = { title, count: 0 };
    bookCounts[title].count++;
  });
  const topBooks = Object.values(bookCounts).sort((a, b) => b.count - a.count).slice(0, 8);

  // Top readers
  const readerCounts: Record<string, { name: string; count: number }> = {};
  loans.forEach((l: any) => {
    const name = l.students?.full_name || "?";
    const sid = l.student_id;
    if (!readerCounts[sid]) readerCounts[sid] = { name, count: 0 };
    readerCounts[sid].count++;
  });
  const topReaders = Object.values(readerCounts).sort((a, b) => b.count - a.count).slice(0, 10);

  // Category distribution
  const catCounts: Record<string, number> = {};
  books.forEach((b: any) => {
    const cat = b.category || "Geral";
    catCounts[cat] = (catCounts[cat] || 0) + b.total_copies;
  });
  const categoryData = Object.entries(catCounts).map(([name, value]) => ({ name, value }));

  // Monthly circulation
  const monthlyCounts: Record<string, number> = {};
  loans.forEach((l: any) => {
    if (!l.loan_date) return;
    const d = new Date(l.loan_date);
    if (isNaN(d.getTime())) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthlyCounts[key] = (monthlyCounts[key] || 0) + 1;
  });
  const monthlyData = Object.entries(monthlyCounts)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([month, total]) => {
      const [y, m] = month.split("-");
      return { month: `${m}/${y}`, total };
    });

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        <MetricCard title="Total Empréstimos" value={loans.length} icon={<BookOpen className="h-6 w-6" />} />
        <MetricCard title="Devolvidos" value={returned.length} icon={<TrendingUp className="h-6 w-6" />} />
        <MetricCard title="Ativos" value={active.length} icon={<Users className="h-6 w-6" />} />
        <MetricCard title="Leitores Únicos" value={Object.keys(readerCounts).length} icon={<Award className="h-6 w-6" />} />
        <MetricCard title="Reservas Ativas" value={reservations.length} icon={<Bookmark className="h-6 w-6" />} />
        <MetricCard title="Multas Pendentes" value={`R$ ${totalFines.toFixed(2).replace(".", ",")}`} icon={<DollarSign className="h-6 w-6" />} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Monthly circulation */}
        <Card>
          <CardHeader><CardTitle className="text-sm">Circulação Mensal</CardTitle></CardHeader>
          <CardContent>
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={monthlyData}>
                  <XAxis dataKey="month" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Empréstimos" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">Sem dados de circulação</p>
            )}
          </CardContent>
        </Card>

        {/* Category distribution */}
        <Card>
          <CardHeader><CardTitle className="text-sm">Acervo por Categoria</CardTitle></CardHeader>
          <CardContent>
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">Sem dados de acervo</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Top books */}
        <Card>
          <CardHeader><CardTitle className="text-sm">📚 Livros Mais Emprestados</CardTitle></CardHeader>
          <CardContent>
            {topBooks.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={topBooks} layout="vertical">
                  <XAxis type="number" fontSize={11} />
                  <YAxis dataKey="title" type="category" fontSize={10} width={120} tick={{ width: 120 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} name="Empréstimos" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">Nenhum empréstimo registrado</p>
            )}
          </CardContent>
        </Card>

        {/* Top readers */}
        <Card>
          <CardHeader><CardTitle className="text-sm">🏆 Ranking de Leitores</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {topReaders.length > 0 ? topReaders.map((r, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  {i < 3 && <Badge variant="default" className="h-5 w-5 p-0 flex items-center justify-center text-xs">{i + 1}</Badge>}
                  {i >= 3 && <span className="text-muted-foreground w-5 text-center">{i + 1}</span>}
                  <span className="truncate max-w-[200px]">{r.name}</span>
                </span>
                <Badge variant="outline">{r.count} livro{r.count > 1 ? "s" : ""}</Badge>
              </div>
            )) : (
              <p className="text-sm text-muted-foreground text-center py-8">Nenhum leitor registrado</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
