import { useState, useEffect, useRef, useMemo } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSidebarMenu } from "@/hooks/useSidebarMenu";
import { MenuItem, MenuGroup } from "@/config/sidebarMenus";
import { LogOut, ShieldCheck, Database, Search, Command } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { AIAgentChat } from "@/components/ai-agent/AIAgentChat";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// ─── Highlight matching text ──────────────────────────────────────────────────
function HighlightText({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <span>{text}</span>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <span>{text}</span>;
  return (
    <span>
      {text.slice(0, idx)}
      <mark className="bg-primary/20 text-primary rounded px-0.5 not-italic font-black">
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </span>
  );
}

// ─── Menu Search Bar ──────────────────────────────────────────────────────────
function MenuSearchBar({ groups, collapsed }: { groups: MenuGroup[]; collapsed: boolean }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const allItems = useMemo(() =>
    groups.flatMap((group) =>
      group.items.map((item) => ({
        ...item,
        groupLabel: group.group,
      }))
    ), [groups]);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return allItems.filter((item) =>
      item.label.toLowerCase().includes(query.toLowerCase()) ||
      item.groupLabel.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 8);
  }, [query, allItems]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const handleSelect = (path: string) => {
    navigate(path);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  };

  if (collapsed) {
    return (
      <button
        onClick={() => inputRef.current?.focus()}
        className="mx-auto w-10 h-10 rounded-xl bg-primary/5 border border-sidebar-border flex items-center justify-center text-primary/50 hover:text-primary transition-all mb-4"
      >
        <Search className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div ref={containerRef} className="mx-4 mb-5 relative" style={{ zIndex: 100 }}>
      <div className="relative group">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50 group-focus-within:text-primary transition-colors" />
        <Input
          ref={inputRef}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          placeholder="Buscar módulo..."
          className="h-9 pl-9 pr-14 text-[10px] font-black uppercase tracking-widest bg-sidebar-accent/50 border-sidebar-border focus:border-primary/30 rounded-xl transition-all"
        />
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          <kbd className="h-5 px-1.5 rounded-md bg-muted/60 border border-sidebar-border text-[8px] font-black text-muted-foreground flex items-center gap-0.5">
            <Command className="h-2.5 w-2.5" />K
          </kbd>
        </div>
      </div>

      {open && query.trim() && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white/95 backdrop-blur-xl rounded-2xl border border-primary/10 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          {results.length > 0 ? (
            <div className="py-1.5 max-h-64 overflow-y-auto">
              {results.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.path}
                    onClick={() => handleSelect(item.path)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-2.5 text-left transition-all hover:bg-primary/5",
                      idx === highlightedIdx ? "bg-primary/5 text-primary" : "text-foreground"
                    )}
                  >
                    <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-black uppercase tracking-tight truncate">
                        <HighlightText text={item.label} query={query} />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-8 flex flex-col items-center gap-2 text-muted-foreground">
              <p className="text-[10px] font-black uppercase tracking-widest opacity-40">Nenhum módulo encontrado</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Sidebar ─────────────────────────────────────────────────────────────

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [agentOpen, setAgentOpen] = useState(false);
  const groups = useSidebarMenu();

  const renderItem = (item: MenuItem) => {
    const exactMatchPaths = ["/", "/super-admin", "/professor", "/responsavel"];
    const active = exactMatchPaths.includes(item.path)
      ? location.pathname === item.path
      : location.pathname === item.path || location.pathname.startsWith(item.path);

    return (
      <SidebarMenuItem key={item.path}>
        <SidebarMenuButton
          asChild
          isActive={active}
          className={cn(
            "h-11 transition-all duration-300 relative group overflow-hidden bg-transparent border-none",
            active
              ? "text-primary bg-primary/10 dark:bg-white/[0.03]"
              : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
          )}
        >
          <Link to={item.path}>
            <item.icon className={cn("h-5 w-5 shrink-0 transition-all", active ? "text-primary scale-110" : "group-hover:scale-110")} />
            {!collapsed && (
              <div className="flex items-center flex-1 min-w-0">
                <span className={cn(
                  "text-[11px] font-semibold truncate transition-all flex-1",
                  active ? "text-primary font-bold" : ""
                )}>
                  {item.label}
                </span>
                {item.isNew && (
                  <span className="ml-2 px-1.5 py-0.5 rounded-full bg-green-500/20 text-green-600 text-[8px] font-black uppercase tracking-widest">Novo</span>
                )}
                {item.badge && item.badge > 0 && (
                  <span className="ml-2 px-1.5 py-0.5 rounded-full bg-primary text-white text-[8px] font-black">{item.badge}</span>
                )}
              </div>
            )}
            {active && (
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary shadow-[0_0_15px_rgba(100,50,255,0.5)] rounded-r-full" />
            )}
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  const initials = profile?.full_name
    ? profile.full_name.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase()
    : "SE";

  return (
    <>
      <Sidebar collapsible="icon" className="bg-sidebar-background border-r border-sidebar-border shadow-2xl selection:bg-primary/30">
        {/* Superior Branding Station */}
        <Link to="/" className="p-6 flex items-center gap-4 mb-2 hover:opacity-80 transition-all">
          <div className="w-10 h-10 rounded-[1.25rem] bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white font-black text-xl shrink-0 shadow-2xl shadow-primary/20">
            S
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-black text-xs leading-tight text-sidebar-foreground uppercase tracking-[0.2em]">SigEscolar</span>
              <span className="text-[9px] text-primary/80 uppercase tracking-[0.3em] font-black mt-1">Quantum SME</span>
            </div>
          )}
        </Link>

        {/* User Card */}
        {!collapsed && (
          <div 
            className="mx-4 mb-6 p-3 rounded-[1.5rem] bg-primary/5 border border-sidebar-border backdrop-blur-md flex items-center gap-3 group hover:bg-primary/10 transition-all cursor-pointer"
            onClick={() => navigate("/meu-perfil")}
          >
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-black text-xs shadow-inner group-hover:scale-105 transition-transform">
              {initials}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-black text-sidebar-foreground truncate uppercase tracking-[0.1em]">{profile?.full_name?.split(" ")[0]}</span>
              <span className="text-[8px] text-muted-foreground font-black uppercase tracking-[0.2em] leading-none mt-1">
                {profile?.role?.replace(/_/g, ' ')}
              </span>
            </div>
            <ShieldCheck className="ml-auto h-3 w-3 text-primary/40 group-hover:text-primary transition-colors" />
          </div>
        )}

        <MenuSearchBar groups={groups} collapsed={collapsed} />

        <SidebarContent className="bg-transparent px-2 gap-6 pb-12 scrollbar-hide">
          {groups.map((group, gi) => (
            <SidebarGroup key={gi} className="py-0 px-2">
              {!collapsed && (
                <SidebarGroupLabel className="text-[9px] font-semibold uppercase tracking-[0.25em] text-muted-foreground/60 mb-3 px-3">
                  {group.group}
                </SidebarGroupLabel>
              )}
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
                  {group.items.map(renderItem)}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>

        {!collapsed && (
          <div className="mt-auto p-6 border-t border-sidebar-border space-y-6">
            <div className="flex flex-col gap-3">
              <div className="flex justify-between text-[8px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Database className="h-3 w-3 text-primary/50" /> Sincronia Cloud
                </div>
                <span className="text-primary animate-pulse">Online</span>
              </div>
              <div className="h-1 w-full bg-primary/10 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-primary to-indigo-600 shadow-[0_0_10px_rgba(100,50,255,0.4)]" style={{ width: "100%" }}></div>
              </div>
            </div>

            <Button
              variant="ghost"
              onClick={signOut}
              className="w-full h-10 justify-start px-3 rounded-xl bg-rose-500/10 text-rose-600 hover:bg-rose-500 hover:text-white transition-all text-[9px] font-black uppercase tracking-[0.2em] border border-rose-500/15"
            >
              <LogOut className="h-4 w-4 mr-3" /> Encerrar Sessão
            </Button>
          </div>
        )}
      </Sidebar>
      <AIAgentChat isOpen={agentOpen} onClose={() => setAgentOpen(false)} />
    </>
  );
}
