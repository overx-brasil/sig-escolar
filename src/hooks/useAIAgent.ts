import { useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

interface UsageInfo {
  used: number;
  limit: number;
}

export function useAIAgent() {
  const { profile } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [usage, setUsage] = useState<UsageInfo | null>(null);

  const { data: quickQuestions = [] } = useQuery({
    queryKey: ["ai-quick-questions", profile?.role],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_agent_quick_questions" as any)
        .select("*")
        .eq("role", profile?.role || "")
        .eq("is_active", true)
        .order("sort_order");
      if (error) throw error;
      return data as any[];
    },
    enabled: !!profile?.role,
    staleTime: 5 * 60 * 1000, // 5 min — dados quase estáticos
  });

  const { data: conversations = [], refetch: refetchConversations } = useQuery({
    queryKey: ["ai-conversations", profile?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_agent_conversations" as any)
        .select("id, title, created_at, updated_at")
        .eq("is_active", true)
        .order("updated_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data as any[];
    },
    enabled: !!profile?.id,
  });

  const sendMessage = useCallback(async (question: string, questionType: "predefinida" | "livre" = "livre", mode: "geral" | "consultoria" = "geral") => {
    if (!question.trim() || isLoading) return;

    const userMsg: Message = { role: "user", content: question, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-agent-chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ question, conversationId, questionType, mode }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 429) {
          toast.error(errData.message || "Limite diário atingido");
          if (errData.usage) setUsage(errData.usage);
        } else {
          toast.error(errData.error || "Erro ao consultar o Edu");
        }
        setMessages(prev => prev.slice(0, -1));
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No readable stream");
      
      const decoder = new TextDecoder();
      let buffer = "";
      
      const newAssistantMsg: Message = { role: "assistant", content: "", timestamp: new Date().toISOString() };
      setMessages(prev => [...prev, newAssistantMsg]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n');
        buffer = parts.pop() || "";
        
        for (const part of parts) {
          if (!part.trim()) continue;
          try {
            const parsed = JSON.parse(part);
            if (parsed.type === "chunk" && parsed.text) {
              newAssistantMsg.content += parsed.text;
              setMessages(prev => [...prev.slice(0, -1), { ...newAssistantMsg }]);
            } else if (parsed.type === "metadata") {
              if (parsed.conversationId) setConversationId(parsed.conversationId);
              if (parsed.credits) setUsage({ used: parsed.credits.used, limit: parsed.credits.total });
              refetchConversations();
            }
          } catch(e) {}
        }
      }
    } catch (error) {
      console.error("AI Agent error:", error);
      toast.error("Erro de conexão. Tente novamente.");
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
    }
  }, [conversationId, isLoading, refetchConversations]);

  const loadConversation = useCallback(async (convId: string) => {
    const { data, error } = await supabase
      .from("ai_agent_conversations" as any)
      .select("messages")
      .eq("id", convId)
      .single();
    
    if (!error && data) {
      setMessages((data as any).messages || []);
      setConversationId(convId);
    }
  }, []);

  const newConversation = useCallback(() => {
    setMessages([]);
    setConversationId(null);
  }, []);

  const sendFeedback = useCallback(async (messageIndex: number, rating: "positivo" | "negativo", comment?: string) => {
    if (!conversationId) return;
    await supabase.from("ai_agent_feedback" as any).insert({
      conversation_id: conversationId,
      message_index: messageIndex,
      rating,
      comment,
    } as any);
    toast.success(rating === "positivo" ? "Obrigado pelo feedback! 👍" : "Obrigado, vamos melhorar! 🙏");
  }, [conversationId]);

  const roleSubtitle = (() => {
    switch (profile?.role) {
      case "secretaria_educacao": return "Visão completa da rede municipal";
      case "diretor": return "Sua escola";
      case "secretario_escolar": return "Operacional da escola";
      case "professor": return "Suas turmas e alunos";
      case "pai_responsavel": return "Acompanhamento escolar";
      default: return "Assistente inteligente";
    }
  })();

  const questionsByCategory = quickQuestions.reduce((acc: Record<string, any[]>, q: any) => {
    if (!acc[q.category]) acc[q.category] = [];
    acc[q.category].push(q);
    return acc;
  }, {});

  return {
    messages,
    isLoading,
    conversationId,
    usage,
    quickQuestions,
    questionsByCategory,
    conversations,
    roleSubtitle,
    sendMessage,
    loadConversation,
    newConversation,
    sendFeedback,
  };
}
