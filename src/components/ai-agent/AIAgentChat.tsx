import { useState, useRef, useEffect } from "react";
import { X, Trash2, Send, ThumbsUp, ThumbsDown, History, ArrowLeft, Loader2, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useAIAgent } from "@/hooks/useAIAgent";
import { QuickQuestions } from "./QuickQuestions";
import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";

interface AIAgentChatProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AIAgentChat({ isOpen, onClose }: AIAgentChatProps) {
  const { profile } = useAuth();
  const [mode, setMode] = useState<"geral" | "consultoria">("geral");
  const {
    messages, isLoading, usage, questionsByCategory,
    conversations, roleSubtitle,
    sendMessage, loadConversation, newConversation, sendFeedback,
  } = useAIAgent();

  const [input, setInput] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState<Record<number, string>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = () => {
    if (!input.trim() || isLoading) return;
    sendMessage(input.trim(), "livre", mode);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  const handleQuickQuestion = (question: string) => {
    sendMessage(question, "predefinida", mode);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFeedback = (index: number, rating: "positivo" | "negativo") => {
    sendFeedback(index, rating);
    setFeedbackGiven(prev => ({ ...prev, [index]: rating }));
  };

  const isConsultoria = mode === "consultoria";

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[400px] bg-background border-l shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
      {/* Header */}
      <div className={cn(
        "text-white px-4 py-3 flex items-center gap-3 shrink-0 transition-colors duration-300",
        isConsultoria ? "bg-[hsl(40,65%,45%)]" : "bg-[hsl(207,60%,27%)]"
      )}>
        {showHistory && (
          <Button variant="ghost" size="icon" className="text-white/80 hover:text-white hover:bg-white/10 h-8 w-8" onClick={() => setShowHistory(false)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
        )}
        <div className={cn(
          "h-9 w-9 rounded-full flex items-center justify-center text-lg shrink-0",
          isConsultoria ? "bg-white/25" : "bg-white/20"
        )}>
          {isConsultoria ? "⚖️" : "🤖"}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">
            {isConsultoria ? "Edu — Consultor de Conformidade" : "Edu — Assistente Inteligente"}
          </p>
          <p className="text-xs text-white/70 truncate">
            {isConsultoria ? "Análise legal e conformidade" : roleSubtitle}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="text-white/80 hover:text-white hover:bg-white/10 h-8 w-8" onClick={() => setShowHistory(!showHistory)} title="Histórico">
            <History className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="text-white/80 hover:text-white hover:bg-white/10 h-8 w-8" onClick={() => { newConversation(); setShowHistory(false); }} title="Nova conversa">
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="text-white/80 hover:text-white hover:bg-white/10 h-8 w-8" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Mode toggle bar */}
      <div className={cn(
        "px-4 py-2 flex items-center justify-between border-b transition-colors duration-300",
        isConsultoria ? "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800" : "bg-muted/30"
      )}>
        <div className="flex items-center gap-2">
          <Scale className={cn("h-4 w-4", isConsultoria ? "text-amber-600" : "text-muted-foreground")} />
          <Label htmlFor="mode-toggle" className="text-xs font-medium cursor-pointer">
            Modo Consultoria
          </Label>
        </div>
        <Switch
          id="mode-toggle"
          checked={isConsultoria}
          onCheckedChange={(checked) => setMode(checked ? "consultoria" : "geral")}
          className={cn(isConsultoria && "data-[state=checked]:bg-amber-600")}
        />
      </div>

      {/* History view */}
      {showHistory ? (
        <ScrollArea className="flex-1">
          <div className="p-3 space-y-2">
            <p className="text-sm font-medium text-muted-foreground px-1">Conversas anteriores</p>
            {conversations.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">Nenhuma conversa ainda</p>
            ) : (
              conversations.map((conv: any) => (
                <button
                  key={conv.id}
                  onClick={() => { loadConversation(conv.id); setShowHistory(false); }}
                  className="w-full text-left p-3 rounded-lg border hover:bg-accent/50 transition-colors"
                >
                  <p className="text-sm font-medium truncate">{conv.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(conv.updated_at).toLocaleDateString("pt-BR")}
                  </p>
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      ) : (
        <>
          {/* Chat area */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto">
            {messages.length === 0 ? (
              <div className="p-4 space-y-4">
                <div className="text-center py-4">
                  <p className="text-sm">
                    Olá, <span className="font-semibold">{profile?.full_name?.split(" ")[0]}</span>! 👋
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {isConsultoria
                      ? "Modo Consultoria ativo. Pergunte sobre conformidade legal, gaps regulatórios e impacto financeiro."
                      : "Sou o Edu, seu assistente inteligente. Escolha uma pergunta abaixo ou digite a sua."}
                  </p>
                </div>
                {isConsultoria && (
                  <div className="flex items-center gap-2 px-2 py-1.5 rounded-md bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                    <span>⚖️</span>
                    <span>Análises baseadas em LDB, LBI, ECA, LGPD, FUNDEB e normativas MEC.</span>
                  </div>
                )}
                <div className="flex items-center gap-2 px-2 py-1.5 rounded-md bg-muted/50 text-xs text-muted-foreground">
                  <span>🔒</span>
                  <span>Seus dados são privados. Eu só acesso informações do seu perfil.</span>
                </div>
                <QuickQuestions questionsByCategory={questionsByCategory} onSelect={handleQuickQuestion} />
              </div>
            ) : (
              <div className="p-3 space-y-3">
                {messages.map((msg, i) => (
                  <div key={i} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                    <div className={cn(
                      "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm",
                      msg.role === "user"
                        ? isConsultoria
                          ? "bg-[hsl(40,65%,45%)] text-white rounded-br-md"
                          : "bg-[hsl(207,60%,27%)] text-white rounded-br-md"
                        : "bg-muted rounded-bl-md"
                    )}>
                      {msg.role === "assistant" ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none [&_table]:text-xs [&_th]:px-2 [&_td]:px-2 [&_p]:my-1 [&_ul]:my-1 [&_ol]:my-1 [&_li]:my-0.5">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      )}
                      <p className={cn("text-[10px] mt-1", msg.role === "user" ? "text-white/50" : "text-muted-foreground")}>
                        {new Date(msg.timestamp).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                      {msg.role === "assistant" && (
                        <div className="flex items-center gap-1 mt-1.5 -mb-0.5">
                          <Button
                            variant="ghost" size="icon"
                            className={cn("h-6 w-6", feedbackGiven[i] === "positivo" && "text-green-600")}
                            onClick={() => handleFeedback(i, "positivo")}
                            disabled={!!feedbackGiven[i]}
                          >
                            <ThumbsUp className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost" size="icon"
                            className={cn("h-6 w-6", feedbackGiven[i] === "negativo" && "text-red-600")}
                            onClick={() => handleFeedback(i, "negativo")}
                            disabled={!!feedbackGiven[i]}
                          >
                            <ThumbsDown className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {isConsultoria ? "Analisando conformidade..." : "Edu está pensando..."}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t p-3 shrink-0 space-y-2">
            {usage && (
              <div className="flex items-center justify-between text-[10px] text-muted-foreground px-1">
                <span>{usage.used} de {usage.limit} perguntas usadas hoje</span>
                {usage.used >= usage.limit && <Badge variant="destructive" className="text-[10px] h-4">Limite atingido</Badge>}
              </div>
            )}
            <div className="flex items-end gap-2">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = Math.min(e.target.scrollHeight, 80) + "px";
                }}
                onKeyDown={handleKeyDown}
                placeholder={
                  isConsultoria
                    ? "Pergunte sobre conformidade, legislação, gaps..."
                    : profile?.role === "secretaria_educacao" ? "Pergunte sobre qualquer escola da rede..." :
                      profile?.role === "professor" ? "Pergunte sobre suas turmas..." :
                      profile?.role === "pai_responsavel" ? "Pergunte sobre seu filho..." :
                      "Pergunte sobre sua escola..."
                }
                className="min-h-[40px] max-h-[80px] resize-none text-sm"
                rows={1}
                disabled={isLoading || (usage ? usage.used >= usage.limit : false)}
              />
              <Button
                size="icon"
                className={cn(
                  "shrink-0 h-10 w-10",
                  isConsultoria
                    ? "bg-[hsl(40,65%,45%)] hover:bg-[hsl(40,65%,38%)]"
                    : "bg-[hsl(207,60%,27%)] hover:bg-[hsl(207,60%,22%)]"
                )}
                onClick={handleSend}
                disabled={!input.trim() || isLoading || (usage ? usage.used >= usage.limit : false)}
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
