import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export default function SpotParentMeetingSection() {
  const [worldId, setWorldId] = useState("");
  const [threadId, setThreadId] = useState("");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ pais_notificados: number; alunos_resumidos: number; errors: number } | null>(null);

  const handleRun = async () => {
    if (!worldId || !threadId) {
      toast.error("Preencha World ID e Thread ID da reunião");
      return;
    }
    setRunning(true);
    setResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("spot-parent-meeting", {
        body: { worldId, reuniaoThreadId: threadId },
      });
      if (error) throw error;
      setResult({ pais_notificados: data.pais_notificados, alunos_resumidos: data.alunos_resumidos, errors: data.errors });
      if (data.pais_notificados > 0) {
        toast.success(`${data.pais_notificados} pai(s) notificado(s), ${data.alunos_resumidos} resumo(s) enviado(s)!`);
      } else {
        toast.info(data.message || "Nenhum pai identificado no world.");
      }
    } catch (err: any) {
      toast.error(`Erro: ${err.message}`);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4 text-primary" />
        <h4 className="text-sm font-medium">Reunião de Pais Virtual — Spot</h4>
      </div>
      <p className="text-xs text-muted-foreground">
        Detecta pais presentes no metaverso e envia automaticamente no chat um resumo com frequência, média e alerta de risco do(s) filho(s).
      </p>

      <div className="grid gap-3 md:grid-cols-3 items-end">
        <div className="space-y-1">
          <Label className="text-xs">World ID (Reunião)</Label>
          <Input
            placeholder="ex: world_abc123"
            value={worldId}
            onChange={(e) => setWorldId(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Thread ID (Chat Reunião)</Label>
          <Input
            placeholder="ex: thread_xyz"
            value={threadId}
            onChange={(e) => setThreadId(e.target.value)}
          />
        </div>
        <Button
          size="sm"
          onClick={handleRun}
          disabled={running || !worldId || !threadId}
        >
          {running ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Users className="h-4 w-4 mr-1" />}
          Enviar Resumos
        </Button>
      </div>

      {result && (
        <div className="flex items-center gap-2 text-sm">
          {result.errors === 0 ? (
            <><CheckCircle2 className="h-4 w-4 text-emerald-600" />{result.pais_notificados} pai(s), {result.alunos_resumidos} resumo(s)</>
          ) : (
            <><AlertCircle className="h-4 w-4 text-amber-600" />{result.pais_notificados} pai(s), {result.errors} erro(s)</>
          )}
        </div>
      )}
    </div>
  );
}
