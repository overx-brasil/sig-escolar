import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, CreditCard } from "lucide-react";

export function CreditManagement() {
  const queryClient = useQueryClient();
  const [addDialog, setAddDialog] = useState<{ userId: string; userName: string } | null>(null);
  const [extraCredits, setExtraCredits] = useState("");

  const { data: credits } = useQuery({
    queryKey: ["admin-credits"],
    queryFn: async () => {
      const now = new Date();
      const periodStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
      const { data } = await supabase
        .from("ai_credits")
        .select("*")
        .eq("period_start", periodStart)
        .order("credits_used", { ascending: false });
      return data || [];
    },
  });

  const { data: profiles } = useQuery({
    queryKey: ["admin-profiles-map"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("id, full_name, role, email").order("full_name");
      const map: Record<string, { name: string; role: string; email: string }> = {};
      data?.forEach((p) => {
        map[p.id] = { name: p.full_name || "", role: p.role || "", email: p.email || "" };
      });
      return map;
    },
  });

  const addCreditsMutation = useMutation({
    mutationFn: async ({ userId, amount }: { userId: string; amount: number }) => {
      const credit = credits?.find((c) => c.user_id === userId);
      if (!credit) throw new Error("Créditos não encontrados");
      const { error } = await supabase
        .from("ai_credits")
        .update({ credits_total: credit.credits_total + amount })
        .eq("id", credit.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Créditos adicionados com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["admin-credits"] });
      setAddDialog(null);
      setExtraCredits("");
    },
    onError: () => toast.error("Erro ao adicionar créditos"),
  });

  const totalCredits = credits?.reduce((s, c) => s + c.credits_total, 0) || 0;
  const totalUsed = credits?.reduce((s, c) => s + c.credits_used, 0) || 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Créditos Totais (Mês)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCredits.toLocaleString("pt-BR")}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Créditos Utilizados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUsed.toLocaleString("pt-BR")}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Usuários com Créditos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{credits?.length || 0}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="h-5 w-5" /> Créditos por Usuário
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuário</TableHead>
                <TableHead>Perfil</TableHead>
                <TableHead>Plano</TableHead>
                <TableHead className="text-right">Usado</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">%</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {credits?.map((c) => {
                const p = profiles?.[c.user_id];
                const pct = c.credits_total > 0 ? Math.round((c.credits_used / c.credits_total) * 100) : 0;
                return (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{p?.name || c.user_id.slice(0, 8)}</TableCell>
                    <TableCell><Badge variant="outline">{p?.role}</Badge></TableCell>
                    <TableCell><Badge>{c.plan_type}</Badge></TableCell>
                    <TableCell className="text-right">{c.credits_used}</TableCell>
                    <TableCell className="text-right">{c.credits_total}</TableCell>
                    <TableCell className="text-right">
                      <span className={pct >= 90 ? "text-destructive font-bold" : pct >= 70 ? "text-yellow-600" : ""}>
                        {pct}%
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setAddDialog({ userId: c.user_id, userName: p?.name || "Usuário" })}
                      >
                        <Plus className="h-3 w-3 mr-1" /> Créditos
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!addDialog} onOpenChange={() => setAddDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar Créditos — {addDialog?.userName}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <label className="text-sm font-medium">Quantidade de créditos extras</label>
            <Input
              type="number"
              min={1}
              value={extraCredits}
              onChange={(e) => setExtraCredits(e.target.value)}
              placeholder="Ex: 50"
              className="mt-2"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialog(null)}>Cancelar</Button>
            <Button
              onClick={() => {
                if (addDialog && extraCredits) {
                  addCreditsMutation.mutate({ userId: addDialog.userId, amount: parseInt(extraCredits) });
                }
              }}
              disabled={!extraCredits || addCreditsMutation.isPending}
            >
              Adicionar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
