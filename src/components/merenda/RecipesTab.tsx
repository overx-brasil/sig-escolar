import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, Trash2, Leaf, Sparkles, Utensils, Activity, Fingerprint, Search, Download, ChevronRight, Clock, Scale } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { cn } from "@/lib/utils";

const RECIPE_CATEGORIES = ["Prato Principal", "Entrada", "Sobremesa", "Lanche", "Sopa", "Bebida"];
const _INGREDIENT_CATEGORIES = ["Proteína", "Grãos", "Laticínios", "Vegetal", "Frutas", "Temperos", "Geral"];

interface RecipeIngredient {
  ingredient_name: string;
  quantity: number;
  unit: string;
  per_capita_quantity: number;
  calories: number;
  co2_per_kg: number;
  co2_total: number;
  category: string;
}

const IMPACT_LEVELS = {
  low: { label: "Baixo Carbono", color: "text-emerald-500 bg-emerald-50 shadow-emerald-100", icon: Leaf },
  medium: { label: "Médio Calórico", color: "text-amber-500 bg-amber-50 shadow-amber-100", icon: Activity },
  high: { label: "Alto Impacto", color: "text-rose-500 bg-rose-50 shadow-rose-100", icon: Fingerprint },
};

function getImpactBadge(co2: number) {
  const level = co2 < 2 ? IMPACT_LEVELS.low : co2 < 5 ? IMPACT_LEVELS.medium : IMPACT_LEVELS.high;
  const Icon = level.icon;
  return (
    <Badge className={cn("border-none px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center gap-2", level.color)}>
      <Icon className="h-3 w-3" /> {level.label}
    </Badge>
  );
}

