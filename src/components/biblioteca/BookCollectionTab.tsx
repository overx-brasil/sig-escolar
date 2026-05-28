/**
 * Componente para gestão do acervo da biblioteca.
 * Integra busca automática de ISBN via BrasilAPI (MIT License).
 * https://brasilapi.com.br/
 */
import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Plus, Pencil, Trash2, FileDown, FileText, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { logAudit } from "@/lib/auditLog";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";

const CATEGORIES = ["Geral", "Didático", "Literatura", "Infantil", "Referência", "Periódico"];

interface Props {
  books: any[];
  schoolId: string;
  canManage: boolean;
}

export default function BookCollectionTab({ books, schoolId, canManage }: Props) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [bookDialog, setBookDialog] = useState(false);
  const [editingBook, setEditingBook] = useState<any>(null);
  const [bookForm, setBookForm] = useState({ title: "", author: "", isbn: "", category: "Geral", total_copies: "1" });
  const [isFetchingIsbn, setIsFetchingIsbn] = useState(false);
  const [isbnStatus, setIsbnStatus] = useState<"idle" | "searching" | "found" | "not_found">("idle");

  const mapCategory = (subjects?: string[]) => {
    if (!subjects || subjects.length === 0) return "Geral";
    const s = subjects.join(" ").toLowerCase();
    if (s.includes("didático") || s.includes("educação") || s.includes("ensino") || s.includes("school")) return "Didático";
    if (s.includes("literatura") || s.includes("ficção") || s.includes("poesia") || s.includes("fiction")) return "Literatura";
    if (s.includes("infantil") || s.includes("juvenil") || s.includes("children")) return "Infantil";
    if (s.includes("referência") || s.includes("dicionário") || s.includes("enciclopédia") || s.includes("reference")) return "Referência";
    if (s.includes("periódico") || s.includes("revista") || s.includes("journal")) return "Periódico";
    return "Geral";
  };

  const fetchBookDetails = async (isbn: string) => {
    const cleanIsbn = isbn.replace(/\D/g, "");
    if (cleanIsbn.length !== 10 && cleanIsbn.length !== 13) return;

    setIsFetchingIsbn(true);
    setIsbnStatus("searching");
    try {
      const response = await fetch(`https://brasilapi.com.br/api/isbn/v1/${cleanIsbn}`);
      if (!response.ok) throw new Error("Livro não encontrado");
      const data = await response.json();
      
      setBookForm(prev => ({
        ...prev,
        title: data.title || prev.title,
        author: data.authors ? data.authors.join(", ") : prev.author,
        category: mapCategory(data.subjects)
      }));
      setIsbnStatus("found");
      toast.success("Dados do livro carregados via ISBN! ✨");
    } catch (error) {
      console.error("Erro ao buscar ISBN:", error);
      setIsbnStatus("not_found");
    } finally {
      setIsFetchingIsbn(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      const cleanIsbn = bookForm.isbn.replace(/\D/g, "");
      if ((cleanIsbn.length === 10 || cleanIsbn.length === 13) && isbnStatus === "idle") {
        fetchBookDetails(cleanIsbn);
      } else if (cleanIsbn.length < 10) {
        setIsbnStatus("idle");
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [bookForm.isbn]);

  const filteredBooks = books.filter(b => b.title.toLowerCase().includes(search.toLowerCase()) || (b.author || "").toLowerCase().includes(search.toLowerCase()));

  const resetBookForm = () => { 
    setEditingBook(null); 
    setBookForm({ title: "", author: "", isbn: "", category: "Geral", total_copies: "1" }); 
    setIsbnStatus("idle");
    setBookDialog(false); 
  };

  const openEditDialog = (book: any) => {
    setEditingBook(book);
    setBookForm({ title: book.title, author: book.author || "", isbn: book.isbn || "", category: book.category || "Geral", total_copies: String(book.total_copies) });
    setBookDialog(true);
  };

  const addBook = useMutation({
    mutationFn: async () => {
      if (!schoolId) throw new Error("Selecione uma escola");
      const copies = parseInt(bookForm.total_copies);
      if (editingBook) {
        const diff = copies - editingBook.total_copies;
        const newAvailable = Math.max(0, editingBook.available_copies + diff);
        const { error } = await supabase.from("library_books").update({ title: bookForm.title, author: bookForm.author, isbn: bookForm.isbn, category: bookForm.category, total_copies: copies, available_copies: newAvailable }).eq("id", editingBook.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("library_books").insert({ ...bookForm, total_copies: copies, available_copies: copies, school_id: schoolId });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library-books"] });
      logAudit({ action: editingBook ? "UPDATE" : "INSERT", table_name: "library_books", record_id: editingBook?.id, module: "biblioteca", new_values: { title: bookForm.title, author: bookForm.author } });
      resetBookForm();
      toast.success(editingBook ? "Livro atualizado!" : "Livro cadastrado!");
    },
    onError: (e) => toast.error(e.message || "Erro ao salvar livro"),
  });

  const deactivateBook = useMutation({
    mutationFn: async (bookId: string) => { const { error } = await supabase.from("library_books").update({ is_active: false }).eq("id", bookId); if (error) throw error; },
    onSuccess: (_d, bookId) => { queryClient.invalidateQueries({ queryKey: ["library-books"] }); logAudit({ action: "UPDATE", table_name: "library_books", record_id: bookId, module: "biblioteca", new_values: { is_active: false } }); toast.success("Livro desativado do acervo."); },
  });

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <Input placeholder="Buscar por título ou autor..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-sm" />
        <Button variant="outline" size="sm" onClick={() => exportToCsv("acervo_biblioteca.csv", ["Título", "Autor", "Categoria", "ISBN", "Exemplares", "Disponíveis"], books.map(b => [b.title, b.author, b.category, b.isbn, b.total_copies, b.available_copies]))}><FileDown className="h-4 w-4 mr-1" />CSV</Button>
        <Button variant="outline" size="sm" onClick={() => exportToPdf({ title: "Acervo Biblioteca", headers: ["Título", "Autor", "Categoria", "ISBN", "Exemplares", "Disponíveis"], rows: books.map(b => [b.title, b.author, b.category, b.isbn, b.total_copies, b.available_copies]), filename: "acervo_biblioteca.pdf" })}><FileText className="h-4 w-4 mr-1" />PDF</Button>
        {canManage && (
          <Dialog open={bookDialog} onOpenChange={open => { if (!open) resetBookForm(); else setBookDialog(true); }}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" />Novo Livro</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{editingBook ? "Editar Livro" : "Cadastrar Livro"}</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="relative">
                    <Input 
                      placeholder="Código ISBN (Ex: 97885...)" 
                      value={bookForm.isbn} 
                      onChange={e => {
                        const val = e.target.value;
                        setBookForm(p => ({ ...p, isbn: val }));
                        if (isbnStatus !== "searching") setIsbnStatus("idle");
                      }} 
                    />
                    <div className="absolute right-3 top-2.5">
                      {isbnStatus === "searching" && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                      {isbnStatus === "found" && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                      {isbnStatus === "not_found" && <AlertCircle className="h-4 w-4 text-orange-400" />}
                    </div>
                  </div>
                  <p className="text-[10px] text-muted-foreground ml-1">
                    {isbnStatus === "searching" ? "Buscando dados do livro..." : 
                     isbnStatus === "found" ? "Dados carregados automaticamente!" :
                     isbnStatus === "not_found" ? "Livro não encontrado. Preencha manualmente." :
                     "Dica: Digite o ISBN para preencher os dados sozinhos."}
                  </p>
                </div>

                <Input 
                  placeholder="Título *" 
                  value={bookForm.title} 
                  onChange={e => setBookForm(p => ({ ...p, title: e.target.value }))} 
                  className={isbnStatus === "found" ? "ring-1 ring-green-100 transition-all duration-500 animate-pulse bg-green-50/20" : ""}
                />
                <Input 
                  placeholder="Autor" 
                  value={bookForm.author} 
                  onChange={e => setBookForm(p => ({ ...p, author: e.target.value }))} 
                  className={isbnStatus === "found" ? "ring-1 ring-green-100 transition-all duration-500 animate-pulse bg-green-50/20" : ""}
                />
                <Select value={bookForm.category} onValueChange={v => setBookForm(p => ({ ...p, category: v }))}>
                  <SelectTrigger className={isbnStatus === "found" ? "ring-1 ring-green-100 transition-all duration-500 bg-green-50/20" : ""}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
                <Input placeholder="Nº de exemplares" type="number" value={bookForm.total_copies} onChange={e => setBookForm(p => ({ ...p, total_copies: e.target.value }))} />
                <Button onClick={() => addBook.mutate()} disabled={!bookForm.title} className="w-full">{editingBook ? "Salvar Alterações" : "Cadastrar Livro"}</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
      <Card>
        <Table>
          <TableHeader><TableRow><TableHead>Título</TableHead><TableHead>Autor</TableHead><TableHead>Categoria</TableHead><TableHead>Exemplares</TableHead><TableHead>Disponíveis</TableHead>{canManage && <TableHead>Ações</TableHead>}</TableRow></TableHeader>
          <TableBody>
            {filteredBooks.map(b => (
              <TableRow key={b.id}>
                <TableCell className="font-medium">{b.title}</TableCell>
                <TableCell>{b.author || "—"}</TableCell>
                <TableCell><Badge variant="outline">{b.category}</Badge></TableCell>
                <TableCell>{b.total_copies}</TableCell>
                <TableCell><Badge variant={b.available_copies === 0 ? "destructive" : "default"}>{b.available_copies}</Badge></TableCell>
                {canManage && (
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEditDialog(b)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => { if (confirm(`Desativar "${b.title}" do acervo?`)) deactivateBook.mutate(b.id); }}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {filteredBooks.length === 0 && <TableRow><TableCell colSpan={canManage ? 6 : 5} className="text-center text-muted-foreground py-8">Nenhum livro encontrado</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
