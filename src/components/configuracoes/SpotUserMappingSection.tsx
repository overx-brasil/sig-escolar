import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2, UserCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export default function SpotUserMappingSection() {
  const queryClient = useQueryClient();
  const [spotUserId, setSpotUserId] = useState("");
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedSchool, setSelectedSchool] = useState("");
  const [mappingTab, setMappingTab] = useState("alunos");

  // Parent mapping state
  const [parentSpotUserId, setParentSpotUserId] = useState("");
  const [selectedParent, setSelectedParent] = useState("");
  const [selectedParentSchool, setSelectedParentSchool] = useState("");

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-for-spot-mapping"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: students = [] } = useQuery({
    queryKey: ["students-for-spot-mapping", selectedSchool],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("students")
        .select("id, full_name")
        .eq("school_id", selectedSchool)
        .eq("is_active", true)
        .order("full_name");
      if (error) throw error;
      return data;
    },
    enabled: !!selectedSchool,
  });

  const { data: parents = [] } = useQuery({
    queryKey: ["parents-for-spot-mapping", selectedParentSchool],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name")
        .eq("role", "pai_responsavel")
        .order("full_name");
      if (error) throw error;
      return data;
    },
    enabled: mappingTab === "pais",
  });

  const { data: userMappings = [], isLoading } = useQuery({
    queryKey: ["spot-user-mappings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("spot_user_mappings")
        .select("*, students(full_name), schools(name)")
        .not("student_id", "is", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: parentMappings = [], isLoading: loadingParents } = useQuery({
    queryKey: ["spot-parent-mappings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("spot_user_mappings")
        .select("id, spot_user_id, parent_id, school_id, schools(name), created_at")
        .not("parent_id", "is", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      // Fetch parent names
      const parentIds = data.map((m: any) => m.parent_id).filter(Boolean);
      if (parentIds.length) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", parentIds);
        return data.map((m: any) => ({
          ...m,
          parent_name: profiles?.find((p: any) => p.id === m.parent_id)?.full_name || "—",
        }));
      }
      return data.map((m: any) => ({ ...m, parent_name: "—" }));
    },
  });

  const addMapping = useMutation({
    mutationFn: async () => {
      if (!spotUserId || !selectedStudent || !selectedSchool) {
        throw new Error("Preencha todos os campos");
      }
      const { error } = await supabase.from("spot_user_mappings").insert({
        spot_user_id: spotUserId,
        student_id: selectedStudent,
        school_id: selectedSchool,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["spot-user-mappings"] });
      setSpotUserId("");
      setSelectedStudent("");
      toast.success("Mapeamento de aluno adicionado!");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const addParentMapping = useMutation({
    mutationFn: async () => {
      if (!parentSpotUserId || !selectedParent) {
        throw new Error("Preencha todos os campos");
      }
      const { error } = await supabase.from("spot_user_mappings").insert({
        spot_user_id: parentSpotUserId,
        parent_id: selectedParent,
        school_id: selectedParentSchool || null,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["spot-parent-mappings"] });
      setParentSpotUserId("");
      setSelectedParent("");
      toast.success("Mapeamento de pai/responsável adicionado!");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const removeMapping = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("spot_user_mappings").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["spot-user-mappings"] });
      queryClient.invalidateQueries({ queryKey: ["spot-parent-mappings"] });
      toast.success("Mapeamento removido");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
      <div className="flex items-center gap-2">
        <UserCheck className="h-4 w-4 text-primary" />
        <h4 className="text-sm font-medium">Mapeamento de Usuários Spot</h4>
      </div>
      <p className="text-xs text-muted-foreground">
        Vincule IDs de usuários no Spot Virtual a alunos ou pais/responsáveis no SIG.
      </p>

      <Tabs value={mappingTab} onValueChange={setMappingTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="alunos" className="text-xs">
            <UserCheck className="h-3 w-3 mr-1" />Alunos
          </TabsTrigger>
          <TabsTrigger value="pais" className="text-xs">
            <Users className="h-3 w-3 mr-1" />Pais/Responsáveis
          </TabsTrigger>
        </TabsList>

        <TabsContent value="alunos" className="space-y-3">
          <div className="grid gap-3 md:grid-cols-4 items-end">
            <div className="space-y-1">
              <Label className="text-xs">Escola</Label>
              <Select value={selectedSchool} onValueChange={(v) => { setSelectedSchool(v); setSelectedStudent(""); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {schools.map((s: any) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Aluno</Label>
              <Select value={selectedStudent} onValueChange={setSelectedStudent} disabled={!selectedSchool}>
                <SelectTrigger>
                  <SelectValue placeholder={selectedSchool ? "Selecione..." : "Escolha escola primeiro"} />
                </SelectTrigger>
                <SelectContent>
                  {students.map((s: any) => (
                    <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">User ID (Spot)</Label>
              <Input placeholder="ex: user_abc123" value={spotUserId} onChange={(e) => setSpotUserId(e.target.value)} />
            </div>
            <Button size="sm" onClick={() => addMapping.mutate()} disabled={addMapping.isPending || !spotUserId || !selectedStudent}>
              <Plus className="h-4 w-4 mr-1" />Vincular
            </Button>
          </div>

          {isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          ) : userMappings.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Aluno</TableHead>
                  <TableHead>Escola</TableHead>
                  <TableHead>Spot User ID</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {userMappings.map((m: any) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{m.students?.full_name || "—"}</TableCell>
                    <TableCell className="text-xs">{m.schools?.name || "—"}</TableCell>
                    <TableCell className="font-mono text-xs">{m.spot_user_id}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => removeMapping.mutate(m.id)} disabled={removeMapping.isPending}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground italic">Nenhum mapeamento de aluno cadastrado.</p>
          )}
        </TabsContent>

        <TabsContent value="pais" className="space-y-3">
          <div className="grid gap-3 md:grid-cols-4 items-end">
            <div className="space-y-1">
              <Label className="text-xs">Escola (opcional)</Label>
              <Select value={selectedParentSchool} onValueChange={setSelectedParentSchool}>
                <SelectTrigger>
                  <SelectValue placeholder="Todas..." />
                </SelectTrigger>
                <SelectContent>
                  {schools.map((s: any) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Pai/Responsável</Label>
              <Select value={selectedParent} onValueChange={setSelectedParent}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {parents.map((p: any) => (
                    <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">User ID (Spot)</Label>
              <Input placeholder="ex: user_pai_123" value={parentSpotUserId} onChange={(e) => setParentSpotUserId(e.target.value)} />
            </div>
            <Button size="sm" onClick={() => addParentMapping.mutate()} disabled={addParentMapping.isPending || !parentSpotUserId || !selectedParent}>
              <Plus className="h-4 w-4 mr-1" />Vincular
            </Button>
          </div>

          {loadingParents ? (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          ) : parentMappings.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pai/Responsável</TableHead>
                  <TableHead>Escola</TableHead>
                  <TableHead>Spot User ID</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {parentMappings.map((m: any) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{m.parent_name}</TableCell>
                    <TableCell className="text-xs">{m.schools?.name || "—"}</TableCell>
                    <TableCell className="font-mono text-xs">{m.spot_user_id}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => removeMapping.mutate(m.id)} disabled={removeMapping.isPending}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground italic">Nenhum mapeamento de pai/responsável cadastrado.</p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
