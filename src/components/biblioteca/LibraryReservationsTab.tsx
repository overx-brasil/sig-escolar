import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { format } from "date-fns";
import { Plus, X, BookCheck } from "lucide-react";
import { logAudit } from "@/lib/auditLog";

interface Props {
  schoolId: string;
  canManage: boolean;
}

const STATUS_LABELS: Record<string, string> = {
  pendente: "Pendente",
  disponivel: "Disponível",
  expirada: "Expirada",
  convertida: "Convertida",
};

const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pendente: "outline",
  disponivel: "default",
  expirada: "destructive",
  convertida: "secondary",
};

export default function LibraryReservationsTab({ schoolId, canManage }: Props) {
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState(false);
  const [form, setForm] = useState({ student_id: "", book_id: "" });
  const [studentSearch, setStudentSearch] = useState("");

  const { data: reservations = [] } = useQuery({
    queryKey: ["library-reservations", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("library_reservations")
        .select("*, library_books(title, author), students(full_name)")
        .eq("school_id", schoolId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  const { data: books = [] } = useQuery({
    queryKey: ["library-books", schoolId],
    queryFn: async () => {
      const { data } = await supabase.from("library_books").select("*").eq("school_id", schoolId).eq("is_active", true).order("title");
      return data || [];
    },
    enabled: !!schoolId,
  });

  const { data: students = [] } = useQuery({
    queryKey: ["library-students-reserv", schoolId],
    queryFn: async () => {
      const { data } = await supabase.from("students").select("id, full_name, enrollment_number").eq("school_id", schoolId).eq("is_active", true).order("full_name");
      return data || [];
    },
    enabled: !!schoolId && dialog,
  });

  const filteredStudents = students.filter((s: any) =>
    s.full_name.toLowerCase().includes(studentSearch.toLowerCase()) || (s.enrollment_number || "").includes(studentSearch)
  );

  const unavailableBooks = books.filter((b: any) => b.available_copies <= 0);

  const createReservation = useMutation({
    mutationFn: async () => {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);
      const { error } = await supabase.from("library_reservations").insert({
        book_id: form.book_id,
        student_id: form.student_id,
        school_id: schoolId,
        status: "pendente",
        expires_at: expiresAt.toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library-reservations"] });
      logAudit({ action: "INSERT", table_name: "library_reservations", module: "biblioteca", new_values: form });
      setDialog(false);
      setForm({ student_id: "", book_id: "" });
      toast.success("Reserva criada com sucesso!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao criar reserva"),
  });

  const cancelReservation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("library_reservations").update({ status: "expirada" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, id) => {
      queryClient.invalidateQueries({ queryKey: ["library-reservations"] });
      logAudit({ action: "UPDATE", table_name: "library_reservations", record_id: id, module: "biblioteca", new_values: { status: "expirada" } });
      toast.success("Reserva cancelada.");
    },
  });

  const convertToLoan = useMutation({
    mutationFn: async (reservation: any) => {
      const { error: loanErr } = await supabase.from("library_loans").insert({
        book_id: reservation.book_id,
        student_id: reservation.student_id,
        school_id: schoolId,
      });
      if (loanErr) throw loanErr;

      const book = books.find((b: any) => b.id === reservation.book_id);
      if (book && book.available_copies > 0) {
        await supabase.from("library_books").update({ available_copies: book.available_copies - 1 }).eq("id", book.id);
      }

      const { error: resErr } = await supabase.from("library_reservations").update({ status: "convertida" }).eq("id", reservation.id);
      if (resErr) throw resErr;
    },
    onSuccess: (_d, reservation) => {
      queryClient.invalidateQueries({ queryKey: ["library-reservations"] });
      queryClient.invalidateQueries({ queryKey: ["library-loans"] });
      queryClient.invalidateQueries({ queryKey: ["library-books"] });
      logAudit({ action: "UPDATE", table_name: "library_reservations", record_id: reservation.id, module: "biblioteca", new_values: { status: "convertida" } });
      toast.success("Reserva convertida em empréstimo!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao converter reserva"),
  });

  const activeReservations = reservations.filter((r: any) => r.status === "pendente" || r.status === "disponivel");

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap items-center">
        <Badge variant="outline" className="text-sm">{activeReservations.length} reserva{activeReservations.length !== 1 ? "s" : ""} ativa{activeReservations.length !== 1 ? "s" : ""}</Badge>
        {canManage && (
          <Dialog open={dialog} onOpenChange={setDialog}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-2" />Nova Reserva</Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader><DialogTitle>Criar Reserva</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">Aluno</label>
                  <Input placeholder="Buscar aluno..." value={studentSearch} onChange={e => setStudentSearch(e.target.value)} className="mb-2" />
                  <Select value={form.student_id} onValueChange={v => setForm(p => ({ ...p, student_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Selecione o aluno" /></SelectTrigger>
                    <SelectContent>
                      {filteredStudents.slice(0, 20).map((s: any) => (
                        <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Livro (indisponíveis)</label>
                  <Select value={form.book_id} onValueChange={v => setForm(p => ({ ...p, book_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Selecione o livro" /></SelectTrigger>
                    <SelectContent>
                      {unavailableBooks.map((b: any) => (
                        <SelectItem key={b.id} value={b.id}>{b.title}</SelectItem>
                      ))}
                      {unavailableBooks.length === 0 && (
                        <div className="p-2 text-sm text-muted-foreground text-center">Todos os livros estão disponíveis</div>
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={() => createReservation.mutate()} disabled={!form.student_id || !form.book_id} className="w-full">
                  Criar Reserva
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Posição</TableHead>
              <TableHead>Livro</TableHead>
              <TableHead>Aluno</TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Expira em</TableHead>
              <TableHead>Status</TableHead>
              {canManage && <TableHead>Ações</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {reservations.map((r: any, i: number) => {
              const canConvert = r.status === "disponivel";
              const canCancel = r.status === "pendente" || r.status === "disponivel";
              return (
                <TableRow key={r.id}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell className="font-medium">{r.library_books?.title || "—"}</TableCell>
                  <TableCell>{r.students?.full_name || "—"}</TableCell>
                  <TableCell>{format(new Date(r.created_at), "dd/MM/yyyy")}</TableCell>
                  <TableCell>{r.expires_at ? format(new Date(r.expires_at), "dd/MM/yyyy") : "—"}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[r.status] || "outline"}>{STATUS_LABELS[r.status] || r.status}</Badge>
                  </TableCell>
                  {canManage && (
                    <TableCell>
                      <div className="flex gap-1">
                        {canConvert && (
                          <Button variant="ghost" size="sm" onClick={() => convertToLoan.mutate(r)} title="Converter em empréstimo">
                            <BookCheck className="h-4 w-4" />
                          </Button>
                        )}
                        {canCancel && (
                          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => cancelReservation.mutate(r.id)} title="Cancelar reserva">
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
            {reservations.length === 0 && (
              <TableRow>
                <TableCell colSpan={canManage ? 7 : 6} className="text-center text-muted-foreground py-8">
                  Nenhuma reserva registrada
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
