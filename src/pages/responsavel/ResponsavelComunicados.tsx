import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MessageSquare, CalendarDays } from "lucide-react";
import { PageTransition } from "@/components/ui/page-transition";

export default function ResponsavelComunicados() {
  const { session } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["parent-student-data", "self", null],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("get-parent-student-data", { body: {} });
      if (error) return null;
      return data;
    },
    enabled: !!session,
  });

  const comunicados = data?.communications || [];
  const eventos = data?.events || [];

  if (isLoading) {
    return (
      <div className="p-4 space-y-4 max-w-lg mx-auto">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <PageTransition>
    <div className="p-4 space-y-4 max-w-lg mx-auto">
      <h2 className="text-lg font-semibold">Comunicados e Eventos</h2>

      {/* Communications */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-primary" /> Comunicados
          </CardTitle>
        </CardHeader>
        <CardContent>
          {comunicados.length > 0 ? (
            <ul className="space-y-3">
              {comunicados.map((c: any, i: number) => (
                <li key={i} className="flex items-start gap-3 pb-3 border-b last:border-0 last:pb-0">
                  <Badge variant="outline" className="text-[10px] shrink-0 mt-0.5">{c.data}</Badge>
                  <span className="text-sm">{c.titulo}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum comunicado recente.</p>
          )}
        </CardContent>
      </Card>

      {/* Events */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-primary" /> Próximos Eventos
          </CardTitle>
        </CardHeader>
        <CardContent>
          {eventos.length > 0 ? (
            <ul className="space-y-3">
              {eventos.map((e: any, i: number) => (
                <li key={i} className="flex items-start gap-3 pb-3 border-b last:border-0 last:pb-0">
                  <Badge variant="secondary" className="text-[10px] shrink-0 mt-0.5">{e.data}</Badge>
                  <span className="text-sm">{e.titulo}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum evento próximo.</p>
          )}
        </CardContent>
      </Card>
    </div>
    </PageTransition>
  );
}
