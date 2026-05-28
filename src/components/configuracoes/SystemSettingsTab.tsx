import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Settings, Save } from "lucide-react";

interface SystemSettingsTabProps {
  settings: any[];
  profileId?: string;
}

export default function SystemSettingsTab({ settings, profileId }: SystemSettingsTabProps) {
  const queryClient = useQueryClient();
  const [editValues, setEditValues] = useState<Record<string, string>>({});

  const updateSetting = useMutation({
    mutationFn: async ({ id, value }: { id: string; value: string }) => {
      const { error } = await supabase.from("system_settings").update({ value, updated_by: profileId }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["system-settings"] });
      toast.success("Configuração atualizada!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao atualizar"),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Settings className="h-5 w-5" />Parâmetros do Sistema</CardTitle>
        <CardDescription>Configurações gerais da plataforma</CardDescription>
      </CardHeader>
      <CardContent>
        {settings.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">Nenhuma configuração cadastrada. As configurações serão adicionadas conforme necessário.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Chave</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {settings.map((s: any) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium font-mono text-sm">{s.key}</TableCell>
                  <TableCell>
                    <Input
                      value={editValues[s.id] ?? s.value ?? ""}
                      onChange={e => setEditValues(prev => ({ ...prev, [s.id]: e.target.value }))}
                      className="max-w-[200px]"
                    />
                  </TableCell>
                  <TableCell><Badge variant="outline">{s.category}</Badge></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{s.description}</TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" onClick={() => updateSetting.mutate({ id: s.id, value: editValues[s.id] ?? s.value })}>
                      <Save className="h-3 w-3" />
                    </Button>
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
