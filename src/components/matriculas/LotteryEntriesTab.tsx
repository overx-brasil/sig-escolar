import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Search, Plus, Download, MapPin, Loader2, Users, DollarSign } from "lucide-react";

import { useGovApi } from "@/hooks/useGovApi";

const FLAG_BADGES: Record<string, { label: string; color: string }> = {
  is_pcd: { label: "PcD", color: "bg-[hsl(var(--inclusion))] text-white" },
  is_tea: { label: "TEA", color: "bg-[hsl(var(--inclusion))] text-white" },
  is_repeater: { label: "Repetente", color: "bg-warning text-warning-foreground" },
  has_sibling_at_school: { label: "Irmão", color: "bg-info text-white" },
  is_bolsa_familia: { label: "BF", color: "bg-success text-white" },
  is_in_shelter: { label: "Acolhimento", color: "bg-destructive text-white" },
  is_violence_dependent: { label: "Violência", color: "bg-destructive text-white" },
  pcd_locomotor: { label: "Locomotor", color: "bg-destructive text-white" },
  income_bracket: { label: "Baixa Renda", color: "bg-success text-white" },
};

interface LotteryEntriesTabProps {
  configId?: string;
}

export default function LotteryEntriesTab({ configId }: LotteryEntriesTabProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [filterGrade, setFilterGrade] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [importing, setImporting] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [lookingUpIncome, setLookingUpIncome] = useState(false);
  const govFaixaRenda = useGovApi("faixa_renda");

  // Form state for manual add
  const [form, setForm] = useState({
    student_name: "", birth_date: "", cpf: "", guardian_name: "", guardian_phone: "",
    desired_grade: "", desired_shift: "Matutino",
    address_street: "", address_number: "", address_neighborhood: "", address_cep: "", address_city: "",
    is_pcd: false, pcd_locomotor: false, is_tea: false, is_repeater: false,
    has_sibling_at_school: false, is_bolsa_familia: false, is_violence_dependent: false, is_in_shelter: false,
    is_from_public_network: false,
  });

  const { data: entries, isLoading } = useQuery({
    queryKey: ["lottery-entries", configId],
    enabled: !!configId,
    queryFn: async () => {
      const { data } = await supabase.from("enrollment_lottery_entries")
        .select("*, school1:school_preference_1(id,name), school2:school_preference_2(id,name), school3:school_preference_3(id,name)")
        .eq("lottery_config_id", configId!)
        .order("priority_score", { ascending: false });
      return data || [];
    },
  });

  const { data: schools } = useQuery({
    queryKey: ["schools-list"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name").order("name");
      return data || [];
    },
  });

  const filtered = (entries || []).filter((e: any) => {
    if (search && !e.student_name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterGrade !== "all" && e.desired_grade !== filterGrade) return false;
    if (filterStatus !== "all" && e.result_status !== filterStatus) return false;
    return true;
  });

  const grades = [...new Set((entries || []).map((e: any) => e.desired_grade))].sort();

  const handleImport = async () => {
    if (!configId) return;
    setImporting(true);
    const result = await (supabase.from("pre_enrollments")
      .select("*") as any)
      .eq("status", "approved")
      .eq("academic_year", 2026);
    const preEnrollments = result.data as any[];

    if (!preEnrollments?.length) { toast.info("Nenhuma pré-matrícula aprovada para importar"); setImporting(false); return; }

    const toInsert = preEnrollments.map((pe: any) => ({
      lottery_config_id: configId,
      pre_enrollment_id: pe.id,
      student_name: pe.student_name,
      birth_date: pe.birth_date,
      cpf: pe.cpf || null,
      guardian_name: pe.guardian_name,
      guardian_phone: pe.guardian_phone || null,
      desired_grade: pe.desired_grade,
      desired_shift: pe.desired_shift || "Matutino",
      school_preference_1: pe.school_id || null,
      address_street: pe.address_street || null,
      address_neighborhood: pe.address_neighborhood || null,
      address_cep: pe.address_cep || null,
      address_city: pe.address_city || null,
      is_pcd: pe.has_special_needs || false,
      is_from_public_network: true,
    }));

    const { error } = await supabase.from("enrollment_lottery_entries").insert(toInsert as any);
    setImporting(false);
    if (error) toast.error("Erro na importação: " + error.message);
    else { toast.success(`${toInsert.length} candidatos importados!`); queryClient.invalidateQueries({ queryKey: ["lottery-entries"] }); }
  };

  const handleGeocode = async () => {
    if (!entries?.length) return;
    setGeocoding(true);
    const toGeocode = entries.filter((e: any) => !e.address_latitude && e.address_street);
    let geocoded = 0;

    for (const entry of toGeocode) {
      const addr = [entry.address_street, entry.address_number, entry.address_neighborhood, entry.address_city].filter(Boolean).join(", ");
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(addr)}&format=json&limit=1`);
        const data = await res.json();
        if (data?.[0]) {
          await supabase.from("enrollment_lottery_entries")
            .update({ address_latitude: parseFloat(data[0].lat), address_longitude: parseFloat(data[0].lon) } as any)
            .eq("id", entry.id);
          geocoded++;
        }
        await new Promise(r => setTimeout(r, 1100));
      } catch { /* skip */ }
    }
    setGeocoding(false);
    toast.success(`${geocoded} endereços geocodificados de ${toGeocode.length}`);
    queryClient.invalidateQueries({ queryKey: ["lottery-entries"] });
  };

  const handleIncomeLookup = async () => {
    if (!entries?.length) return;
    setLookingUpIncome(true);
    const toCheck = entries.filter((e: any) => e.guardian_cpf && !e.income_verified_at);
    let checked = 0;

    for (const entry of toCheck) {
      const res = await govFaixaRenda.invoke({ cpf: entry.guardian_cpf! });
      if (res.success && res.data) {
        await supabase.from("enrollment_lottery_entries").update({
          income_bracket: res.data.faixa || res.data.descricao || null,
          income_per_capita: res.data.renda_per_capita ?? null,
          income_verified_at: new Date().toISOString(),
        } as any).eq("id", entry.id);
        checked++;
      }
    }

    setLookingUpIncome(false);
    toast.success(`${checked} de ${toCheck.length} rendas consultadas`);
    queryClient.invalidateQueries({ queryKey: ["lottery-entries"] });
  };

  const handleAdd = async () => {
    if (!configId) {
      toast.error("Selecione uma configuração de sorteio antes de adicionar candidatos"); return;
    }
    if (!form.student_name || !form.birth_date || !form.guardian_name || !form.desired_grade) {
      toast.error("Preencha os campos obrigatórios: Nome, Data Nascimento, Responsável e Série"); return;
    }
    const { error } = await supabase.from("enrollment_lottery_entries").insert({ ...form, lottery_config_id: configId } as any);
    if (error) toast.error(error.message);
    else {
      toast.success("Candidato adicionado!");
      setShowAddDialog(false);
      setForm({ student_name: "", birth_date: "", cpf: "", guardian_name: "", guardian_phone: "", desired_grade: "", desired_shift: "Matutino", address_street: "", address_number: "", address_neighborhood: "", address_cep: "", address_city: "", is_pcd: false, pcd_locomotor: false, is_tea: false, is_repeater: false, has_sibling_at_school: false, is_bolsa_familia: false, is_violence_dependent: false, is_in_shelter: false, is_from_public_network: false });
      queryClient.invalidateQueries({ queryKey: ["lottery-entries"] });
    }
  };

  const renderFlags = (e: any) => {
    const flags = Object.entries(FLAG_BADGES).filter(([key]) => {
      if (key === "income_bracket") return ["Extrema pobreza", "Pobreza", "Baixa renda"].includes(e[key]);
      return e[key];
    });
    return flags.map(([key, cfg]) => (
      <Badge key={key} className={`${cfg.color} text-xs mr-1`}>{cfg.label}</Badge>
    ));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleImport} disabled={importing || !configId} variant="outline" className="gap-2">
          {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Importar Pré-Matrículas
        </Button>
        <Button onClick={handleGeocode} disabled={geocoding || !entries?.length} variant="outline" className="gap-2">
          {geocoding ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
          Geocodificar Todos
        </Button>
        <Button onClick={handleIncomeLookup} disabled={lookingUpIncome || !entries?.length} variant="outline" className="gap-2">
          {lookingUpIncome ? <Loader2 className="h-4 w-4 animate-spin" /> : <DollarSign className="h-4 w-4" />}
          Consultar Faixa de Renda
        </Button>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" /> Adicionar Candidato</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Novo Candidato</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><Label>Nome do Aluno *</Label><Input value={form.student_name} onChange={e => setForm({ ...form, student_name: e.target.value })} /></div>
              <div><Label>Data Nascimento *</Label><Input type="date" value={form.birth_date} onChange={e => setForm({ ...form, birth_date: e.target.value })} /></div>
              <div><Label>CPF</Label><Input value={form.cpf} onChange={e => setForm({ ...form, cpf: e.target.value })} /></div>
              <div><Label>Responsável *</Label><Input value={form.guardian_name} onChange={e => setForm({ ...form, guardian_name: e.target.value })} /></div>
              <div><Label>Telefone</Label><Input value={form.guardian_phone} onChange={e => setForm({ ...form, guardian_phone: e.target.value })} /></div>
              <div><Label>Série Pretendida *</Label><Input value={form.desired_grade} onChange={e => setForm({ ...form, desired_grade: e.target.value })} /></div>
              <div><Label>Turno</Label>
                <Select value={form.desired_shift} onValueChange={v => setForm({ ...form, desired_shift: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Matutino">Matutino</SelectItem>
                    <SelectItem value="Vespertino">Vespertino</SelectItem>
                    <SelectItem value="Integral">Integral</SelectItem>
                    <SelectItem value="Noturno">Noturno</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2"><Label>Endereço</Label><Input value={form.address_street} onChange={e => setForm({ ...form, address_street: e.target.value })} placeholder="Rua, Nº, Bairro" /></div>
              <div><Label>Cidade</Label><Input value={form.address_city} onChange={e => setForm({ ...form, address_city: e.target.value })} /></div>
              <div><Label>CEP</Label><Input value={form.address_cep} onChange={e => setForm({ ...form, address_cep: e.target.value })} /></div>

              <div className="col-span-2 border-t pt-3">
                <p className="font-medium text-sm mb-2">Critérios de Prioridade</p>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    ["is_pcd", "Pessoa com Deficiência"],
                    ["pcd_locomotor", "PcD Locomotor (vaga garantida)"],
                    ["is_tea", "TEA"],
                    ["is_repeater", "Repetente"],
                    ["has_sibling_at_school", "Irmão na escola"],
                    ["is_bolsa_familia", "Bolsa Família"],
                    ["is_violence_dependent", "Vítima de violência"],
                    ["is_in_shelter", "Acolhimento institucional"],
                    ["is_from_public_network", "Rede pública"],
                  ] as const).map(([key, label]) => (
                    <div key={key} className="flex items-center gap-2">
                      <Checkbox checked={(form as any)[key]} onCheckedChange={v => setForm({ ...form, [key]: v })} />
                      <span className="text-sm">{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <Button onClick={handleAdd} className="w-full mt-3">Salvar Candidato</Button>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" /> Inscritos ({filtered.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2 mb-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar por nome..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
            </div>
            <Select value={filterGrade} onValueChange={setFilterGrade}>
              <SelectTrigger className="w-40"><SelectValue placeholder="Série" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as séries</SelectItem>
                {grades.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="inscrito">Inscrito</SelectItem>
                <SelectItem value="contemplado">Contemplado</SelectItem>
                <SelectItem value="lista_espera">Lista Espera</SelectItem>
                <SelectItem value="remanejado">Remanejado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Série</TableHead>
                  <TableHead>1ª Opção</TableHead>
                  <TableHead>Flags</TableHead>
                  <TableHead className="text-center">Score</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((e: any, i: number) => (
                  <TableRow key={e.id}>
                    <TableCell>{i + 1}</TableCell>
                    <TableCell className="font-medium">{e.student_name}</TableCell>
                    <TableCell>{e.desired_grade}</TableCell>
                    <TableCell className="text-sm">{e.school1?.name || "—"}</TableCell>
                    <TableCell>{renderFlags(e)}</TableCell>
                    <TableCell className="text-center font-mono">{e.priority_score || 0}</TableCell>
                    <TableCell>
                      <Badge variant={e.result_status === "contemplado" ? "default" : "outline"} className={
                        e.result_status === "contemplado" ? "bg-success" :
                        e.result_status === "lista_espera" ? "bg-warning" :
                        e.result_status === "remanejado" ? "bg-info" : ""
                      }>
                        {e.result_status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {!filtered.length && (
                  <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Nenhum candidato inscrito</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