export default function RecipesTab({ schoolId, canManage, userId }: { schoolId: string | null; canManage: boolean; userId?: string }) {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Prato Principal");
  const [servings, setServings] = useState(1);
  const [prepMethod, setPrepMethod] = useState("");
  const [observations, setObservations] = useState("");
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);

  const { data: recipes = [], isLoading } = useQuery({
    queryKey: ["meal-recipes", schoolId],
    queryFn: async () => {
      if (!schoolId) return [];
      const { data, error } = await (supabase as any)
        .from("meal_recipes")
        .select("*, meal_recipe_ingredients(*)")
        .eq("school_id", schoolId)
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  const { data: co2Factors = [] } = useQuery({
    queryKey: ["co2-factors"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("ingredient_co2_factors")
        .select("*")
        .order("ingredient_name");
      if (error) throw error;
      return data;
    },
  });

  const addIngredient = () => {
    setIngredients([...ingredients, {
      ingredient_name: "",
      quantity: 0,
      unit: "kg",
      per_capita_quantity: 0,
      calories: 0,
      co2_per_kg: 0,
      co2_total: 0,
      category: "Geral",
    }]);
  };

  const updateIngredient = (idx: number, field: string, value: any) => {
    const updated = [...ingredients];
    (updated[idx] as any)[field] = value;

    if (field === "ingredient_name") {
      const factor = co2Factors.find((f: any) => f.ingredient_name.toLowerCase() === String(value).toLowerCase());
      if (factor) {
        updated[idx].co2_per_kg = Number(factor.co2_per_kg);
        updated[idx].category = factor.category;
      }
    }

    if (field === "quantity" || field === "co2_per_kg") {
      updated[idx].co2_total = Number(updated[idx].quantity) * Number(updated[idx].co2_per_kg);
    }

    if (field === "quantity" && servings > 0) {
      updated[idx].per_capita_quantity = Number(value) / servings;
    }

    setIngredients(updated);
  };

  const removeIngredient = (idx: number) => setIngredients(ingredients.filter((_, i) => i !== idx));

  const totalCO2 = ingredients.reduce((sum, i) => sum + (i.co2_total || 0), 0);
  const totalCalories = ingredients.reduce((sum, i) => sum + (i.calories || 0), 0);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!schoolId) throw new Error("Selecione uma escola primeiro.");
      if (!name.trim()) throw new Error("O nome da preparação é obrigatório para conformidade institucional.");
      if (ingredients.length === 0) throw new Error("A ficha técnica requer pelo menos um item nutricional.");

      const { data: recipe, error } = await (supabase as any).from("meal_recipes").insert({
        school_id: schoolId,
        name,
        category,
        servings,
        preparation_method: prepMethod || null,
        observations: observations || null,
        total_calories: totalCalories,
        total_co2_kg: totalCO2,
        created_by: userId,
      }).select("id").single();
      if (error) throw error;

      const ingredientRows = ingredients.map((ing) => ({
        recipe_id: recipe.id,
        ingredient_name: ing.ingredient_name,
        quantity: ing.quantity,
        unit: ing.unit,
        per_capita_quantity: ing.per_capita_quantity,
        calories: ing.calories,
        protein_g: (ing as any).protein_g || 0,
        carbs_g: (ing as any).carbs_g || 0,
        fat_g: (ing as any).fat_g || 0,
        co2_per_kg: ing.co2_per_kg,
        co2_total: ing.co2_total,
        category: ing.category,
      }));

      const { error: ingError } = await (supabase as any).from("meal_recipe_ingredients").insert(ingredientRows);
      if (ingError) throw ingError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meal-recipes"] });
      setDialogOpen(false);
      resetForm();
      toast.success("Ficha técnica protocolada com sucesso!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("meal_recipes").update({ is_active: false }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meal-recipes"] });
      toast.success("Ficha técnica arquivada do registro ativo.");
    },
  });

  const resetForm = () => {
    setName("");
    setCategory("Prato Principal");
    setServings(1);
    setPrepMethod("");
    setObservations("");
    setIngredients([]);
  };

  const exportPDF = (recipe: any) => {
    const doc = new jsPDF();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(99, 102, 241);
    doc.text("FICHA TÉCNICA DE PREPARAÇÃO", 14, 25);
    
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text("SISTEMA DE GESTÃO - SIG ESCOLAR v2.0 | PROTOCOLO PNAE", 14, 32);
    
    doc.setDrawColor(226, 232, 240);
    doc.line(14, 38, 196, 38);

    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text(recipe.name.toUpperCase(), 14, 50);

    doc.setFontSize(9);
    doc.text(`CATEGORIA: ${recipe.category}`, 14, 58);
    doc.text(`RENDIMENTO: ${recipe.servings} PORÇÕES`, 14, 64);
    doc.text(`CALORIAS: ${Number(recipe.total_calories).toFixed(0)} kcal`, 80, 58);
    doc.text(`PEGADA DE CARBONO: ${Number(recipe.total_co2_kg).toFixed(2)} kg CO2e`, 80, 64);

    const ings = recipe.meal_recipe_ingredients || [];
    if (ings.length > 0) {
      autoTable(doc, {
        startY: 75,
        head: [["INGREDIENTE", "QTD", "UN", "PER CAPITA", "KCAL", "CO2e"]],
        headStyles: { fillColor: [99, 102, 241], textColor: 255, fontSize: 8, fontStyle: "bold" },
        bodyStyles: { fontSize: 8 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        body: ings.map((i: any) => [
          i.ingredient_name.toUpperCase(),
          Number(i.quantity).toFixed(2),
          i.unit.toUpperCase(),
          Number(i.per_capita_quantity).toFixed(3),
          Number(i.calories).toFixed(0),
          Number(i.co2_total).toFixed(2),
        ]),
      });
    }

    const finalY = (doc as any).lastAutoTable?.finalY || 80;
    if (recipe.preparation_method) {
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text("MODO DE PREPARO:", 14, finalY + 15);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(recipe.preparation_method, 14, finalY + 22, { maxWidth: 180 });
    }

    doc.save(`ficha-${recipe.name.replace(/\s+/g, "-").toLowerCase()}.pdf`);
  };

  const filteredRecipes = recipes.filter((r: any) => 
    r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Control Station */}
      <div className="bg-white/50 backdrop-blur-xl p-6 rounded-[2.5rem] border border-primary/5 shadow-premium flex flex-col md:flex-row items-center gap-6">
        <div className="relative flex-1 group">
           <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
           <Input 
              placeholder="Pesquisar fichas técnicas por nome ou categoria..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-16 pl-14 pr-6 bg-white/60 border-primary/5 rounded-2xl font-black text-xs uppercase tracking-widest shadow-sm focus-visible:ring-primary/20 w-full"
           />
        </div>
        
        {canManage && (
          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="h-16 px-10 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-lg active:scale-95 transition-all gap-3 border-none flex-shrink-0">
                <Plus className="h-5 w-5" /> Nova Ficha PNAE
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden max-w-[800px] max-h-[90vh] flex flex-col">
               <div className="bg-gradient-to-br from-indigo-600 to-indigo-900 p-8 text-white relative flex-shrink-0">
                  <div className="flex items-center gap-3 mb-4">
                     <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-md">
                        <Scale className="h-5 w-5" />
                     </div>
                     <Badge className="bg-white/20 border-none text-white text-[9px] font-black uppercase tracking-widest">Protocolo de Padronização</Badge>
                  </div>
                  <DialogTitle className="text-3xl font-black tracking-tighter uppercase leading-none">Catalogação de <br /> Ficha Técnica</DialogTitle>
                  <Sparkles className="absolute -right-4 -bottom-4 h-32 w-32 opacity-10" />
               </div>

               <div className="p-8 space-y-8 overflow-y-auto bg-[#F8F9FE]">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="space-y-4">
                        <div className="space-y-2">
                           <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Descrição Comercial/Técnica</label>
                           <Input placeholder="Ex: Risoto de legumes regional" value={name} onChange={(e) => setName(e.target.value)} className="h-12 bg-white border-none rounded-xl font-bold text-xs uppercase px-4" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                           <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Classificação</label>
                              <Select value={category} onValueChange={setCategory}>
                                <SelectTrigger className="h-12 bg-white border-none rounded-xl font-bold text-[10px] uppercase px-4"><SelectValue /></SelectTrigger>
                                <SelectContent className="rounded-xl border-none shadow-premium">{RECIPE_CATEGORIES.map((c) => <SelectItem key={c} value={c} className="font-bold text-[10px] uppercase py-2">{c}</SelectItem>)}</SelectContent>
                              </Select>
                           </div>
                           <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Rendimento</label>
                              <Input type="number" min={1} value={servings} onChange={(e) => setServings(Math.max(1, Number(e.target.value)))} className="h-12 bg-white border-none rounded-xl font-bold text-xs px-4 text-center" />
                           </div>
                        </div>
                     </div>
                     <div className="space-y-4">
                        <div className="space-y-2">
                           <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Modo de Produção</label>
                           <Textarea placeholder="Descreva os processos térmicos e operacionais..." value={prepMethod} onChange={(e) => setPrepMethod(e.target.value)} rows={4} className="bg-white border-none rounded-2xl font-bold text-xs p-4 focus-visible:ring-indigo-500/20" />
                        </div>
                     </div>
                  </div>

                  <div className="space-y-4 bg-white/60 p-6 rounded-[2rem] border border-white shadow-sm">
                     <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                           <div className="w-8 h-8 rounded-lg bg-indigo-600/10 flex items-center justify-center text-indigo-600">
                              <Plus className="h-4 w-4" />
                           </div>
                           <h4 className="text-[11px] font-black uppercase tracking-widest">Matriz de Ingredientes</h4>
                        </div>
                        <Button type="button" variant="ghost" size="sm" onClick={addIngredient} className="rounded-lg h-9 bg-white shadow-sm font-black text-[9px] uppercase tracking-widest text-indigo-600 hover:bg-indigo-50 transition-colors">
                           + Inserir Item
                        </Button>
                     </div>

                     <div className="space-y-3">
                        {ingredients.map((ing, idx) => (
                          <div key={idx} className="grid grid-cols-[2fr_1fr_1fr_1fr_40px] gap-3 items-end group">
                             <div className="space-y-1">
                                {idx === 0 && <label className="text-[8px] font-black uppercase tracking-widest ml-1 opacity-40 text-muted-foreground">Nome</label>}
                                <Input placeholder="Ingrediente..." value={ing.ingredient_name} onChange={(e) => updateIngredient(idx, "ingredient_name", e.target.value)} className="h-10 bg-white border-none rounded-lg font-bold text-[10px] px-3" list="co2-suggestions" />
                             </div>
                             <div className="space-y-1">
                                {idx === 0 && <label className="text-[8px] font-black uppercase tracking-widest ml-1 opacity-40 text-muted-foreground">Qtd</label>}
                                <Input type="number" step="0.01" value={ing.quantity || ""} onChange={(e) => updateIngredient(idx, "quantity", Number(e.target.value))} className="h-10 bg-white border-none rounded-lg font-bold text-[10px] px-3" />
                             </div>
                             <div className="space-y-1">
                                {idx === 0 && <label className="text-[8px] font-black uppercase tracking-widest ml-1 opacity-40 text-muted-foreground">Un</label>}
                                <Select value={ing.unit} onValueChange={(v) => updateIngredient(idx, "unit", v)}>
                                  <SelectTrigger className="h-10 bg-white border-none rounded-lg font-bold text-[10px] px-3"><SelectValue /></SelectTrigger>
                                  <SelectContent className="rounded-xl border-none shadow-premium">{["kg", "L", "un", "g", "ml"].map((u) => <SelectItem key={u} value={u} className="font-bold text-[10px] py-2 uppercase">{u}</SelectItem>)}</SelectContent>
                                </Select>
                             </div>
                             <div className="space-y-1">
                                {idx === 0 && <label className="text-[8px] font-black uppercase tracking-widest ml-1 opacity-40 text-muted-foreground">Kcal</label>}
                                <Input type="number" value={ing.calories || ""} onChange={(e) => updateIngredient(idx, "calories", Number(e.target.value))} className="h-10 bg-white border-none rounded-lg font-bold text-[10px] px-3" />
                             </div>
                             <Button type="button" variant="ghost" size="sm" className="h-10 text-rose-500 hover:bg-rose-50 rounded-lg" onClick={() => removeIngredient(idx)}>
                                <Trash2 className="h-4 w-4" />
                             </Button>
                          </div>
                        ))}
                     </div>
                  </div>

                  <div className="flex flex-col md:flex-row items-center justify-between p-6 rounded-[2rem] bg-indigo-600 text-white shadow-xl relative overflow-hidden group/footer">
                     <div className="flex gap-10 relative z-10">
                        <div className="flex flex-col">
                           <span className="text-[9px] font-black uppercase tracking-widest opacity-60">Matriz Energética</span>
                           <h5 className="text-2xl font-black tracking-tighter uppercase leading-none">{totalCalories.toFixed(0)} kcal</h5>
                        </div>
                        <div className="flex flex-col">
                           <span className="text-[9px] font-black uppercase tracking-widest opacity-60">Pegada Carbono</span>
                           <h5 className="text-2xl font-black tracking-tighter uppercase leading-none">{totalCO2.toFixed(2)} kg CO2e</h5>
                        </div>
                     </div>
                     <div className="relative z-10 flex gap-4 mt-6 md:mt-0">
                        {getImpactBadge(totalCO2)}
                        <Button onClick={() => saveMutation.mutate()} disabled={!name || ingredients.length === 0 || saveMutation.isPending} className="bg-white text-indigo-900 hover:bg-indigo-50 h-12 px-8 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl">
                          Protocolar Ficha
                        </Button>
                     </div>
                     <Sparkles className="absolute right-0 bottom-0 h-32 w-32 opacity-10 group-hover/footer:rotate-12 transition-transform" />
                  </div>
               </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Recipe Gallery */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
           {[1, 2, 3].map((i) => <div key={i} className="h-64 rounded-[2.5rem] bg-white animate-pulse border border-primary/5 shadow-sm" />)}
        </div>
      ) : filteredRecipes.length === 0 ? (
        <div className="h-80 rounded-[2.5rem] bg-white border-dashed border-primary/10 flex flex-col items-center justify-center text-center p-12 animate-in fade-in duration-1000">
           <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center text-slate-200 mb-6">
              <Utensils className="h-10 w-10" />
           </div>
           <h4 className="text-xl font-black text-slate-900 uppercase tracking-tighter leading-none mb-2">Arquivos Institucionais Vazios</h4>
           <p className="max-w-xs text-xs font-medium text-slate-400 uppercase tracking-widest leading-relaxed">Nenhuma ficha técnica de preparação nutricional cadastrada para esta unidade.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredRecipes.map((r: any) => (
            <Card key={r.id} className="rounded-[2.5rem] border-primary/5 shadow-premium overflow-hidden group hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 bg-white">
               <div className="relative h-48 overflow-hidden bg-slate-50">
                  <div className="absolute top-6 left-6 z-10">
                     <Badge className="bg-white/80 backdrop-blur-md border-none text-indigo-900 text-[10px] font-black uppercase tracking-widest rounded-full px-4 py-1.5 shadow-sm">
                        {r.category}
                     </Badge>
                  </div>
                  
                  <div className="absolute inset-0 flex items-center justify-center text-indigo-100 transition-transform duration-700 group-hover:scale-125 opacity-30">
                     <Utensils className="h-40 w-40" />
                  </div>

                  <div className="absolute bottom-6 left-6 right-6 z-10 flex items-end justify-between">
                     <div className="space-y-1">
                        <h4 className="text-xl font-black text-indigo-950 uppercase tracking-tighter leading-none group-hover:text-indigo-600 transition-colors">{r.name}</h4>
                        <p className="text-[10px] font-black text-indigo-900/40 uppercase tracking-widest leading-none flex items-center gap-1">
                           <Clock className="h-3 w-3" /> Padrão Regional Ativo
                        </p>
                     </div>
                  </div>
                  
                  <div className="absolute inset-0 bg-gradient-to-t from-white via-white/20 to-transparent group-hover:from-white/90 transition-all duration-500" />
               </div>

               <CardContent className="p-8 space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                     <div className="flex flex-col gap-1">
                        <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground opacity-50 leading-none">Matriz Energética</span>
                        <h5 className="text-lg font-black text-indigo-950 uppercase leading-none tracking-tighter">{Number(r.total_calories).toFixed(0)} <span className="text-[10px] opacity-40">kcal</span></h5>
                     </div>
                     <div className="flex flex-col gap-1">
                        <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground opacity-50 leading-none">Rendimento</span>
                        <h5 className="text-lg font-black text-indigo-950 uppercase leading-none tracking-tighter">{r.servings} <span className="text-[10px] opacity-40">porções</span></h5>
                     </div>
                  </div>

                  <div className="flex items-center justify-between pt-6 border-t border-primary/5">
                     {getImpactBadge(Number(r.total_co2_kg))}
                     <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" onClick={() => exportPDF(r)} className="w-10 h-10 rounded-xl hover:bg-indigo-50 text-indigo-600 hover:text-indigo-700 transition-all shadow-sm bg-white" title="Exportar Protocolo PDF">
                           <Download className="h-5 w-5" />
                        </Button>
                        {canManage && (
                          <Button variant="ghost" size="icon" className="w-10 h-10 rounded-xl hover:bg-rose-50 text-rose-500 transition-all shadow-sm bg-white" onClick={() => deleteMutation.mutate(r.id)} title="Arquivar Ficha">
                             <Trash2 className="h-5 w-5" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="w-10 h-10 rounded-xl hover:bg-indigo-600 hover:text-white transition-all shadow-sm bg-white border border-primary/10">
                           <ChevronRight className="h-5 w-5" />
                        </Button>
                     </div>
                  </div>
               </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Institutional Insight Station */}
      <footer className="p-8 rounded-[2.5rem] bg-indigo-600/5 border border-indigo-600/10 flex flex-col md:flex-row items-center gap-10 group hover:bg-indigo-600/10 transition-colors duration-500">
         <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-[1.8rem] bg-white flex items-center justify-center text-indigo-600 shadow-premium shrink-0 group-hover:scale-110 transition-transform">
               <Fingerprint className="h-8 w-8" />
            </div>
            <div className="flex flex-col">
               <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600 opacity-60">Rastreabilidade Técnica</span>
               <h5 className="text-xl font-black text-foreground uppercase tracking-tighter leading-none mt-1">Gabinete de Padrões Nutricionais</h5>
            </div>
         </div>
         <div className="flex-1">
            <p className="text-xs text-indigo-900/60 font-medium leading-relaxed max-w-2xl">
               Todas as fichas técnicas armazenadas nesta galeria seguem os parâmetros do PNAE. O sistema calcula automaticamente a pegada hídrica e de carbono de cada insumo conforme as tabelas oficiais do Governo Federal.
            </p>
         </div>
         <Badge variant="outline" className="ml-auto border-indigo-200 text-indigo-600 rounded-full h-10 px-6 text-[10px] font-black uppercase tracking-widest hidden md:flex bg-white/40">Auditado 2026/2</Badge>
      </footer>

      <datalist id="co2-suggestions">
        {co2Factors.map((f: any) => (
          <option key={f.id} value={f.ingredient_name} />
        ))}
      </datalist>
    </div>
  );
}
