import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Building2, Users, Calendar } from "lucide-react";
import { toast } from "sonner";

const BOARD_TYPES: Record<string, string> = {
  cme: "CME – Conselho Municipal de Educação",
  cae: "CAE – Conselho de Alimentação Escolar",
  fundeb: "CACS-FUNDEB – Conselho do FUNDEB",
  cacs: "CACS – Conselho de Acompanhamento",
  outro: "Outro",
};

export function CouncilBoardsTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "", acronym: "", board_type: "cme", legal_basis: "",
    mandate_start: "", mandate_end: "", description: "",
  });

  const { data: boards, isLoading } = useQuery({
    queryKey: ["council_boards"],
    queryFn: async () => {
      const { data, error } = await supabase.from("council_boards").select("*, council_members(count)").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("council_boards").insert({
        name: form.name, acronym: form.acronym, board_type: form.board_type,
        legal_basis: form.legal_basis || null,
        mandate_start: form.mandate_start || null, mandate_end: form.mandate_end || null,
        description: form.description || null, created_by: profile?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Conselho cadastrado!");
      queryClient.invalidateQueries({ queryKey: ["council_boards"] });
      setOpen(false);
      setForm({ name: "", acronym: "", board_type: "cme", legal_basis: "", mandate_start: "", mandate_end: "", description: "" });
    },
    onError: () => toast.error("Erro ao cadastrar conselho"),
  });

  return (
    <div className="space-y-4 mt-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="gap-2"><Plus className="h-4 w-4" />Novo Conselho</Button></DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Novo Conselho</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Nome *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Conselho Municipal de Educação" /></div>
                <div><Label>Sigla *</Label><Input value={form.acronym} onChange={(e) => setForm({ ...form, acronym: e.target.value })} placeholder="Ex: CME" /></div>
              </div>
              <div><Label>Tipo</Label>
                <Select value={form.board_type} onValueChange={(v) => setForm({ ...form, board_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(BOARD_TYPES).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Base Legal</Label><Input value={form.legal_basis} onChange={(e) => setForm({ ...form, legal_basis: e.target.value })} placeholder="Ex: Lei Municipal nº 1.234/2020" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Início do Mandato</Label><Input type="date" value={form.mandate_start} onChange={(e) => setForm({ ...form, mandate_start: e.target.value })} /></div>
                <div><Label>Fim do Mandato</Label><Input type="date" value={form.mandate_end} onChange={(e) => setForm({ ...form, mandate_end: e.target.value })} /></div>
              </div>
              <div><Label>Descrição</Label><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <Button onClick={() => createMutation.mutate()} disabled={!form.name || !form.acronym || createMutation.isPending} className="w-full">
                {createMutation.isPending ? "Salvando..." : "Cadastrar Conselho"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
      ) : (boards ?? []).length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">
          <Building2 className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p>Nenhum conselho cadastrado</p>
        </CardContent></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(boards ?? []).map((b: any) => {
            const mandateEnd = b.mandate_end ? new Date(b.mandate_end) : null;
            const isExpired = mandateEnd && mandateEnd < new Date();
            return (
              <Card key={b.id}>
                <CardContent className="py-4 px-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-lg">{b.acronym}</p>
                        <Badge variant={isExpired ? "destructive" : "default"}>{isExpired ? "Mandato Expirado" : "Ativo"}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{b.name}</p>
                    </div>
                    <Badge variant="outline">{BOARD_TYPES[b.board_type]?.split("–")[0]?.trim() || b.board_type}</Badge>
                  </div>
                  {b.legal_basis && <p className="text-xs text-muted-foreground mt-2">{b.legal_basis}</p>}
                  <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{b.council_members?.[0]?.count ?? 0} membros</span>
                    {b.mandate_start && <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />
                      {new Date(b.mandate_start).toLocaleDateString("pt-BR")} — {b.mandate_end ? new Date(b.mandate_end).toLocaleDateString("pt-BR") : "Indefinido"}
                    </span>}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
