import { useState } from "react";
import { Bell, Check, CheckCheck, Inbox, ShieldCheck, MailOpen, AlertTriangle, Info, Archive, Settings, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNotifications } from "@/hooks/useNotifications";

import { PageTransition } from "@/components/ui/page-transition";
import { cn } from "@/lib/utils";

export default function NotificacoesPage() {
  const { allNotifications, unreadCount, isLoadingAll, markAsRead, markAllAsRead } = useNotifications();
  const [tab, setTab] = useState("todas");

  const filtered = allNotifications.filter((n) => {
    if (tab === "nao_lidas") return !n.is_read;
    if (tab === "alertas") return n.type === "warning";
    if (tab === "info") return n.type === "info";
    return true;
  });

  return (
    <PageTransition>
      <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto pb-20">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-2">
               <Bell className="h-6 w-6 text-primary" /> Central de Notificações
            </h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              Acompanhe alertas de sistema, mensagens e atualizações de rede
              {unreadCount > 0 && (
                <Badge variant="destructive" className="bg-rose-500 hover:bg-rose-600 border-none rounded-full px-2 py-0 h-5 text-[10px] font-black uppercase tracking-tighter shadow-sm animate-pulse">
                  {unreadCount} pendentes
                </Badge>
              )}
            </p>
          </div>
          
          <div className="flex items-center gap-2">
             {unreadCount > 0 && (
               <Button onClick={() => markAllAsRead.mutate()} variant="outline" className="h-10 gap-2 border-primary/10 hover:bg-white hover:text-primary rounded-xl transition-all shadow-sm font-bold text-xs">
                 <CheckCheck className="h-4 w-4" /> Marcar tudo como lido
               </Button>
             )}
             <div className="flex bg-white/40 backdrop-blur-md p-1 rounded-xl border border-primary/5 shadow-sm">
                <button className="p-2 hover:bg-white rounded-lg transition-colors text-primary/60 hover:text-primary">
                   <Settings className="h-4 w-4" />
                </button>
             </div>
          </div>
        </div>

        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <div className="overflow-x-auto pb-2 scrollbar-hide">
            <TabsList className="h-11 p-1 bg-white/40 backdrop-blur-md border border-primary/10 rounded-xl inline-flex min-w-full sm:min-w-0">
              <TabsTrigger value="todas" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-xs font-bold transition-all gap-2">
                <Inbox className="h-3.5 w-3.5" /> Todas
              </TabsTrigger>
              <TabsTrigger value="nao_lidas" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-xs font-bold transition-all gap-2">
                <MailOpen className="h-3.5 w-3.5" /> Não Lidas
              </TabsTrigger>
              <TabsTrigger value="alertas" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-xs font-bold transition-all gap-2">
                <AlertTriangle className="h-3.5 w-3.5" /> Alertas
              </TabsTrigger>
              <TabsTrigger value="info" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-6 text-xs font-bold transition-all gap-2">
                <Info className="h-3.5 w-3.5" /> Informativas
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {isLoadingAll ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-24 w-full rounded-3xl bg-white/40 backdrop-blur-md border border-primary/5 relative overflow-hidden">
                     <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <Card className="border-dashed border-primary/10 bg-primary/[0.02] rounded-[2.5rem] overflow-hidden">
                <CardContent className="py-24 text-center text-muted-foreground flex flex-col items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-primary/5 flex items-center justify-center text-primary/40">
                    <Archive className="h-8 w-8" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-foreground text-base tracking-tight">Tudo em ordem por aqui!</p>
                    <p className="text-xs max-w-xs mx-auto">
                      Você não possui notificações pendentes nesta categoria no momento.
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {filtered.map((n) => (
                  <div
                    key={n.id}
                    className={cn(
                      "group relative cursor-pointer p-5 rounded-3xl border transition-all duration-300",
                      "bg-white/70 backdrop-blur-md shadow-premium hover:shadow-xl hover:-translate-y-0.5",
                      !n.is_read ? "border-primary/20 ring-1 ring-primary/5" : "border-primary/5 opacity-80 hover:opacity-100"
                    )}
                    onClick={() => { if (!n.is_read) markAsRead.mutate(n.id); }}
                  >
                    <div className="flex items-start gap-4">
                      <div className="mt-1 relative flex-shrink-0">
                         <div className={cn(
                            "w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg transition-transform group-hover:scale-110",
                            n.type === "warning" ? "bg-rose-500" : "bg-primary"
                         )}>
                            {n.type === "warning" ? <AlertTriangle className="h-6 w-6" /> : <Bell className="h-6 w-6" />}
                         </div>
                         {!n.is_read && (
                           <span className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-rose-500 border-2 border-white animate-pulse shadow-sm" />
                         )}
                      </div>
                      
                      <div className="flex-1 min-w-0 py-0.5">
                        <div className="flex items-center gap-3 flex-wrap mb-1">
                          <p className={cn("text-base tracking-tight", !n.is_read ? "font-black text-foreground" : "font-bold text-muted-foreground")}>{n.title}</p>
                          <div className="flex gap-1.5 h-5">
                             {n.module && (
                               <Badge variant="outline" className="text-[8px] font-black uppercase tracking-widest bg-primary/5 border-primary/10 text-primary px-1.5 py-0 h-4 rounded-full">
                                  {n.module}
                               </Badge>
                             )}
                          </div>
                        </div>
                        <p className={cn("text-sm leading-relaxed max-w-2xl", !n.is_read ? "text-foreground font-medium" : "text-muted-foreground font-medium")}>{n.message}</p>
                        
                        <div className="flex items-center gap-4 mt-3">
                           <div className="flex items-baseline gap-2">
                              <span className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-widest leading-none">
                                {new Date(n.created_at).toLocaleString("pt-BR", {
                                  day: "2-digit", month: "2-digit", year: "numeric"
                                })}
                              </span>
                              <span className="text-[10px] font-black text-primary/60 uppercase tracking-widest leading-none">
                                — {new Date(n.created_at).toLocaleString("pt-BR", {
                                  hour: "2-digit", minute: "2-digit"
                                })}
                              </span>
                           </div>
                        </div>
                      </div>

                      {!n.is_read && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="shrink-0 h-10 w-10 rounded-2xl hover:bg-emerald-50 hover:text-emerald-600 transition-all opacity-0 group-hover:opacity-100"
                          onClick={(e) => { e.stopPropagation(); markAsRead.mutate(n.id); }}
                        >
                          <Check className="h-5 w-5" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Smart Summary Tooltip */}
            <div className="mt-12 p-6 rounded-[2.5rem] bg-gradient-to-br from-primary/10 to-indigo-600/10 border border-primary/10 flex items-center justify-between gap-6 overflow-hidden relative group">
               <div className="absolute right-[-2%] top-0 opacity-10 transform translate-x-1/4 -translate-y-1/4 group-hover:rotate-12 transition-transform duration-700">
                  <Sparkles className="w-48 h-48" />
               </div>
               <div className="relative z-10 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-primary shadow-lg border border-primary/10">
                     <ShieldCheck className="h-7 w-7" />
                  </div>
                  <div className="space-y-1 text-left">
                     <h3 className="text-sm font-black text-foreground tracking-tight uppercase">Resumo Inteligente</h3>
                     <p className="text-[11px] text-muted-foreground font-bold max-w-xl leading-snug">
                        Nossa IA analisou suas notificações: Você tem <strong>{unreadCount}</strong> itens urgentes que requerem sua atenção imediata na gestão de <strong>Busca Ativa</strong>.
                     </p>
                  </div>
               </div>
               <Button className="h-10 px-6 bg-white text-primary hover:bg-primary hover:text-white rounded-xl font-bold text-[10px] uppercase gap-2 shadow-sm transition-all relative z-10 border-none">
                  Ver Prioridades <Sparkles className="h-3.5 w-3.5" />
               </Button>
            </div>
          </div>
        </Tabs>
      </div>
    </PageTransition>
  );
}
