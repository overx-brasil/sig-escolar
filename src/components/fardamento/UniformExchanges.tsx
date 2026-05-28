import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { isMasterRole } from "@/lib/roleHelpers";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";

export function UniformExchanges() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [schoolFilter, setSchoolFilter] = useState<string>(profile?.school_id || "all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [form, setForm] = useState({
    student_id: "", school_id: "", item_id: "", exchange_type: "troca",
    old_size: "", new_size: "", reason: "",
  });

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-list"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      return data || [];
    },
  });

  const { data: items = [] } = useQuery({
    queryKey: ["uniform-items"],
    queryFn: async () => {
      const { data } = await supabase.from("uniform_items").select("*").eq("is_active", true).order("name");
      return data || [];
    },
  });

  const { data: students = [] } = useQuery({
    queryKey: ["students-exchange", form.school_id],
    enabled: !!form.school_id,
    queryFn: async () => {
      const { data } = await supabase.from("students").select("id, full_name").eq("school_id", form.school_id).eq("is_active", true).order("full_name");
      return data || [];
    },
  });

  const { data: exchanges = [], isLoading } = useQuery({
    queryKey: ["uniform-exchanges", schoolFilter, statusFilter],
    queryFn: async () => {
      let q = supabase.from("uniform_exchanges")
        .select("*, uniform_items(name, category), students(full_name)")
        .order("exchange_date", { ascending: false });
      if (schoolFilter && schoolFilter !== "all") q = q.eq("school_id", schoolFilter);
      if (statusFilter !== "all") q = q.eq("status", statusFilter);
      const { data } = await q;
      return (data || []) as any[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("uniform_exchanges").insert({
        student_id: form.student_id,
        school_id: form.school_id,
        item_id: form.item_id,
        exchange_type: form.exchange_type,
        old_size: form.old_size,
        new_size: form.new_size || null,
        reason: form.reason || null,
        processed_by: profile?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["uniform-exchanges"] });
      toast.success("Registro criado!");
      setOpen(false);
      setForm({ student_id: "", school_id: "", item_id: "", exchange_type: "troca", old_size: "", new_size: "", reason: "" });
    },
    onError: (e) => toast.error("Erro: " + e.message),
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("uniform_exchanges").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["uniform-exchanges"] });
      toast.success("Status atualizado!");
    },
  });

  const filtered = exchanges.filter((e: any) =>
    !searchTerm || e.students?.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const pendingCount = exchanges.filter((e: any) => e.status === "pendente").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 justify-between items-start">
        <div>
          <h2 className="text-lg font-semibold">Trocas e Devoluções</h2>
          {pendingCount > 0 && (
            <Badge variant="secondary" className="mt-1">{pendingCount} pendente(s)</Badge>
          )}
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="h-12"><Plus className="h-4 w-4 mr-2" />Nova Troca/Devolução</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Registrar Troca ou Devolução</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Tipo *</Label>
                <Select value={form.exchange_type} onValueChange={v => setForm(p => ({ ...p, exchange_type: v }))}>
                  <SelectTrigger className="h-12"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="troca">Troca</SelectItem>
                    <SelectItem value="devolucao">Devolução</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Escola *</Label>
                <Select value={form.school_id} onValueChange={v => setForm(p => ({ ...p, school_id: v, student_id: "" }))}>
                  <SelectTrigger className="h-12"><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>{schools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {form.school_id && (
                <div>
                  <Label>Aluno *</Label>
                  <Select value={form.student_id} onValueChange={v => setForm(p => ({ ...p, student_id: v }))}>
                    <SelectTrigger className="h-12"><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>{students.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <Label>Item *</Label>
                <Select value={form.item_id} onValueChange={v => setForm(p => ({ ...p, item_id: v }))}>
                  <SelectTrigger className="h-12"><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>{items.map((i: any) => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Tamanho Atual *</Label>
                  <Input value={form.old_size} onChange={e => setForm(p => ({ ...p, old_size: e.target.value }))} className="h-12" placeholder="M" />
                </div>
                {form.exchange_type === "troca" && (
                  <div>
                    <Label>Novo Tamanho *</Label>
                    <Input value={form.new_size} onChange={e => setForm(p => ({ ...p, new_size: e.target.value }))} className="h-12" placeholder="G" />
                  </div>
                )}
              </div>
              <div>
                <Label>Motivo</Label>
                <Textarea value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} placeholder="Descreva o motivo..." />
              </div>
              <Button className="w-full h-12"
                disabled={!form.student_id || !form.item_id || !form.old_size || createMutation.isPending}
                onClick={() => createMutation.mutate()}>
                {createMutation.isPending ? "Salvando..." : "Registrar"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-wrap gap-2">
        <Select value={schoolFilter} onValueChange={setSchoolFilter}>
          <SelectTrigger className="h-12 w-56"><SelectValue placeholder="Todas" /></SelectTrigger>
          <SelectContent>
            {isMasterRole(profile?.role) && <SelectItem value="all">Todas as escolas</SelectItem>}
            {schools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-12 w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="pendente">Pendentes</SelectItem>
            <SelectItem value="concluida">Concluídas</SelectItem>
          </SelectContent>
        </Select>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar aluno..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 h-12" />
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Aluno</TableHead>
              <TableHead>Item</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>De → Para</TableHead>
              <TableHead className="hidden sm:table-cell">Motivo</TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-20">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">Carregando...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">Nenhum registro</TableCell></TableRow>
            ) : (
              filtered.map((e: any) => (
                <TableRow key={e.id}>
                  <TableCell className="font-medium">{e.students?.full_name}</TableCell>
                  <TableCell>{e.uniform_items?.name}</TableCell>
                  <TableCell>
                    <Badge variant={e.exchange_type === "troca" ? "secondary" : "destructive"} className="text-xs">
                      {e.exchange_type === "troca" ? "Troca" : "Devolução"}
                    </Badge>
                  </TableCell>
                  <TableCell>{e.old_size} → {e.new_size || "—"}</TableCell>
                  <TableCell className="hidden sm:table-cell text-sm max-w-[200px] truncate">{e.reason || "—"}</TableCell>
                  <TableCell>{e.exchange_date}</TableCell>
                  <TableCell>
                    <Badge variant={e.status === "concluida" ? "default" : "secondary"} className="text-xs">
                      {e.status === "concluida" ? "Concluída" : "Pendente"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {e.status === "pendente" && (
                      <Button variant="ghost" size="sm" className="text-xs"
                        onClick={() => updateStatusMutation.mutate({ id: e.id, status: "concluida" })}>
                        Concluir
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
