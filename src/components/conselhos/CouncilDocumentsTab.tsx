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
import { Plus, FileText, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { GovBrSignatureModal } from "@/components/gov/GovBrSignatureModal";

const DOC_TYPES: Record<string, string> = {
  ata: "Ata de Reunião", resolucao: "Resolução", parecer: "Parecer",
  deliberacao: "Deliberação", indicacao: "Indicação", nota_tecnica: "Nota Técnica",
};

const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  rascunho: { label: "Rascunho", variant: "outline" },
  em_revisao: { label: "Em Revisão", variant: "secondary" },
  aprovado: { label: "Aprovado", variant: "default" },
  publicado: { label: "Publicado", variant: "default" },
  revogado: { label: "Revogado", variant: "destructive" },
};

export function CouncilDocumentsTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [signatureDocId, setSignatureDocId] = useState<string | null>(null);
  const [signatureDocTitle, setSignatureDocTitle] = useState("");
  const [form, setForm] = useState({
    board_id: "", document_type: "ata", document_number: "",
    title: "", content: "", meeting_date: "",
  });

  const { data: boards } = useQuery({
    queryKey: ["council_boards_list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("council_boards").select("id, acronym, name").order("acronym");
      if (error) throw error;
      return data;
    },
  });

  const { data: docs, isLoading } = useQuery({
    queryKey: ["council_documents"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("council_documents")
        .select("*, council_boards(acronym)")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("council_documents").insert({
        board_id: form.board_id, document_type: form.document_type,
        document_number: form.document_number || null, title: form.title,
        content: form.content || null, meeting_date: form.meeting_date || null,
        created_by: profile?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Documento criado!");
      queryClient.invalidateQueries({ queryKey: ["council_documents"] });
      setOpen(false);
      setForm({ board_id: "", document_type: "ata", document_number: "", title: "", content: "", meeting_date: "" });
    },
    onError: () => toast.error("Erro ao criar documento"),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const updates: any = { status };
      if (status === "aprovado") { updates.approved_at = new Date().toISOString(); updates.approved_by = (profile as any)?.full_name; }
      const { error } = await supabase.from("council_documents").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["council_documents"] });
      toast.success("Status atualizado!");
    },
  });

  const filtered = (docs ?? []).filter((d) =>
    d.title.toLowerCase().includes(search.toLowerCase()) ||
    (d.document_number ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar documentos..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="gap-2"><Plus className="h-4 w-4" />Novo Documento</Button></DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Novo Documento</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Conselho *</Label>
                  <Select value={form.board_id} onValueChange={(v) => setForm({ ...form, board_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent>{(boards ?? []).map((b) => <SelectItem key={b.id} value={b.id}>{b.acronym} — {b.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Tipo *</Label>
                  <Select value={form.document_type} onValueChange={(v) => setForm({ ...form, document_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(DOC_TYPES).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Número</Label><Input value={form.document_number} onChange={(e) => setForm({ ...form, document_number: e.target.value })} placeholder="Ex: 001/2026" /></div>
                <div><Label>Data da Reunião</Label><Input type="date" value={form.meeting_date} onChange={(e) => setForm({ ...form, meeting_date: e.target.value })} /></div>
              </div>
              <div><Label>Título *</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Assunto principal do documento" /></div>
              <div><Label>Conteúdo</Label><Textarea rows={8} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Texto completo do documento..." /></div>
              <Button onClick={() => createMutation.mutate()} disabled={!form.board_id || !form.title || createMutation.isPending} className="w-full">
                {createMutation.isPending ? "Criando..." : "Criar Documento"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">
          <FileText className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p>Nenhum documento encontrado</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((d: any) => {
            const st = STATUS_MAP[d.status ?? "rascunho"] ?? STATUS_MAP.rascunho;
            const docTitle = `${DOC_TYPES[d.document_type] || d.document_type} ${d.document_number ? `Nº ${d.document_number}` : ''}`;
            return (
              <Card key={d.id}>
                <CardContent className="py-4 px-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline">{d.council_boards?.acronym}</Badge>
                        <Badge variant="secondary">{DOC_TYPES[d.document_type] || d.document_type}</Badge>
                        {d.document_number && <span className="text-sm text-muted-foreground">Nº {d.document_number}</span>}
                      </div>
                      <p className="font-medium mt-1">{d.title}</p>
                      {d.meeting_date && <p className="text-xs text-muted-foreground mt-1">Reunião: {new Date(d.meeting_date).toLocaleDateString("pt-BR")}</p>}
                      {d.approved_by && <p className="text-xs text-muted-foreground">Aprovado por: {d.approved_by}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                       <Button 
                         variant="outline" 
                         size="sm" 
                         className="gap-2 h-8"
                         onClick={() => {
                            setSignatureDocTitle(docTitle);
                            setSignatureDocId(d.id);
                         }}
                       >
                         <ShieldCheck className="h-3 w-3 text-[#00A150]" /> Assinar Gov.br
                       </Button>
                      <Badge variant={st.variant}>{st.label}</Badge>
                      <Select value={d.status ?? "rascunho"} onValueChange={(v) => updateStatus.mutate({ id: d.id, status: v })}>
                        <SelectTrigger className="h-8 w-[130px]"><SelectValue /></SelectTrigger>
                        <SelectContent>{Object.entries(STATUS_MAP).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {signatureDocId && (
         <GovBrSignatureModal 
            open={!!signatureDocId} 
            onOpenChange={(isOpen) => !isOpen && setSignatureDocId(null)} 
            documentId={signatureDocId} 
            documentTitle={signatureDocTitle} 
         />
      )}
    </div>
  );
}
