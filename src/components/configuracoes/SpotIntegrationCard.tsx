import { useState } from "react"; // rebuild trigger
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Globe, Plus, RefreshCw, Trash2, Loader2, CheckCircle2, AlertCircle, Bot } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import SpotUserMappingSection from "./SpotUserMappingSection";
import SpotParentMeetingSection from "./SpotParentMeetingSection";
import SpotProvisionSection from "./SpotProvisionSection";

export default function SpotIntegrationCard() {
  const queryClient = useQueryClient();
  const [worldId, setWorldId] = useState("");
  const [entityId, setEntityId] = useState("");
  const [threadId, setThreadId] = useState("");
  const [selectedSchool, setSelectedSchool] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{ synced: number; errors: number } | null>(null);
  const [botSyncing, setBotSyncing] = useState(false);
  const [botResult, setBotResult] = useState<{ processed: number; errors: number } | null>(null);

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-for-spot"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: mappings = [], isLoading: loadingMappings } = useQuery({
    queryKey: ["spot-entities"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("spot_entities")
        .select("*, schools(name)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const addMapping = useMutation({
    mutationFn: async () => {
      if (!worldId || !entityId || !selectedSchool) {
        throw new Error("Preencha todos os campos");
      }
      const { error } = await supabase.from("spot_entities").insert({
        spot_world_id: worldId,
        spot_entity_id: entityId,
        school_id: selectedSchool,
        entity_type: "dashboard",
        spot_thread_id: threadId || null,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["spot-entities"] });
      setWorldId("");
      setEntityId("");
      setThreadId("");
      setSelectedSchool("");
      toast.success("Mapeamento adicionado com sucesso!");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const removeMapping = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("spot_entities").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["spot-entities"] });
      toast.success("Mapeamento removido");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("spot-risk-dashboard");
      if (error) throw error;
      setSyncResult({ synced: data.synced, errors: data.errors });
      queryClient.invalidateQueries({ queryKey: ["spot-entities"] });
      if (data.errors > 0) {
        toast.warning(`Sincronizado ${data.synced} entidades com ${data.errors} erro(s)`);
      } else {
        toast.success(`${data.synced} entidade(s) sincronizada(s) com sucesso!`);
      }
    } catch (err: any) {
      toast.error(`Erro na sincronização: ${err.message}`);
    } finally {
      setSyncing(false);
    }
  };

  const hasThreadMappings = mappings.some((m: any) => m.spot_thread_id);

  const handleBotSync = async () => {
    setBotSyncing(true);
    setBotResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("spot-edu-bot", { body: {} });
      if (error) throw error;
      setBotResult({ processed: data.processed, errors: data.errors });
      if (data.processed > 0) {
        toast.success(`Bot Edu: ${data.processed} mensagem(ns) respondida(s)!`);
      } else {
        toast.info("Bot Edu: Nenhuma menção @edu pendente.");
      }
    } catch (err: any) {
      toast.error(`Erro no Bot Edu: ${err.message}`);
    } finally {
      setBotSyncing(false);
    }
  };

  const hasActiveMappings = mappings.length > 0;

  return (
    <Card className="border-2 border-primary/30">
      <CardContent className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-primary" />
            <h3 className="font-semibold text-lg">Spot Virtual — Painel de Risco</h3>
          </div>
          <Badge variant={hasActiveMappings ? "default" : "secondary"}>
            {hasActiveMappings ? "Ativo" : "Configurar"}
          </Badge>
        </div>

        <p className="text-sm text-muted-foreground">
          Atualiza automaticamente a cor de entidades no metaverso Spot conforme o nível de risco de evasão de cada escola
          (dados da Busca Ativa). Verde = estável, Dourado = atenção, Vermelho = crítico.
        </p>

        {/* Add mapping form */}
        <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
          <h4 className="text-sm font-medium">Adicionar Mapeamento</h4>
         <div className="grid gap-3 md:grid-cols-5 items-end">
            <div className="space-y-1">
              <Label className="text-xs">Escola</Label>
              <Select value={selectedSchool} onValueChange={setSelectedSchool}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {schools.map((s: any) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">World ID (Spot)</Label>
              <Input
                placeholder="ex: abc123"
                value={worldId}
                onChange={(e) => setWorldId(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Entity ID (Spot)</Label>
              <Input
                placeholder="ex: ent_xyz"
                value={entityId}
                onChange={(e) => setEntityId(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Thread ID (Chat Bot Edu)</Label>
              <Input
                placeholder="ex: thread_abc (opcional)"
                value={threadId}
                onChange={(e) => setThreadId(e.target.value)}
              />
            </div>
            <Button
              size="sm"
              onClick={() => addMapping.mutate()}
              disabled={addMapping.isPending || !worldId || !entityId || !selectedSchool}
            >
              <Plus className="h-4 w-4 mr-1" />Adicionar
            </Button>
          </div>
        </div>

        {/* Current mappings */}
        {loadingMappings ? (
          <p className="text-sm text-muted-foreground">Carregando mapeamentos...</p>
        ) : mappings.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Escola</TableHead>
                <TableHead>World ID</TableHead>
                <TableHead>Entity ID</TableHead>
                <TableHead>Thread ID (Bot)</TableHead>
                <TableHead>Última Sinc.</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mappings.map((m: any) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.schools?.name || "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{m.spot_world_id}</TableCell>
                  <TableCell className="font-mono text-xs">{m.spot_entity_id}</TableCell>
                  <TableCell className="font-mono text-xs">{(m as any).spot_thread_id || "—"}</TableCell>
                  <TableCell className="text-xs">
                    {m.last_synced_at
                      ? new Date(m.last_synced_at).toLocaleString("pt-BR")
                      : "Nunca"}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeMapping.mutate(m.id)}
                      disabled={removeMapping.isPending}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="text-sm text-muted-foreground italic">Nenhum mapeamento cadastrado. Adicione acima.</p>
        )}

        {/* Sync buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={handleSync} disabled={syncing || !hasActiveMappings}>
            {syncing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
            Sincronizar Painel
          </Button>
          <Button onClick={handleBotSync} disabled={botSyncing || !hasThreadMappings} variant="outline">
            {botSyncing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Bot className="h-4 w-4 mr-2" />}
            Bot Edu — Processar Chat
          </Button>
          {syncResult && (
            <span className="text-sm flex items-center gap-1">
              {syncResult.errors === 0 ? (
                <><CheckCircle2 className="h-4 w-4 text-emerald-600" />{syncResult.synced} sincronizada(s)</>
              ) : (
                <><AlertCircle className="h-4 w-4 text-amber-600" />{syncResult.synced} ok, {syncResult.errors} erro(s)</>
              )}
            </span>
          )}
          {botResult && (
            <span className="text-sm flex items-center gap-1">
              {botResult.errors === 0 ? (
                <><CheckCircle2 className="h-4 w-4 text-emerald-600" />{botResult.processed} respondida(s)</>
              ) : (
                <><AlertCircle className="h-4 w-4 text-amber-600" />{botResult.processed} ok, {botResult.errors} erro(s)</>
              )}
            </span>
          )}
        </div>

        {/* Provision section */}
        <SpotProvisionSection />

        {/* Parent meeting section */}
        <SpotParentMeetingSection />

        {/* User mapping section */}
        <SpotUserMappingSection />
      </CardContent>
    </Card>
  );
}
