import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { FileWarning, CheckCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { logAudit } from "@/lib/auditLog";

export default function LgpdTicketsTab() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();

  const { data: tickets = [] } = useQuery({
    queryKey: ["lgpd-tickets"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("support_tickets")
        .select("*")
        .eq("category", "LGPD")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const handleAnonymize = async (ticket: any) => {
    if (!confirm("Confirma a anonimização dos dados deste aluno? Esta ação é irreversível.")) return;

    const { error } = await supabase.from("students").update({
      full_name: "Aluno Anonimizado",
      social_name: null,
      cpf: null,
      rg: null,
      photo_url: null,
      father_name: null,
      father_cpf: null,
      father_phone: null,
      mother_name: null,
      mother_cpf: null,
      mother_phone: null,
      guardian_name: null,
      guardian_cpf: null,
      guardian_phone: null,
      guardian_email: null,
      nis_number: null,
      phone: null,
      email: null,
      notes: "Dados anonimizados por solicitação LGPD",
    } as any).eq("id", ticket.student_id);

    if (error) {
      toast.error("Erro ao anonimizar: " + error.message);
      return;
    }

    await supabase.from("support_tickets").update({
      status: "Resolvido",
      resolved_at: new Date().toISOString(),
      resolved_by: profile?.id,
    } as any).eq("id", ticket.id);

    logAudit({
      action: "LGPD_ANONYMIZE",
      table_name: "students",
      record_id: ticket.student_id,
      module: "LGPD",
      new_values: { anonymized: true },
    });

    toast.success("Dados anonimizados com sucesso!");
    queryClient.invalidateQueries({ queryKey: ["lgpd-tickets"] });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileWarning className="h-5 w-5" /> Solicitações LGPD
        </CardTitle>
        <CardDescription>Gerenciamento de solicitações de exclusão/anonimização de dados</CardDescription>
      </CardHeader>
      <CardContent>
        {!tickets.length ? (
          <p className="text-center text-muted-foreground py-8">Nenhuma solicitação LGPD pendente.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Assunto</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tickets.map((t: any) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <p className="font-medium">{t.subject}</p>
                    <p className="text-xs text-muted-foreground">{t.description?.slice(0, 80)}</p>
                  </TableCell>
                  <TableCell className="text-sm">{new Date(t.created_at).toLocaleDateString("pt-BR")}</TableCell>
                  <TableCell>
                    <Badge variant={t.status === "Resolvido" ? "default" : "secondary"}>
                      {t.status === "Resolvido" && <CheckCircle className="h-3 w-3 mr-1" />}
                      {t.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {t.status === "Aberto" && t.student_id && (
                      <Button size="sm" variant="destructive" onClick={() => handleAnonymize(t)}>
                        Anonimizar
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
