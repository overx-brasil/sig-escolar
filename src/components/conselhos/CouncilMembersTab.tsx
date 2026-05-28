import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Users } from "lucide-react";
import { toast } from "sonner";

const ROLES: Record<string, string> = {
  presidente: "Presidente", vice_presidente: "Vice-Presidente", secretario: "Secretário(a)",
  conselheiro: "Conselheiro(a)", suplente: "Suplente", relator: "Relator(a)",
};

export function CouncilMembersTab() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [boardFilter, setBoardFilter] = useState("all");
  const [form, setForm] = useState({
    board_id: "", full_name: "", role_in_council: "conselheiro",
    representing: "", email: "", phone: "", start_date: "", end_date: "",
  });

  const { data: boards } = useQuery({
    queryKey: ["council_boards_list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("council_boards").select("id, acronym, name").order("acronym");
      if (error) throw error;
      return data;
    },
  });

  const { data: members, isLoading } = useQuery({
    queryKey: ["council_members", boardFilter],
    queryFn: async () => {
      let q = supabase.from("council_members").select("*, council_boards(acronym, name)").order("role_in_council").limit(500);
      if (boardFilter !== "all") q = q.eq("board_id", boardFilter);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("council_members").insert({
        board_id: form.board_id, full_name: form.full_name, role_in_council: form.role_in_council,
        representing: form.representing || null, email: form.email || null, phone: form.phone || null,
        start_date: form.start_date || null, end_date: form.end_date || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Membro adicionado!");
      queryClient.invalidateQueries({ queryKey: ["council_members"] });
      queryClient.invalidateQueries({ queryKey: ["council_boards"] });
      setOpen(false);
      setForm({ board_id: "", full_name: "", role_in_council: "conselheiro", representing: "", email: "", phone: "", start_date: "", end_date: "" });
    },
    onError: () => toast.error("Erro ao adicionar membro"),
  });

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={boardFilter} onValueChange={setBoardFilter}>
          <SelectTrigger className="w-[250px]"><SelectValue placeholder="Filtrar por conselho" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os Conselhos</SelectItem>
            {(boards ?? []).map((b) => <SelectItem key={b.id} value={b.id}>{b.acronym} — {b.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex-1" />
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="gap-2"><Plus className="h-4 w-4" />Novo Membro</Button></DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Adicionar Membro</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Conselho *</Label>
                <Select value={form.board_id} onValueChange={(v) => setForm({ ...form, board_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                  <SelectContent>{(boards ?? []).map((b) => <SelectItem key={b.id} value={b.id}>{b.acronym} — {b.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Nome Completo *</Label><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
                <div><Label>Cargo</Label>
                  <Select value={form.role_in_council} onValueChange={(v) => setForm({ ...form, role_in_council: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(ROLES).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label>Representando</Label><Input value={form.representing} onChange={(e) => setForm({ ...form, representing: e.target.value })} placeholder="Ex: Pais de Alunos, Professores" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>E-mail</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div><Label>Telefone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Início Mandato</Label><Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></div>
                <div><Label>Fim Mandato</Label><Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></div>
              </div>
              <Button onClick={() => createMutation.mutate()} disabled={!form.board_id || !form.full_name || createMutation.isPending} className="w-full">
                {createMutation.isPending ? "Adicionando..." : "Adicionar Membro"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : (members ?? []).length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">
          <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p>Nenhum membro cadastrado</p>
        </CardContent></Card>
      ) : (
        <Card><CardContent className="p-0"><div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Nome</TableHead><TableHead>Conselho</TableHead><TableHead>Cargo</TableHead>
              <TableHead>Representando</TableHead><TableHead>Contato</TableHead><TableHead>Status</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {(members ?? []).map((m: any) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.full_name}</TableCell>
                  <TableCell><Badge variant="outline">{m.council_boards?.acronym}</Badge></TableCell>
                  <TableCell>{ROLES[m.role_in_council] || m.role_in_council}</TableCell>
                  <TableCell>{m.representing || "—"}</TableCell>
                  <TableCell className="text-sm">{m.email || m.phone || "—"}</TableCell>
                  <TableCell><Badge variant={m.is_active ? "default" : "secondary"}>{m.is_active ? "Ativo" : "Inativo"}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div></CardContent></Card>
      )}
    </div>
  );
}
