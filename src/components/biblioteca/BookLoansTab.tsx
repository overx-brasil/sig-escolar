import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Undo2, AlertTriangle, FileDown, FileText, DollarSign } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { logAudit } from "@/lib/auditLog";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";

const FINE_PER_DAY = 0.5;
const SUSPENSION_DAYS = 30;

interface Props {
  books: any[];
  loans: any[];
  schoolId: string;
  canManage: boolean;
  activeTab: "loans" | "overdue";
}

export default function BookLoansTab({ books, loans, schoolId, canManage, activeTab }: Props) {
  const queryClient = useQueryClient();
  const [loanDialog, setLoanDialog] = useState(false);
  const [loanForm, setLoanForm] = useState({ student_id: "", book_id: "" });
  const [studentSearch, setStudentSearch] = useState("");
  const [ratingDialog, setRatingDialog] = useState<any>(null);
  const [ratingForm, setRatingForm] = useState({ rating: 0, review: "" });

  const { data: students = [] } = useQuery({
    queryKey: ["library-students", schoolId],
    queryFn: async () => { const { data, error } = await supabase.from("students").select("id, full_name, enrollment_number").eq("school_id", schoolId).eq("is_active", true).order("full_name"); if (error) throw error; return data; },
    enabled: !!schoolId && loanDialog,
  });

  const activeLoans = loans.filter(l => l.status === "Emprestado");
  const overdueLoans = activeLoans.filter(l => l.due_date && new Date(l.due_date) < new Date());
  const availableBooks = books.filter(b => b.available_copies > 0);
  const filteredStudents = students.filter(s => s.full_name.toLowerCase().includes(studentSearch.toLowerCase()) || (s.enrollment_number || "").includes(studentSearch));

  const getStudentOverdueDays = (studentId: string) => loans.filter(l => l.student_id === studentId && l.status === "Emprestado" && new Date(l.due_date) < new Date()).reduce((total, l) => total + Math.floor((new Date().getTime() - new Date(l.due_date).getTime()) / (1000 * 60 * 60 * 24)), 0);
  const isStudentSuspended = (studentId: string) => getStudentOverdueDays(studentId) > SUSPENSION_DAYS;

  const createLoan = useMutation({
    mutationFn: async () => {
      if (!schoolId) throw new Error("Selecione uma escola");
      const book = books.find(b => b.id === loanForm.book_id);
      if (!book || book.available_copies <= 0) throw new Error("Livro indisponível");
      const { error } = await supabase.from("library_loans").insert({ book_id: loanForm.book_id, student_id: loanForm.student_id, school_id: schoolId });
      if (error) throw error;
      await supabase.from("library_books").update({ available_copies: book.available_copies - 1 }).eq("id", book.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library-loans"] }); queryClient.invalidateQueries({ queryKey: ["library-books"] });
      logAudit({ action: "INSERT", table_name: "library_loans", module: "biblioteca", new_values: { book_id: loanForm.book_id, student_id: loanForm.student_id } });
      setLoanDialog(false); setLoanForm({ student_id: "", book_id: "" }); toast.success("Empréstimo registrado!");
    },
    onError: (e) => toast.error(e.message || "Erro ao registrar empréstimo"),
  });

  const returnLoan = useMutation({
    mutationFn: async (loanId: string) => {
      const loan = loans.find(l => l.id === loanId);
      const { error } = await supabase.from("library_loans").update({ status: "Devolvido", return_date: new Date().toISOString().split("T")[0] }).eq("id", loanId);
      if (error) throw error;
      if (loan?.book_id) {
        const book = books.find(b => b.id === loan.book_id);
        if (book) await supabase.from("library_books").update({ available_copies: book.available_copies + 1 }).eq("id", book.id);
        const { data: nextRes } = await supabase.from("library_reservations").select("id").eq("book_id", loan.book_id).eq("status", "pendente").order("created_at", { ascending: true }).limit(1);
        if (nextRes?.length) await supabase.from("library_reservations").update({ status: "disponivel", notified_at: new Date().toISOString() }).eq("id", nextRes[0].id);
      }
      return loan;
    },
    onSuccess: (loan, loanId) => {
      queryClient.invalidateQueries({ queryKey: ["library-loans"] }); queryClient.invalidateQueries({ queryKey: ["library-books"] }); queryClient.invalidateQueries({ queryKey: ["library-reservations"] });
      logAudit({ action: "UPDATE", table_name: "library_loans", record_id: loanId, module: "biblioteca", new_values: { status: "Devolvido" } });
      setRatingDialog(loan); setRatingForm({ rating: 0, review: "" }); toast.success("Devolução registrada! Avalie o livro.");
    },
  });

  const submitRating = useMutation({
    mutationFn: async () => {
      if (!ratingDialog || ratingForm.rating === 0) return;
      await supabase.from("library_loans").update({ rating: ratingForm.rating, review: ratingForm.review || null }).eq("id", ratingDialog.id);
      const { data: allRatings } = await supabase.from("library_loans").select("rating").eq("book_id", ratingDialog.book_id).not("rating", "is", null);
      if (allRatings?.length) {
        const avg = allRatings.reduce((s, r: any) => s + r.rating, 0) / allRatings.length;
        await supabase.from("library_books").update({ avg_rating: Math.round(avg * 10) / 10, rating_count: allRatings.length }).eq("id", ratingDialog.book_id);
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["library-books"] }); queryClient.invalidateQueries({ queryKey: ["library-loans"] }); setRatingDialog(null); toast.success("Avaliação salva!"); },
  });

  if (activeTab === "overdue") {
    return overdueLoans.length === 0 ? (
      <Card><CardContent className="py-8 text-center text-muted-foreground">🎉 Nenhum empréstimo em atraso!</CardContent></Card>
    ) : (
      <Card>
        <Table>
          <TableHeader><TableRow><TableHead>Livro</TableHead><TableHead>Aluno</TableHead><TableHead>Devolução Prevista</TableHead><TableHead>Dias de Atraso</TableHead>{canManage && <TableHead />}</TableRow></TableHeader>
          <TableBody>
            {overdueLoans.map(l => {
              const daysOverdue = Math.floor((new Date().getTime() - new Date(l.due_date).getTime()) / (1000 * 60 * 60 * 24));
              return (
                <TableRow key={l.id}>
                  <TableCell className="font-medium">{l.library_books?.title}</TableCell>
                  <TableCell>{l.students?.full_name}</TableCell>
                  <TableCell>{l.due_date ? format(new Date(l.due_date), "dd/MM/yyyy") : "—"}</TableCell>
                  <TableCell><Badge variant="destructive">{daysOverdue} dia{daysOverdue !== 1 ? "s" : ""}</Badge></TableCell>
                  {canManage && <TableCell><Button variant="ghost" size="sm" onClick={() => returnLoan.mutate(l.id)}><Undo2 className="h-4 w-4 mr-1" />Devolver</Button></TableCell>}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-4">
        <div className="flex gap-2">
          {canManage && (
            <Dialog open={loanDialog} onOpenChange={setLoanDialog}>
              <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" />Novo Empréstimo</Button></DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader><DialogTitle>Registrar Empréstimo</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-1 block">Aluno</label>
                    <Input placeholder="Buscar aluno..." value={studentSearch} onChange={e => setStudentSearch(e.target.value)} className="mb-2" />
                    <Select value={loanForm.student_id} onValueChange={v => setLoanForm(p => ({ ...p, student_id: v }))}>
                      <SelectTrigger><SelectValue placeholder="Selecione o aluno" /></SelectTrigger>
                      <SelectContent>{filteredStudents.slice(0, 20).map(s => <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1 block">Livro (disponíveis)</label>
                    <Select value={loanForm.book_id} onValueChange={v => setLoanForm(p => ({ ...p, book_id: v }))}>
                      <SelectTrigger><SelectValue placeholder="Selecione o livro" /></SelectTrigger>
                      <SelectContent>{availableBooks.map(b => <SelectItem key={b.id} value={b.id}>{b.title} ({b.available_copies} disp.)</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  {loanForm.student_id && isStudentSuspended(loanForm.student_id) && (
                    <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0" /><span>Aluno suspenso — {getStudentOverdueDays(loanForm.student_id)} dias de atraso</span>
                    </div>
                  )}
                  {loanForm.student_id && !isStudentSuspended(loanForm.student_id) && getStudentOverdueDays(loanForm.student_id) > 0 && (
                    <div className="rounded-lg border border-yellow-500/50 bg-yellow-50 dark:bg-yellow-900/20 p-3 text-sm text-yellow-800 dark:text-yellow-200 flex items-center gap-2">
                      <DollarSign className="h-4 w-4 shrink-0" /><span>Multa pendente: R$ {(getStudentOverdueDays(loanForm.student_id) * FINE_PER_DAY).toFixed(2).replace(".", ",")}</span>
                    </div>
                  )}
                  <Button onClick={() => createLoan.mutate()} disabled={!loanForm.student_id || !loanForm.book_id || (loanForm.student_id ? isStudentSuspended(loanForm.student_id) : false)} className="w-full">Registrar Empréstimo</Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
          <Button variant="outline" size="sm" onClick={() => exportToCsv("emprestimos_biblioteca.csv", ["Livro", "Aluno", "Data Empréstimo", "Devolução Prevista", "Devolvido em", "Status"], loans.map(l => [l.library_books?.title, l.students?.full_name, l.loan_date ? format(new Date(l.loan_date), "dd/MM/yyyy") : "", l.due_date ? format(new Date(l.due_date), "dd/MM/yyyy") : "", l.return_date ? format(new Date(l.return_date), "dd/MM/yyyy") : "", l.status]))}><FileDown className="h-4 w-4 mr-1" />CSV</Button>
          <Button variant="outline" size="sm" onClick={() => exportToPdf({ title: "Empréstimos Biblioteca", headers: ["Livro", "Aluno", "Empréstimo", "Devolução Prevista", "Devolvido em", "Status"], rows: loans.map(l => [l.library_books?.title, l.students?.full_name, l.loan_date ? format(new Date(l.loan_date), "dd/MM/yyyy") : "", l.due_date ? format(new Date(l.due_date), "dd/MM/yyyy") : "", l.return_date ? format(new Date(l.return_date), "dd/MM/yyyy") : "", l.status]), filename: "emprestimos.pdf" })}><FileText className="h-4 w-4 mr-1" />PDF</Button>
        </div>
        <Card>
          <Table>
            <TableHeader><TableRow><TableHead>Livro</TableHead><TableHead>Aluno</TableHead><TableHead>Empréstimo</TableHead><TableHead>Devolução</TableHead><TableHead>Status</TableHead>{canManage && <TableHead />}</TableRow></TableHeader>
            <TableBody>
              {loans.map(l => {
                const isOverdue = l.status === "Emprestado" && new Date(l.due_date) < new Date();
                return (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">{l.library_books?.title}</TableCell>
                    <TableCell>{l.students?.full_name}</TableCell>
                    <TableCell>{l.loan_date ? format(new Date(l.loan_date), "dd/MM/yyyy") : "—"}</TableCell>
                    <TableCell>{l.return_date ? format(new Date(l.return_date), "dd/MM/yyyy") : (l.due_date ? format(new Date(l.due_date), "dd/MM/yyyy") : "—")}</TableCell>
                    <TableCell><Badge variant={l.status === "Devolvido" ? "secondary" : isOverdue ? "destructive" : "default"}>{isOverdue ? "Em Atraso" : l.status}</Badge></TableCell>
                    {canManage && <TableCell>{l.status === "Emprestado" && <Button variant="ghost" size="sm" onClick={() => returnLoan.mutate(l.id)}><Undo2 className="h-4 w-4 mr-1" />Devolver</Button>}</TableCell>}
                  </TableRow>
                );
              })}
              {loans.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">Nenhum empréstimo registrado</TableCell></TableRow>}
            </TableBody>
          </Table>
        </Card>
      </div>

      {/* Rating Dialog */}
      <Dialog open={!!ratingDialog} onOpenChange={open => { if (!open) setRatingDialog(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Avaliar Livro</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">{ratingDialog?.library_books?.title}</p>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium block mb-1">Nota</label>
              <div className="flex gap-1">{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" onClick={() => setRatingForm(p => ({ ...p, rating: n }))} className={`text-2xl transition-colors ${n <= ratingForm.rating ? "text-yellow-500" : "text-muted-foreground/30"}`}>★</button>)}</div>
            </div>
            <div><label className="text-sm font-medium block mb-1">Comentário (opcional)</label><Textarea placeholder="O que achou do livro?" value={ratingForm.review} onChange={e => setRatingForm(p => ({ ...p, review: e.target.value }))} rows={2} /></div>
            <div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setRatingDialog(null)}>Pular</Button><Button className="flex-1" onClick={() => submitRating.mutate()} disabled={ratingForm.rating === 0}>Salvar Avaliação</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
