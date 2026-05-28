import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTeacherGamification } from "@/hooks/useTeacherGamification";
import { ClipboardCheck, Users, Trophy, User, LogOut, BotMessageSquare, Home } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AIAgentChat } from "@/components/ai-agent/AIAgentChat";

const NAV_ITEMS = [
  { path: "/professor/chamada", label: "Chamada", icon: ClipboardCheck },
  { path: "/professor/turmas", label: "Turmas", icon: Users },
  { path: "/professor/conquistas", label: "Conquistas", icon: Trophy },
  { path: "/professor/perfil", label: "Perfil", icon: User },
];

export function ProfessorAppLayout() {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [agentOpen, setAgentOpen] = useState(false);

  const isTeacher = profile?.role === "professor";
  const { gamification, xpProgress } = useTeacherGamification();

  const initials = profile?.full_name
    ?.split(" ")
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "P";

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-card shadow-sm">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9 border-2 border-primary/20">
              <AvatarFallback className="bg-primary/10 text-primary text-sm font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{profile?.full_name}</p>
              {isTeacher ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    Nível {gamification?.level || 1}
                  </span>
                  <Progress value={xpProgress} className="h-1.5 w-16" />
                  <span className="text-xs font-medium text-primary">
                    {gamification?.points || 0} XP
                  </span>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground capitalize">
                  {profile?.role?.replace(/_/g, " ")} — Modo Supervisão
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")} className="text-muted-foreground" title="Menu Principal">
              <Home className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => signOut()} className="text-muted-foreground" title="Sair">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto pb-20">
        <Outlet />
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t bg-card shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
        <div className="flex items-center justify-around py-2">
          {NAV_ITEMS.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={cn(
                  "flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-colors min-w-[64px]",
                  "active:scale-[0.96]",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <item.icon className={cn("h-5 w-5", isActive && "stroke-[2.5]")} />
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
          {/* Edu Agent */}
          <button
            onClick={() => setAgentOpen(true)}
            className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-colors min-w-[64px] text-muted-foreground hover:text-foreground active:scale-[0.96]"
          >
            <BotMessageSquare className="h-5 w-5" />
            <span className="text-[10px] font-medium">Edu</span>
          </button>
        </div>
      </nav>
      <AIAgentChat isOpen={agentOpen} onClose={() => setAgentOpen(false)} />
    </div>
  );
}
