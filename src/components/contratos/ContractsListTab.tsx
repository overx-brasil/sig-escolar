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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Plus, Search, FileText, Eye, Globe, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { ContractDetailSheet } from "./ContractDetailSheet";
import { pncpService, type PNCPContract } from "@/services/gov/pncpService";
import { GovBrSignatureModal } from "@/components/gov/GovBrSignatureModal";


const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  vigente: { label: "Vigente", variant: "default" },
  encerrado: { label: "Encerrado", variant: "secondary" },
  rescindido: { label: "Rescindido", variant: "destructive" },
  suspenso: { label: "Suspenso", variant: "outline" },
};

interface MergedContract {
  id: string;
  contract_number: string;
  supplier_name: string;
  supplier_cnpj?: string;
  object: string;
  total_value: number;
  start_date: string;
  end_date: string;
  status: string;
  is_pncp?: boolean;
  source_url?: string;
}

export function ContractsListTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedContract, setSelectedContract] = useState<any>(null);
  const [signatureContractId, setSignatureContractId] = useState<string | null>(null);
  const [signatureContractTitle, setSignatureContractTitle] = useState("");
  const schoolId = (profile as any)?.school_id;

  const [form, setForm] = useState({
    contract_number: "",
    supplier_name: "",
    supplier_cnpj: "",
    object: "",
    total_value: "",
    start_date: "",
    end_date: "",
    modality: "pregao_eletronico",
    payment_terms: "",
    notes: "",
  });

  const { data: contracts, isLoading } = useQuery<MergedContract[]>({
    queryKey: ["contracts", schoolId],
    queryFn: async () => {
      // 1. Fetch Local Contracts (Supabase)
      const { data: localData, error } = await supabase
        .from("contracts")
        .select("*")
        .order("end_date", { ascending: true })
        .limit(100);
      
      if (error) throw error;
      
      // 2. Fetch PNCP Contracts (Government API)
      const pncpData = await pncpService.getContracts("06079243000143");
      
      const normalizedPncp: MergedContract[] = pncpData.map((c: PNCPContract, idx: number) => ({
        id: `pncp-${idx}`,
        contract_number: c.numeroContrato,
        supplier_name: c.nomeRazaoSocialFornecedor,
        supplier_cnpj: c.niFornecedor,
        object: c.objeto,
        total_value: c.valorInicial,
        start_date: c.dataAssinatura,
        end_date: `${c.anoContrato}-12-31`,
        status: c.situacao.toLowerCase() === "vigente" ? "vigente" : "encerrado",
        is_pncp: true,
        source_url: c.urlPdf
      }));

      return [...(localData as any[] || []), ...normalizedPncp];
    },
  });

  const filtered = (contracts ?? []).filter((c) =>
    (c.supplier_name?.toLowerCase() || "").includes(search.toLowerCase()) ||
    (c.contract_number?.toLowerCase() || "").includes(search.toLowerCase()) ||
    (c.object?.toLowerCase() || "").includes(search.toLowerCase())
  );

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("contracts").insert({
        school_id: schoolId || null,
        created_by: profile?.id,
        contract_number: form.contract_number,
        supplier_name: form.supplier_name,
        supplier_cnpj: form.supplier_cnpj || null,
        object: form.object,
        total_value: Number(form.total_value) || 0,
        start_date: form.start_date,
        end_date: form.end_date,
        modality: form.modality,
        payment_terms: form.payment_terms || null,
        notes: form.notes || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Contrato cadastrado com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
      setOpen(false);
      setForm({ contract_number: "", supplier_name: "", supplier_cnpj: "", object: "", total_value: "", start_date: "", end_date: "", modality: "pregao_eletronico", payment_terms: "", notes: "" });
    },
    onError: () => toast.error("Erro ao cadastrar contrato"),
  });

  const formatCurrency = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });



  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar contratos..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" />Novo Contrato</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Novo Contrato</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Nº do Contrato *</Label>
                  <Input value={form.contract_number} onChange={(e) => setForm({ ...form, contract_number: e.target.value })} placeholder="Ex: CT-2026/001" />
                </div>
                <div>
                  <Label>Modalidade</Label>
                  <Select value={form.modality} onValueChange={(v) => setForm({ ...form, modality: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pregao_eletronico">Pregão Eletrônico</SelectItem>
                      <SelectItem value="pregao_presencial">Pregão Presencial</SelectItem>
                      <SelectItem value="concorrencia">Concorrência</SelectItem>
                      <SelectItem value="tomada_precos">Tomada de Preços</SelectItem>
                      <SelectItem value="dispensa">Dispensa</SelectItem>
                      <SelectItem value="inexigibilidade">Inexigibilidade</SelectItem>
                      <SelectItem value="adesao_ata">Adesão a Ata</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Fornecedor *</Label>
                  <Input value={form.supplier_name} onChange={(e) => setForm({ ...form, supplier_name: e.target.value })} placeholder="Razão social" />
                </div>
                <div>
                  <Label>CNPJ</Label>
                  <Input value={form.supplier_cnpj} onChange={(e) => setForm({ ...form, supplier_cnpj: e.target.value })} placeholder="00.000.000/0000-00" />
                </div>
              </div>
              <div>
                <Label>Objeto *</Label>
                <Textarea rows={2} value={form.object} onChange={(e) => setForm({ ...form, object: e.target.value })} placeholder="Descrição do objeto contratual" />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Valor Total (R$)</Label>
                  <Input type="number" step="0.01" value={form.total_value} onChange={(e) => setForm({ ...form, total_value: e.target.value })} placeholder="0,00" />
                </div>
                <div>
                  <Label>Início *</Label>
                  <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                </div>
                <div>
                  <Label>Término *</Label>
                  <Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
                </div>
              </div>
              <div>
                <Label>Condições de Pagamento</Label>
                <Input value={form.payment_terms} onChange={(e) => setForm({ ...form, payment_terms: e.target.value })} placeholder="Ex: 30 dias após empenho" />
              </div>
              <div>
                <Label>Observações</Label>
                <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <Button
                onClick={() => createMutation.mutate()}
                disabled={!form.contract_number || !form.supplier_name || !form.object || !form.start_date || !form.end_date || createMutation.isPending}
                className="w-full"
              >
                {createMutation.isPending ? "Salvando..." : "Cadastrar Contrato"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <FileText className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>Nenhum contrato encontrado</p>
            <p className="text-sm mt-1">Cadastre seu primeiro contrato usando o botão acima</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nº Contrato</TableHead>
                    <TableHead>Fornecedor</TableHead>
                    <TableHead>Objeto</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Vigência</TableHead>
                     <TableHead>Status</TableHead>
                     <TableHead></TableHead>
                   </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((c) => {
                    const s = STATUS_MAP[c.status ?? "vigente"] ?? STATUS_MAP.vigente;
                    const daysLeft = Math.ceil((new Date(c.end_date).getTime() - Date.now()) / 86400000);
                    return (
                      <TableRow key={c.id} className={c.is_pncp ? "bg-primary/5 hover:bg-primary/10 transition-colors" : ""}>
                        <TableCell className="font-medium flex items-center gap-2">
                          {c.contract_number}
                          {c.is_pncp && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger>
                                  <Globe className="h-3 w-3 text-primary animate-pulse" />
                                </TooltipTrigger>
                                <TooltipContent className="bg-slate-900 border-none text-[9px] font-black uppercase tracking-widest text-white">
                                  Fonte: PNCP Federal
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                        </TableCell>
                        <TableCell>{c.supplier_name}</TableCell>
                        <TableCell className="max-w-[200px] truncate italic text-muted-foreground">{c.object}</TableCell>
                        <TableCell className="font-bold">{formatCurrency(Number(c.total_value))}</TableCell>
                        <TableCell>
                          <span className="text-xs font-semibold">
                            {new Date(c.start_date).toLocaleDateString("pt-BR")} — {new Date(c.end_date).toLocaleDateString("pt-BR")}
                          </span>
                          {daysLeft > 0 && daysLeft <= 30 && c.status === "vigente" && (
                            <Badge variant="destructive" className="ml-2 text-[8px] font-black uppercase tracking-widest">{daysLeft}d restantes</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={s.variant} className="text-[8px] font-black uppercase tracking-widest">{s.label}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/10 hover:text-primary transition-all" onClick={() => setSelectedContract(c)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-8 w-8 hover:bg-emerald-100 hover:text-emerald-700 transition-all"
                                    onClick={() => {
                                      setSignatureContractTitle(`Contrato ${c.contract_number} — ${c.supplier_name}`);
                                      setSignatureContractId(c.id);
                                    }}
                                  >
                                    <ShieldCheck className="h-4 w-4 text-[#00A150]" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent className="bg-slate-900 border-none text-[9px] font-black uppercase tracking-widest text-white">
                                  Assinar com Gov.br
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            {c.source_url && c.source_url !== "#" && (
                               <a href={c.source_url} target="_blank" rel="noopener noreferrer">
                                 <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-indigo-100 hover:text-indigo-600">
                                   <FileText className="h-4 w-4" />
                                 </Button>
                               </a>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );

                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
      <ContractDetailSheet
        contract={selectedContract}
        open={!!selectedContract}
        onOpenChange={(o) => !o && setSelectedContract(null)}
      />

      {signatureContractId && (
        <GovBrSignatureModal
          open={!!signatureContractId}
          onOpenChange={(isOpen) => !isOpen && setSignatureContractId(null)}
          documentId={signatureContractId}
          documentTitle={signatureContractTitle}
        />
      )}
    </div>
  );
}
