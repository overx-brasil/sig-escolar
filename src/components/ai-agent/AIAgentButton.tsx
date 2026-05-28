import { useState } from "react";
import { BotMessageSquare } from "lucide-react";
import { AIAgentChat } from "./AIAgentChat";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

export function AIAgentButton() {
  const [isOpen, setIsOpen] = useState(false);
  const { effectiveRole } = useAuth();

  // Hide AI agent for pai_responsavel
  if (effectiveRole === "pai_responsavel") return null;

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-6 right-6 z-40 h-14 w-14 rounded-full",
          "bg-[hsl(207,60%,27%)] text-white shadow-lg",
          "flex items-center justify-center",
          "hover:shadow-xl hover:scale-105 active:scale-95",
          "transition-all duration-200",
          isOpen && "hidden"
        )}
        title="Abrir Edu — Assistente IA"
      >
        <BotMessageSquare className="h-6 w-6" />
      </button>
      <AIAgentChat isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
