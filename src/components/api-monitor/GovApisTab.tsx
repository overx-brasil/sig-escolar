import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { GovBrSignatureModal } from "@/components/gov/GovBrSignatureModal";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Globe, CheckCircle2, XCircle, Clock, Settings, Zap, Loader2,
  ShieldCheck, MapPin, Users, Accessibility, Building2, TrendingUp,
  Heart, BarChart3, Home, DollarSign, HeartPulse, FileSpreadsheet, Scale } from "lucide-react";

const API_ICONS: Record<string, any> = {
  cpf: ShieldCheck,
  cep: MapPin,
  cadunico: Users,
  pcd: Accessibility,
  cnpj: Building2,
  bpc: Heart,
  cadunico_indicadores: BarChart3,
  cadunico_familia: Home,
  faixa_renda: DollarSign,
  cns: HeartPulse,
  siconfi: FileSpreadsheet,
  siconfi_fiscal: FileSpreadsheet,
  pncp: TrendingUp,
  supplier: ShieldCheck,
  environmental: MapPin,
  datajud: Scale,
  bacen: DollarSign,
  ibge: Globe,
  querido_diario: FileSpreadsheet,
};

export function GovApisTab() {
  const queryClient = useQueryClient();
  const [editingApi, setEditingApi] = useState<any>(null);
  const [formData, setFormData] = useState({ client_id: "", client_secret: "", token_url: "" });
  // client_secret is write-only — never read back from the database
  const [testingApi, setTestingApi] = useState<string | null>(null);
  const [signingModalOpen, setSigningModalOpen] = useState(false);

  const { data: configs, isLoading } = useQuery({
    queryKey: ["gov-api-configs"],
    queryFn: async () => {
      const { data } = await supabase.from("gov_api_config").select("id, api_name, api_label, api_url, client_id, token_url, enabled, last_tested_at, last_test_status, vault_secret_id").order("api_name");
      return (data || []) as any[];
    },
  });

  const { data: logs } = useQuery({
    queryKey: ["gov-api-logs-recent"],
    queryFn: async () => {
      const { data } = await supabase
        .from("gov_api_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      return (data || []) as any[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (apiConfig: any) => {
      // Update non-secret fields
      const { error } = await supabase
        .from("gov_api_config")
        .update({
          client_id: apiConfig.client_id,
          token_url: apiConfig.token_url || "https://sso.acesso.gov.br/token",
          enabled: true,
        })
        .eq("id", apiConfig.id);
      if (error) throw error;

      // Store secret in Vault via SECURITY DEFINER function
      if (apiConfig.client_secret) {
        const { error: vaultError } = await supabase.rpc("upsert_gov_api_secret", {
          p_api_config_id: apiConfig.id,
          p_client_secret: apiConfig.client_secret,
        });
        if (vaultError) throw vaultError;
      }
    },
    onSuccess: () => {
      toast.success("Credenciais salvas com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["gov-api-configs"] });
      setEditingApi(null);
    },
    onError: (err: any) => toast.error(`Erro ao salvar: ${err.message}`),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase.from("gov_api_config").update({ enabled }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gov-api-configs"] });
    },
  });

  const testMutation = useMutation({
    mutationFn: async (apiName: string) => {
      setTestingApi(apiName);
    const testBodies: Record<string, any> = {
        cpf: { cpf: "00000000000" },
        cep: { cep: "01001000" },
        cadunico: { cpf: "00000000000" },
        pcd: { cpf: "00000000000" },
        cnpj: { cnpj: "00000000000191" },
        bpc: { cpf: "00000000000" },
        cadunico_indicadores: { cpf: "00000000000" },
        cadunico_familia: { cpf: "00000000000" },
        faixa_renda: { cpf: "00000000000" },
        cns: { cpf: "00000000000" },
        siconfi: { ente: "1234567", exercicio: "2024" },
        siconfi_fiscal: { ente: "1234567", exercicio: "2024" },
        pncp: { municipio_ibge: "1234567" },
        supplier: { cnpj: "00000000000191" },
        environmental: { lat: -3.7319, lng: -38.5267 },
        datajud: { processo: "0000000-00.0000.0.00.0000" },
        bacen: { indices: ["IPCA"] },
        ibge: { municipio_ibge: "1234567" },
        querido_diario: { municipio_ibge: "1234567", query: "educação" },
      };
      const functionMap: Record<string, string> = {
        cpf: "gov-cpf-validate",
        cep: "gov-cep-lookup",
        cadunico: "gov-cadunico-check",
        pcd: "gov-pcd-check",
        cnpj: "gov-cnpj-lookup",
        bpc: "gov-bpc-check",
        cadunico_indicadores: "gov-cadunico-indicadores",
        cadunico_familia: "gov-cadunico-familia",
        faixa_renda: "gov-faixa-renda",
        cns: "gov-cns-lookup",
        siconfi: "gov-siconfi-lookup",
        siconfi_fiscal: "gov-siconfi-fiscal",
        pncp: "gov-pncp-licitacoes",
        supplier: "gov-supplier-check",
        environmental: "gov-environmental-monitor",
        datajud: "gov-datajud-check",
        bacen: "gov-bacen-indices",
        ibge: "gov-ibge-municipio",
        querido_diario: "gov-querido-diario",
      };
      const start = performance.now();
      const { data, error } = await supabase.functions.invoke(functionMap[apiName], {
        body: testBodies[apiName],
      });
      const elapsed = Math.round(performance.now() - start);
      const status = error ? "error" : (data?.success ? "ok" : "warning");

      await supabase.from("gov_api_config").update({
        last_tested_at: new Date().toISOString(),
        last_test_status: status,
      }).eq("api_name", apiName);

      return { status, elapsed, message: data?.error || error?.message || "OK", source: data?.source };
    },
    onSuccess: (result, apiName) => {
      setTestingApi(null);
      queryClient.invalidateQueries({ queryKey: ["gov-api-configs"] });
      queryClient.invalidateQueries({ queryKey: ["gov-api-logs-recent"] });
      if (result.status === "ok") {
        toast.success(`${apiName.toUpperCase()}: Resposta em ${result.elapsed}ms${result.source ? ` (fonte: ${result.source})` : ""}`);
      } else if (result.status === "warning") {
        toast.warning(`${apiName.toUpperCase()}: ${result.message}`);
      } else {
        toast.error(`${apiName.toUpperCase()}: ${result.message}`);
      }
    },
    onError: () => setTestingApi(null),
  });

  const configuredCount = configs?.filter(c => c.enabled && c.client_id && c.vault_secret_id).length || 0;
  const _arsenalCount = 8; // Number of new Arsenal APIs
  const totalCalls = logs?.length || 0;
  const successCalls = logs?.filter(l => l.success).length || 0;
  const avgResponseTime = logs?.length ? Math.round(logs.reduce((s, l) => s + (l.response_time_ms || 0), 0) / logs.length) : 0;

  return (
    <div className="space-y-6">
      
      {/* Teste de Integração: Componente Visual Gov.br Assinatura */}
      <div className="bg-primary/5 border border-primary/20 rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
         <div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
               <ShieldCheck className="h-5 w-5 text-primary" />
               Assinatura Digital Gov.br
            </h3>
            <p className="text-xs text-muted-foreground font-medium max-w-2xl mt-1">
               Teste a integração do visualizador e emissor PKCS#7 da Assinatura Avançada ICP-Brasil.
            </p>
         </div>
         <Button onClick={() => setSigningModalOpen(true)} className="rounded-xl px-6 bg-[#00A150] hover:bg-[#008942] text-white shadow-md font-bold transition-all h-12">
            Testar Modal de Assinatura
         </Button>
      </div>

      <GovBrSignatureModal 
         open={signingModalOpen} 
         onOpenChange={setSigningModalOpen} 
         documentId="TESTE-DOC-123" 
         documentTitle="Certificado de Conclusão / Histórico Escolar" 
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="APIs Configuradas"
          value={`${configuredCount}/11`}
          iconComponent={Globe}
          gradient="bg-gradient-to-br from-primary to-primary/70"
          borderColor="border-l-primary"
        />
        <MetricCard
          title="Total de Chamadas"
          value={totalCalls}
          iconComponent={TrendingUp}
          gradient="bg-gradient-to-br from-blue-600 to-blue-500"
          borderColor="border-l-blue-500"
        />
        <MetricCard
          title="Taxa de Sucesso"
          value={totalCalls > 0 ? `${Math.round((successCalls / totalCalls) * 100)}%` : "—"}
          iconComponent={CheckCircle2}
          gradient="bg-gradient-to-br from-green-600 to-green-500"
          borderColor="border-l-green-500"
        />
        <MetricCard
          title="Tempo Médio"
          value={avgResponseTime > 0 ? `${avgResponseTime}ms` : "—"}
          iconComponent={Clock}
          gradient="bg-gradient-to-br from-amber-600 to-amber-500"
          borderColor="border-l-amber-500"
        />
      </div>

      {/* API Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {configs?.map(config => {
          const Icon = API_ICONS[config.api_name] || Globe;
          const isConfigured = config.enabled && config.client_id && config.vault_secret_id;
          const apiLogs = logs?.filter(l => l.api_name === config.api_name) || [];
          const _lastLog = apiLogs[0];

          return (
            <Card key={config.id} className="transition-all hover:shadow-md">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isConfigured ? "bg-green-100 dark:bg-green-900/30" : "bg-muted"}`}>
                      <Icon className={`h-4 w-4 ${isConfigured ? "text-green-600" : "text-muted-foreground"}`} />
                    </div>
                    <div>
                      <span className="font-medium text-sm">{config.api_label}</span>
                      <p className="text-xs text-muted-foreground">{config.api_name.toUpperCase()}</p>
                    </div>
                  </div>
                  <Badge variant={isConfigured ? "default" : "secondary"}>
                    {isConfigured ? "Ativa" : "Pendente"}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-xs text-muted-foreground">Chamadas</p>
                    <p className="text-sm font-semibold">{apiLogs.length}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Sucesso</p>
                    <p className="text-sm font-semibold text-green-600">
                      {apiLogs.length > 0 ? `${Math.round((apiLogs.filter(l => l.success).length / apiLogs.length) * 100)}%` : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Status</p>
                    <p className="text-sm font-semibold">
                      {config.last_test_status === "ok" ? "✅" : config.last_test_status === "error" ? "❌" : "—"}
                    </p>
                  </div>
                </div>

                {config.last_tested_at && (
                  <p className="text-xs text-muted-foreground">
                    Último teste: {format(new Date(config.last_tested_at), "dd/MM HH:mm")}
                  </p>
                )}

                <div className="flex gap-2">
                  <Button
                    size="sm" variant="outline" className="flex-1"
                    disabled={testingApi === config.api_name}
                    onClick={() => testMutation.mutate(config.api_name)}
                  >
                    {testingApi === config.api_name ? (
                      <><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Testando</>
                    ) : (
                      <><Zap className="h-3 w-3 mr-1" /> Testar</>
                    )}
                  </Button>

                  <Dialog open={editingApi?.id === config.id} onOpenChange={(open) => {
                    if (open) {
                      setEditingApi(config);
                      setFormData({
                        client_id: config.client_id || "",
                        client_secret: "",
                        token_url: config.token_url || "https://sso.acesso.gov.br/token",
                      });
                    } else {
                      setEditingApi(null);
                    }
                  }}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="ghost"><Settings className="h-3 w-3" /></Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Configurar {config.api_label}</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Client ID (Conecta gov.br)</Label>
                          <Input
                            value={formData.client_id}
                            onChange={(e) => setFormData(p => ({ ...p, client_id: e.target.value }))}
                            placeholder="Ex: seu-client-id"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Client Secret</Label>
                          <Input
                            type="password"
                            value={formData.client_secret}
                            onChange={(e) => setFormData(p => ({ ...p, client_secret: e.target.value }))}
                            placeholder={config.vault_secret_id ? "••••••••  (já configurado, deixe vazio para manter)" : "Ex: seu-client-secret"}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Token URL</Label>
                          <Input
                            value={formData.token_url}
                            onChange={(e) => setFormData(p => ({ ...p, token_url: e.target.value }))}
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={config.enabled}
                            onCheckedChange={(checked) => toggleMutation.mutate({ id: config.id, enabled: checked })}
                          />
                          <Label>API Habilitada</Label>
                        </div>
                        <Button
                          className="w-full"
                          onClick={() => saveMutation.mutate({ ...config, ...formData })}
                          disabled={saveMutation.isPending}
                        >
                          {saveMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                          Salvar Credenciais
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Recent Logs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Chamadas Recentes</CardTitle>
          <CardDescription>Últimas 50 chamadas às APIs governamentais</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>API</TableHead>
                  <TableHead>Endpoint</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tempo</TableHead>
                  <TableHead>Resultado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!logs?.length ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      Nenhuma chamada registrada ainda
                    </TableCell>
                  </TableRow>
                ) : logs.map((log: any) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-sm">
                      {log.created_at ? format(new Date(log.created_at), "dd/MM HH:mm:ss") : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">{log.api_name?.toUpperCase()}</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{log.endpoint || "—"}</TableCell>
                    <TableCell className="text-sm font-medium">{log.status_code || "—"}</TableCell>
                    <TableCell className="text-sm">{log.response_time_ms ? `${log.response_time_ms}ms` : "—"}</TableCell>
                    <TableCell>
                      {log.success ? (
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-destructive" />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
