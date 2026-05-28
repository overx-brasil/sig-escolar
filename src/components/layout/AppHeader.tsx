import { Bell, LogOut, PanelLeftClose, PanelLeft, Check, User, Settings, KeyRound, BookOpen, Monitor, Fingerprint, Sparkles, Globe } from "lucide-react";
import { startTutorial } from "@/config/tutorialSteps";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useSidebar } from "@/components/ui/sidebar";
import { useNotifications } from "@/hooks/useNotifications";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/hooks/useTheme";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ROLES } from "@/config/userRoles";

const ROLE_LABELS: Record<string, string> = Object.fromEntries(
  ROLES.map(r => [r.value, r.label])
);

export function AppHeader() {
  const { profile, school, signOut, simulatedRole, setSimulatedRole, effectiveRole } = useAuth();
  const { toggleSidebar, state } = useSidebar();
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const { theme, toggleTheme } = useTheme();

  const isDev = profile?.role === "desenvolvedor";

  return (
    <header className="h-16 border-b border-primary/5 bg-white/70 backdrop-blur-xl flex items-center justify-between px-4 md:px-8 shrink-0 sticky top-0 z-30 transition-all duration-300">
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={toggleSidebar} 
          className="h-10 w-10 text-muted-foreground hover:text-primary hover:bg-primary/5 rounded-xl transition-all active:scale-90"
        >
          {state === "collapsed" ? <PanelLeft className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
        </Button>
        <div 
          className="flex items-center gap-3 cursor-pointer transition-all hover:opacity-80 active:scale-95 group" 
          onClick={() => navigate("/")}
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-primary/20 group-hover:rotate-6 transition-transform">
            S
          </div>
          <div className="hidden sm:flex flex-col -space-y-1">
            <h1 className="text-sm font-black tracking-tighter uppercase text-slate-950">
              SigEscolar
            </h1>
            <span className="text-[9px] font-black italic text-primary uppercase tracking-[0.2em] opacity-80">Lúcid Art</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button 
          variant="outline" 
          onClick={() => startTutorial()}
          className="hidden md:flex h-10 border-indigo-500/20 text-indigo-600 bg-indigo-500/5 hover:bg-indigo-500 hover:text-white rounded-xl font-black text-[10px] uppercase tracking-widest gap-2 transition-all active:scale-95 shadow-sm"
        >
          <BookOpen className="h-4 w-4" /> Dicas da IA
        </Button>

        <Button 
          variant="outline" 
          onClick={() => navigate("/transparencia")}
          className="hidden xl:flex h-10 border-primary/20 text-primary bg-primary/5 hover:bg-primary hover:text-white rounded-xl font-black text-[10px] uppercase tracking-widest gap-2 transition-all active:scale-95 shadow-sm"
        >
          <Globe className="h-4 w-4" /> Transparência ODS
        </Button>

        <div className="hidden lg:flex items-center gap-3 mr-4">
          {school?.name && (
            <div className="flex items-center gap-2 px-4 py-1.5 bg-slate-950/5 dark:bg-white/5 border border-black/5 dark:border-white/5 rounded-full backdrop-blur-sm">
              <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              <span className="text-[10px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest truncate max-w-[200px]">
                {school.name}
              </span>
            </div>
          )}
          
          {isDev && simulatedRole && (
            <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20 rounded-full px-4 h-6 text-[9px] font-black uppercase tracking-widest flex items-center gap-2">
              <Fingerprint className="h-3 w-3" /> DEV: {ROLE_LABELS[simulatedRole] || simulatedRole}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5 bg-black/5 dark:bg-white/5 p-1 rounded-2xl border border-black/5 dark:border-white/5">
          {isDev && (
            <Select
              value={simulatedRole || "desenvolvedor"}
              onValueChange={(v) => setSimulatedRole(v === "desenvolvedor" ? null : v)}
            >
              <SelectTrigger className="h-9 w-9 md:w-[160px] text-[10px] font-black uppercase tracking-widest border-none bg-transparent hover:bg-white/50 dark:hover:bg-white/10 rounded-xl px-2">
                <div className="flex items-center gap-2">
                  <Monitor className="h-4 w-4 text-primary shrink-0" />
                  <span className="hidden md:inline truncate text-foreground/70"><SelectValue /></span>
                </div>
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-white/10 shadow-2xl">
                {Object.entries(ROLE_LABELS).map(([key, label]) => (
                  <SelectItem key={key} value={key} className="text-[10px] font-bold uppercase tracking-widest">
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}


          <Popover>
            <PopoverTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-9 w-9 rounded-xl relative hover:bg-white/50 dark:hover:bg-white/10 text-foreground/60 hover:text-primary transition-all"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 &&
                  <span className="absolute top-1 right-1 flex h-3.5 w-3.5 items-center justify-center rounded-lg bg-primary text-[8px] font-black text-white ring-2 ring-white dark:ring-slate-950">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                }
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0 rounded-[2rem] border-white/10 shadow-2xl overflow-hidden mt-2" align="end">
              <div className="flex items-center justify-between px-6 py-4 border-b border-black/5 dark:border-white/5 bg-muted/20">
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground/70">Notificações</h4>
                {unreadCount > 0 &&
                  <Button variant="ghost" size="sm" className="text-[9px] h-7 font-black uppercase tracking-widest text-primary hover:bg-primary/5 rounded-lg" onClick={() => markAllAsRead.mutate()}>
                    <Check className="h-3 w-3 mr-1.5" /> Marcar todas
                  </Button>
                }
              </div>
              <ScrollArea className="max-h-[400px]">
                {notifications.length === 0 ?
                  <div className="py-12 text-center flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-muted/5 flex items-center justify-center text-muted-foreground/30"><Bell className="h-6 w-6" /></div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Fluxo Limpo</p>
                  </div> :
                  notifications.slice(0, 20).map((n) =>
                    <div
                      key={n.id}
                      className={`px-6 py-4 border-b border-black/5 dark:border-white/5 last:border-0 cursor-pointer transition-all hover:bg-primary/5 group ${!n.is_read ? "bg-primary/[0.02]" : ""}`}
                      onClick={() => {if (!n.is_read) markAsRead.mutate(n.id);}}
                    >
                      <div className="flex items-start gap-4">
                        <div className={`mt-1.5 h-2 w-2 rounded-full shrink-0 transition-all ${!n.is_read ? "bg-primary scale-110 shadow-[0_0_8px_rgba(100,50,255,0.5)]" : "bg-muted/30"}`} />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-black text-foreground truncate uppercase tracking-tight">{n.title}</p>
                            {n.type === "warning" && <Badge className="bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 border-none text-[8px] h-4 px-1.5 font-black uppercase tracking-widest">Alerta</Badge>}
                          </div>
                          <p className="text-[10px] text-muted-foreground/80 line-clamp-2 leading-relaxed italic">{n.message}</p>
                          <p className="text-[9px] font-bold text-muted-foreground/40 mt-2 uppercase tracking-widest">
                            {new Date(n.created_at).toLocaleString("pt-BR", { day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                }
              </ScrollArea>
              <div className="border-t border-black/5 dark:border-white/5 p-4 bg-muted/20">
                <Button variant="ghost" size="sm" className="w-full h-10 text-[10px] font-black uppercase tracking-[0.2em] text-primary hover:bg-primary/5 rounded-xl" onClick={() => navigate("/notificacoes")}>
                  Ver Todas as Atividades ↗
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-9 gap-3 px-1.5 group hover:bg-primary/5 rounded-xl transition-all ml-1 border border-transparent hover:border-primary/10">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-[10px] font-black text-white shadow-lg shadow-primary/20 group-active:scale-90 transition-transform">
                  {profile?.full_name?.charAt(0)?.toUpperCase()}
                </div>
                <div className="hidden sm:flex flex-col items-start -space-y-1 mr-2">
                  <span className="text-[10px] font-black text-slate-950 uppercase tracking-tight truncate max-w-[100px]">
                    {profile?.full_name?.split(' ')[0]}
                  </span>
                  <span className="text-[8px] font-black text-primary uppercase tracking-widest opacity-60">Online</span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 rounded-[2rem] border-primary/10 shadow-2xl p-2 mt-2 bg-white/95 backdrop-blur-xl">
              <div className="px-6 py-6 bg-gradient-to-br from-primary to-indigo-600 text-white rounded-[1.5rem] mb-2 relative overflow-hidden group/card shadow-xl shadow-primary/20">
                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover/card:opacity-100 transition-opacity" />
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent pointer-events-none" />
                <div className="relative z-10 space-y-1">
                  <p className="text-xs font-black uppercase tracking-widest text-white/50 leading-none">Usuário Ativo</p>
                  <p className="text-lg font-black tracking-tighter truncate leading-tight uppercase">{profile?.full_name}</p>
                  <p className="text-[10px] font-bold text-white/40 truncate italic">{profile?.email}</p>
                </div>
                <Sparkles className="absolute -right-4 -bottom-4 h-16 w-16 text-white/[0.05] group-hover/card:rotate-12 transition-transform duration-700" />
              </div>
              
              <div className="space-y-1">
                {[
                  { label: "Meu Perfil", icon: User, path: "/meu-perfil" },
                  { label: "Preferências", icon: Settings, path: "/meu-perfil?tab=preferencias" },
                  { label: "Alterar Senha", icon: KeyRound, path: "/meu-perfil?tab=senha" },
                  { label: "Repetir Tutorial", icon: BookOpen, action: () => startTutorial() },
                ].map((item, idx) => (
                  <DropdownMenuItem 
                    key={idx}
                    onClick={() => item.action ? item.action() : navigate(item.path!)}
                    className="flex items-center gap-4 h-11 px-6 rounded-xl hover:bg-primary/5 group cursor-pointer"
                  >
                    <item.icon className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    <span className="text-[10px] font-black uppercase tracking-widest group-hover:text-foreground transition-colors">{item.label}</span>
                  </DropdownMenuItem>
                ))}
              </div>
              
              <DropdownMenuSeparator className="my-2 bg-black/5 dark:bg-white/5" />
              
              <DropdownMenuItem 
                onClick={signOut} 
                className="flex items-center gap-4 h-11 px-6 rounded-xl text-rose-500 hover:bg-rose-500/10 focus:bg-rose-500/10 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span className="text-[10px] font-black uppercase tracking-widest">Encerrar Sessão</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
