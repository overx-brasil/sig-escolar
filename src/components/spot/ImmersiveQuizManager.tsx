import { useState } from "react";
import { Trophy, Clock, Send, CheckCircle2, AlertCircle, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface ImmersiveQuizManagerProps {
  lessonId?: string;
  onSyncGrade?: (grade: number) => void;
}

export function ImmersiveQuizManager({ lessonId, onSyncGrade }: ImmersiveQuizManagerProps) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastQuiz, setLastQuiz] = useState<{
    id: string;
    title: string;
    score: number;
    status: "pending" | "synced";
    timestamp: Date;
  } | null>(null);

  // Simulação de recebimento de dado do Spot Virtual
  const simulateQuizCompletion = () => {
    setLastQuiz({
      id: "qz_" + Math.random().toString(36).substr(2, 9),
      title: "Desafio de Biologia Celular (3D)",
      score: 8.5,
      status: "pending",
      timestamp: new Date()
    });
    toast.success("Novo resultado de quiz recebido do Metaverso!");
  };

  const syncToSig = async () => {
    if (!lastQuiz) return;
    setIsSyncing(true);
    
    // Simulação de chamada para Edge Function
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setLastQuiz({ ...lastQuiz, status: "synced" });
    setIsSyncing(false);
    onSyncGrade?.(lastQuiz.score);
    toast.success("Nota sincronizada com o Diário de Classe do SIG!");
  };

  return (
    <Card className="border-t-4 border-t-amber-500 shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-500" /> Gamificação Imersiva
          </CardTitle>
          <Badge variant="outline" className="text-xs">SPOT SYNC</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!lastQuiz ? (
          <div className="text-center py-6 border-2 border-dashed rounded-lg space-y-3">
            <Clock className="h-8 w-8 text-muted-foreground mx-auto animate-pulse" />
            <div className="space-y-1">
              <p className="text-xs font-semibold">Aguardando Atividade...</p>
              <p className="text-[10px] text-muted-foreground px-4">As notas aparecerão aqui assim que o aluno concluir um desafio no Spot.</p>
            </div>
            <Button variant="ghost" size="sm" className="text-[10px]" onClick={simulateQuizCompletion}>
               Simular Resultado (Dev)
            </Button>
          </div>
        ) : (
          <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
            <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-lg border flex items-start gap-3">
              <div className="w-10 h-10 rounded bg-amber-100 dark:bg-amber-950 flex items-center justify-center shrink-0">
                <TrendingUp className="h-5 w-5 text-amber-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold truncate">{lastQuiz.title}</p>
                <p className="text-[10px] text-muted-foreground">Concluído em: {lastQuiz.timestamp.toLocaleTimeString()}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-black text-amber-600">{lastQuiz.score}</p>
                <p className="text-[10px] uppercase font-bold text-muted-foreground">Score</p>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-bold">
                <span>QUALIDADE DA RESPOSTA</span>
                <span>85%</span>
              </div>
              <Progress value={85} className="h-1.5 bg-slate-200" />
            </div>

            <div className="flex items-center gap-2 p-2 bg-indigo-50 dark:bg-indigo-950/30 rounded text-[10px]">
               {lastQuiz.status === "synced" ? (
                 <>
                   <CheckCircle2 className="h-3 w-3 text-green-600" />
                   <span className="font-semibold text-green-700 dark:text-green-400">Sincronizado com Registro Escolar</span>
                 </>
               ) : (
                 <>
                   <AlertCircle className="h-3 w-3 text-amber-600" />
                   <span className="font-semibold text-amber-700 dark:text-amber-400">Pendente de Sincronização</span>
                 </>
               )}
            </div>
          </div>
        )}
      </CardContent>
      {lastQuiz && lastQuiz.status === "pending" && (
        <CardFooter className="pt-0">
          <Button 
            className="w-full gap-2 text-xs h-9 bg-amber-600 hover:bg-amber-700" 
            onClick={syncToSig}
            disabled={isSyncing}
          >
            <Send className={isSyncing ? "h-3 w-3 animate-spin" : "h-3 w-3"} />
            {isSyncing ? "Sincronizando..." : "Lançar Nota no SIG"}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
