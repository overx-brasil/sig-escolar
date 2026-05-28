import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Shirt } from "lucide-react";
import { toast } from "sonner";
import { MOCK_UNIFORM_ITEMS } from "@/lib/mockData";

const CATEGORIES = ["Camisa", "Calça", "Short", "Saia", "Tênis", "Meias", "Agasalho", "Mochila", "Kit Escolar", "Outro"];
const SIZES = ["PP", "P", "M", "G", "GG", "XGG", "2", "4", "6", "8", "10", "12", "14", "16", "28", "30", "32", "34", "36", "38", "40", "42"];

interface UniformItem {
  id: string;
  name: string;
  category: string;
  description: string | null;
  available_sizes: string[];
  photo_url: string | null;
  is_active: boolean;
}

export function UniformCatalog() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<UniformItem | null>(null);
  const [form, setForm] = useState({ name: "", category: "Camisa", description: "", available_sizes: [] as string[] });

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["uniform-items"],
    queryFn: async () => {
      const { data, error } = await supabase.from("uniform_items").select("*").order("name");
      if (error && (!data || data.length === 0)) return MOCK_UNIFORM_ITEMS as UniformItem[];
      return data as UniformItem[] || [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (item: typeof form & { id?: string }) => {
      if (item.id) {
        const { error } = await supabase.from("uniform_items").update({
          name: item.name, category: item.category, description: item.description || null,
          available_sizes: item.available_sizes,
        }).eq("id", item.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("uniform_items").insert({
          name: item.name, category: item.category, description: item.description || null,
          available_sizes: item.available_sizes,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["uniform-items"] });
      toast.success(editing ? "Item atualizado!" : "Item criado!");
      resetForm();
    },
    onError: (e) => toast.error("Erro: " + e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("uniform_items").update({ is_active: false }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["uniform-items"] });
      toast.success("Item desativado!");
    },
  });

  const resetForm = () => {
    setForm({ name: "", category: "Camisa", description: "", available_sizes: [] });
    setEditing(null);
    setOpen(false);
  };

  const openEdit = (item: UniformItem) => {
    setEditing(item);
    setForm({ name: item.name, category: item.category, description: item.description || "", available_sizes: item.available_sizes || [] });
    setOpen(true);
  };

  const toggleSize = (size: string) => {
    setForm(prev => ({
      ...prev,
      available_sizes: prev.available_sizes.includes(size)
        ? prev.available_sizes.filter(s => s !== size)
        : [...prev.available_sizes, size],
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Catálogo de Itens</h2>
        <Dialog open={open} onOpenChange={(v) => { if (!v) resetForm(); setOpen(v); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-12"><Plus className="h-4 w-4 mr-2" />Novo Item</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editing ? "Editar Item" : "Novo Item de Fardamento"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Nome *</Label>
                <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Ex: Camisa Polo" className="h-12" />
              </div>
              <div>
                <Label>Categoria *</Label>
                <Select value={form.category} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
                  <SelectTrigger className="h-12"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Descrição</Label>
                <Input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Cor, material..." className="h-12" />
              </div>
              <div>
                <Label>Tamanhos Disponíveis</Label>
                <div className="flex flex-wrap gap-1 mt-1">
                  {SIZES.map(s => (
                    <Badge key={s} variant={form.available_sizes.includes(s) ? "default" : "outline"}
                      className="cursor-pointer" onClick={() => toggleSize(s)}>{s}</Badge>
                  ))}
                </div>
              </div>
              <Button className="w-full h-12" disabled={!form.name || saveMutation.isPending}
                onClick={() => saveMutation.mutate({ ...form, id: editing?.id })}>
                {saveMutation.isPending ? "Salvando..." : editing ? "Atualizar" : "Criar Item"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Carregando...</p>
      ) : items.filter(i => i.is_active).length === 0 ? (
        <Card><CardContent className="py-8 text-center text-muted-foreground">Nenhum item cadastrado. Clique em "Novo Item" para começar.</CardContent></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.filter(i => i.is_active).map(item => (
            <Card key={item.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Shirt className="h-5 w-5 text-primary" />
                    <CardTitle className="text-base">{item.name}</CardTitle>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(item)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteMutation.mutate(item.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <Badge variant="secondary">{item.category}</Badge>
                {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}
                {item.available_sizes?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {item.available_sizes.map(s => <Badge key={s} variant="outline" className="text-xs">{s}</Badge>)}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
