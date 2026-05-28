import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Rocket, Search } from "lucide-react";
import { formatPhone } from "@/lib/validators";

const STATES = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG",
  "PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
];

interface IBGEMunicipio {
  id: number;
  nome: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

function formatCNPJ(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 14);
  return digits
    .replace(/(\d{2})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}

export function ProductionSeedModal({ open, onOpenChange, onSuccess }: Props) {
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [municipios, setMunicipios] = useState<IBGEMunicipio[]>([]);
  const [loadingMunicipios, setLoadingMunicipios] = useState(false);
  const [municipioSearch, setMunicipioSearch] = useState("");
  const [form, setForm] = useState({
    municipality_name: "",
    state: "",
    academic_year: new Date().getFullYear(),
    admin_email: "",
    admin_password: "",
    admin_name: "",
    zip_code: "",
    address: "",
    school_name: "",
    secretary_name: "",
    cnpj: "",
    phone: "",
    mayor_name: "",
  });

  // Fetch municipalities when state changes
  useEffect(() => {
    if (!form.state) {
      setMunicipios([]);
      return;
    }
    setLoadingMunicipios(true);
    setForm((f) => ({ ...f, municipality_name: "" }));
    fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${form.state}/municipios?orderBy=nome`)
      .then((r) => r.json())
      .then((data: IBGEMunicipio[]) => setMunicipios(data))
      .catch(() => toast.error("Erro ao carregar municípios do IBGE"))
      .finally(() => setLoadingMunicipios(false));
  }, [form.state]);

  const filteredMunicipios = municipios.filter((m) =>
    m.nome.toLowerCase().includes(municipioSearch.toLowerCase())
  );

  const handleSubmit = async () => {
    if (!form.municipality_name || !form.state || !form.admin_email || !form.admin_password || !form.admin_name || !form.school_name || !form.secretary_name) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    if (form.admin_password.length < 8) {
      toast.error("Senha deve ter pelo menos 8 caracteres");
      return;
    }

    setLoading(true);
    setLogs([]);

    try {
      const { data, error } = await supabase.functions.invoke("seed-production", {
        body: {
          ...form,
          cnpj: form.cnpj.replace(/\D/g, "") || undefined,
          phone: form.phone.replace(/\D/g, "") || undefined,
        },
      });

      if (error) throw error;

      setLogs(data.log || []);

      if (data.success) {
        toast.success("Seed de produção executado com sucesso!");
        onSuccess();
      } else {
        toast.error("Seed falhou — verifique os logs abaixo");
      }
    } catch (e: any) {
      toast.error(`Erro: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Rocket className="h-5 w-5" /> Seed de Produção
          </DialogTitle>
          <DialogDescription>
            Popula dados mínimos para go-live: config institucional, escola, usuário admin, disciplinas BNCC e calendário letivo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Dados do Município */}
          <p className="text-sm font-medium border-b pb-1">📍 Dados do Município</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="state">Estado *</Label>
              <Select value={form.state} onValueChange={(v) => setForm((f) => ({ ...f, state: v }))}>
                <SelectTrigger id="state"><SelectValue placeholder="UF" /></SelectTrigger>
                <SelectContent>
                  {STATES.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="municipality">Município *</Label>
              <Select
                value={form.municipality_name}
                onValueChange={(v) => setForm((f) => ({ ...f, municipality_name: v }))}
                disabled={!form.state || loadingMunicipios}
              >
                <SelectTrigger id="municipality">
                  <SelectValue placeholder={loadingMunicipios ? "Carregando..." : "Selecione"} />
                </SelectTrigger>
                <SelectContent>
                  <div className="px-2 pb-2">
                    <div className="flex items-center gap-2 border rounded-md px-2">
                      <Search className="h-3.5 w-3.5 text-muted-foreground" />
                      <input
                        className="flex-1 py-1.5 text-sm bg-transparent outline-none placeholder:text-muted-foreground"
                        placeholder="Buscar município..."
                        value={municipioSearch}
                        onChange={(e) => setMunicipioSearch(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  </div>
                  {filteredMunicipios.slice(0, 50).map((m) => (
                    <SelectItem key={m.id} value={m.nome}>{m.nome}</SelectItem>
                  ))}
                  {filteredMunicipios.length > 50 && (
                    <div className="px-2 py-1 text-xs text-muted-foreground">
                      Mostrando 50 de {filteredMunicipios.length} — refine a busca
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="zip_code">CEP</Label>
              <Input
                id="zip_code"
                placeholder="00000-000"
                value={form.zip_code}
                onChange={(e) => setForm((f) => ({ ...f, zip_code: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="address">Endereço</Label>
              <Input
                id="address"
                placeholder="Rua, nº, bairro"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              />
            </div>
          </div>

          {/* Secretaria */}
          <p className="text-sm font-medium border-b pb-1">🏛️ Secretaria de Educação</p>
          <div className="space-y-1.5">
            <Label htmlFor="secretary_name">Nome do(a) Secretário(a) *</Label>
            <Input
              id="secretary_name"
              placeholder="Ex: Maria da Silva"
              value={form.secretary_name}
              onChange={(e) => setForm((f) => ({ ...f, secretary_name: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cnpj">CNPJ da Secretaria</Label>
              <Input
                id="cnpj"
                placeholder="00.000.000/0000-00"
                value={form.cnpj}
                onChange={(e) => setForm((f) => ({ ...f, cnpj: formatCNPJ(e.target.value) }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Telefone de Contato</Label>
              <Input
                id="phone"
                placeholder="(00) 00000-0000"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: formatPhone(e.target.value) }))}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mayor_name">Nome do(a) Prefeito(a)</Label>
            <Input
              id="mayor_name"
              placeholder="Ex: João Pereira"
              value={form.mayor_name}
              onChange={(e) => setForm((f) => ({ ...f, mayor_name: e.target.value }))}
            />
          </div>

          {/* Escola */}
          <p className="text-sm font-medium border-b pb-1">🏫 Escola Inicial</p>
          <div className="space-y-1.5">
            <Label htmlFor="school_name">Nome da Escola *</Label>
            <Input
              id="school_name"
              placeholder="Ex: Escola Municipal João da Silva"
              value={form.school_name}
              onChange={(e) => setForm((f) => ({ ...f, school_name: e.target.value }))}
            />
          </div>

          {/* Ano Letivo */}
          <div className="space-y-1.5">
            <Label htmlFor="year">Ano Letivo</Label>
            <Input
              id="year"
              type="number"
              value={form.academic_year}
              onChange={(e) => setForm((f) => ({ ...f, academic_year: Number(e.target.value) }))}
            />
          </div>

          {/* Usuário Admin */}
          <div className="border-t pt-3 space-y-3">
            <p className="text-sm font-medium">👤 Usuário Admin</p>
            <div className="space-y-1.5">
              <Label htmlFor="admin_name">Nome completo *</Label>
              <Input
                id="admin_name"
                placeholder="Nome do(a) administrador(a)"
                value={form.admin_name}
                onChange={(e) => setForm((f) => ({ ...f, admin_name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin_email">E-mail institucional *</Label>
              <Input
                id="admin_email"
                type="email"
                placeholder="secretaria@municipio.gov.br"
                value={form.admin_email}
                onChange={(e) => setForm((f) => ({ ...f, admin_email: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin_password">Senha inicial *</Label>
              <Input
                id="admin_password"
                type="password"
                placeholder="Mínimo 8 caracteres"
                value={form.admin_password}
                onChange={(e) => setForm((f) => ({ ...f, admin_password: e.target.value }))}
              />
            </div>
          </div>

          {logs.length > 0 && (
            <div className="bg-muted rounded-lg p-3 space-y-1 text-xs font-mono max-h-40 overflow-y-auto">
              {logs.map((l, i) => (
                <div key={i}>{l}</div>
              ))}
            </div>
          )}

          <Button onClick={handleSubmit} disabled={loading} className="w-full gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
            {loading ? "Executando seed..." : "Executar Seed de Produção"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
