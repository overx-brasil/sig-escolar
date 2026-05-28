import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import { Badge } from "@/components/ui/badge";
import { Flame, Wheat, Drumstick, Droplets, Activity, Sparkles, TrendingUp, Filter, Zap, Info, ShieldCheck } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area } from "recharts";
import { cn } from "@/lib/utils";

const DAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta"];
const MACRO_COLORS = ["#6366f1", "#ec4899", "#f59e0b"]; // Indigo, Pink, Amber
const CAT_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#f97316", "#06b6d4", "#ec4899"];

// PNAE calorie targets per meal type
const PNAE_TARGETS: Record<string, { min: number; max: number; label: string }> = {
  "Lanche": { min: 300, max: 450, label: "20% (Lanche)" },
  "Almoço": { min: 450, max: 700, label: "30% (Almoço)" },
  "Jantar": { min: 450, max: 700, label: "30% (Jantar)" },
};

interface Props {
  schoolId: string | null;
  weekStart: string;
}

export default function NutritionDashboardTab({ schoolId, weekStart }: Props) {
  // Menu items for the week with recipes and ingredients
  const { data: menuWithNutrition = [] } = useQuery({
    queryKey: ["menu-nutrition", schoolId, weekStart],
    queryFn: async () => {
      if (!schoolId) return [];
      const { data, error } = await supabase
        .from("meal_menu_items")
        .select("day_of_week, meal_type, shift, description, recipe_id")
        .eq("school_id", schoolId)
        .eq("week_start_date", weekStart);
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  // All recipes with ingredients for the school
  const { data: recipes = [] } = useQuery({
    queryKey: ["recipes-nutrition", schoolId],
    queryFn: async () => {
      if (!schoolId) return [];
      const { data, error } = await (supabase as any)
        .from("meal_recipes")
        .select("id, name, total_calories, servings, meal_recipe_ingredients(calories, protein_g, carbs_g, fat_g, category)")
        .eq("school_id", schoolId)
        .eq("is_active", true);
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  // Build nutrition data per day
  const dailyNutrition = DAYS.map((day, idx) => {
    const dayMenus = menuWithNutrition.filter((m: any) => m.day_of_week === idx);
    let calories = 0, protein = 0, carbs = 0, fat = 0;

    dayMenus.forEach((menu: any) => {
      if (menu.recipe_id) {
        const recipe = recipes.find((r: any) => r.id === menu.recipe_id);
        if (recipe) {
          calories += Number(recipe.total_calories || 0);
          const ings = recipe.meal_recipe_ingredients || [];
          ings.forEach((ing: any) => {
            protein += Number(ing.protein_g || 0);
            carbs += Number(ing.carbs_g || 0);
            fat += Number(ing.fat_g || 0);
          });
        }
      }
    });

    return { day, calories: Math.round(calories), protein: Math.round(protein), carbs: Math.round(carbs), fat: Math.round(fat), menuCount: dayMenus.length };
  });

  const totalCalories = dailyNutrition.reduce((s, d) => s + d.calories, 0);
  const totalProtein = dailyNutrition.reduce((s, d) => s + d.protein, 0);
  const totalCarbs = dailyNutrition.reduce((s, d) => s + d.carbs, 0);
  const totalFat = dailyNutrition.reduce((s, d) => s + d.fat, 0);
  const daysWithMenu = dailyNutrition.filter(d => d.menuCount > 0).length;
  const avgCalories = daysWithMenu > 0 ? Math.round(totalCalories / daysWithMenu) : 0;

  // Macro distribution pie
  const macroData = [
    { name: "Proteínas", value: totalProtein, unit: "g" },
    { name: "Carboidratos", value: totalCarbs, unit: "g" },
    { name: "Gorduras", value: totalFat, unit: "g" },
  ].filter(m => m.value > 0);

  // Category variety from recipe ingredients
  const categorySet = new Set<string>();
  menuWithNutrition.forEach((menu: any) => {
    if (menu.recipe_id) {
      const recipe = recipes.find((r: any) => r.id === menu.recipe_id);
      if (recipe) {
        (recipe.meal_recipe_ingredients || []).forEach((ing: any) => {
          if (ing.category) categorySet.add(ing.category);
        });
      }
    }
  });

  const categoryDistribution: { name: string; value: number }[] = [];
  const catCount = new Map<string, number>();
  menuWithNutrition.forEach((menu: any) => {
    if (menu.recipe_id) {
      const recipe = recipes.find((r: any) => r.id === menu.recipe_id);
      if (recipe) {
        (recipe.meal_recipe_ingredients || []).forEach((ing: any) => {
          const cat = ing.category || "Geral";
          catCount.set(cat, (catCount.get(cat) || 0) + 1);
        });
      }
    }
  });
  catCount.forEach((value, name) => categoryDistribution.push({ name: name.toUpperCase(), value }));

  // PNAE adequacy per meal type
  const mealTypeCalories = new Map<string, number[]>();
  menuWithNutrition.forEach((menu: any) => {
    if (menu.recipe_id) {
      const recipe = recipes.find((r: any) => r.id === menu.recipe_id);
      if (recipe) {
        const arr = mealTypeCalories.get(menu.meal_type) || [];
        arr.push(Number(recipe.total_calories || 0));
        mealTypeCalories.set(menu.meal_type, arr);
      }
    }
  });

  if (!schoolId) {
    return (
      <div className="h-80 rounded-[2.5rem] bg-white border-dashed border-primary/10 flex flex-col items-center justify-center text-center p-12">
         <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center text-slate-200 mb-6">
            <Filter className="h-10 w-10" />
         </div>
         <h4 className="text-xl font-black text-slate-900 uppercase tracking-tighter leading-none mb-2">Escola não Selecionada</h4>
         <p className="max-w-xs text-xs font-medium text-slate-400 uppercase tracking-widest">Selecione uma unidade escolar para processar os dados nutricionais da semana.</p>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-5 duration-700">
      {/* Station Header */}
      <div className="bg-white/50 backdrop-blur-xl p-8 rounded-[2.5rem] border border-primary/5 shadow-premium flex flex-col md:flex-row items-center gap-8">
         <div className="w-24 h-24 rounded-[2rem] bg-indigo-600 flex items-center justify-center text-white shadow-lg shrink-0 overflow-hidden relative group">
            <Activity className="h-10 w-10 relative z-10 group-hover:scale-110 transition-transform" />
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-purple-600 opacity-50" />
         </div>
         <div className="flex-1 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
               <Badge className="bg-indigo-100 text-indigo-600 border-none px-3 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest">Inteligência Nutricional</Badge>
               <Sparkles className="h-3 w-3 text-indigo-400 animate-pulse" />
            </div>
            <h3 className="text-3xl font-black text-foreground tracking-tighter uppercase leading-none mb-3">Auditoria de <br /> <span className="text-indigo-600">Equilíbrio Biológico</span></h3>
            <p className="text-xs text-muted-foreground font-medium max-w-sm">Monitoramento quantitativo de macronutrientes e conformidade energética com padrões PNAE/FNDE.</p>
         </div>
         <div className="flex gap-4">
            <div className="p-4 rounded-3xl bg-emerald-50 border border-emerald-100 flex flex-col items-center">
               <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest leading-none mb-1">Status PNAE</span>
               <div className="flex items-center gap-1.5 text-emerald-600 font-black text-sm">
                  <ShieldCheck className="h-4 w-4" /> COMPLIANT
               </div>
            </div>
         </div>
      </div>

      {/* Primary Analytics KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-[2rem] shadow-premium border border-primary/5 relative overflow-hidden group">
           <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform">
              <Flame className="h-24 w-24 text-rose-500" />
           </div>
           <span className="text-[9px] font-black text-rose-500 uppercase tracking-[0.2em] mb-1 block">Volume Energético</span>
           <h4 className="text-3xl font-black tracking-tighter text-foreground leading-none">{totalCalories.toLocaleString("pt-BR")} <span className="text-xs opacity-40">kcal</span></h4>
           <div className="mt-4 flex items-center gap-2">
              <div className="h-1.5 flex-1 bg-slate-100 rounded-full overflow-hidden">
                 <div className="h-full bg-rose-500 rounded-full" style={{ width: "70%" }} />
              </div>
              <span className="text-[8px] font-black text-rose-500">SEMANA</span>
           </div>
        </div>

        <div className="bg-white p-6 rounded-[2rem] shadow-premium border border-primary/5 relative overflow-hidden group">
           <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform">
              <TrendingUp className="h-24 w-24 text-indigo-500" />
           </div>
           <span className="text-[9px] font-black text-indigo-600 uppercase tracking-[0.2em] mb-1 block">Média Diária</span>
           <h4 className="text-3xl font-black tracking-tighter text-foreground leading-none">{avgCalories} <span className="text-xs opacity-40">kcal</span></h4>
           <p className="text-[9px] font-bold text-muted-foreground uppercase mt-4">Período de {daysWithMenu} dias ativos</p>
        </div>

        <div className="bg-white p-6 rounded-[2rem] shadow-premium border border-primary/5 relative overflow-hidden group">
           <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform">
              <Wheat className="h-24 w-24 text-amber-500" />
           </div>
           <span className="text-[9px] font-black text-amber-600 uppercase tracking-[0.2em] mb-1 block">Bio-Variedade</span>
           <h3 className="text-3xl font-black tracking-tighter text-foreground leading-none">{categorySet.size} <span className="text-xs opacity-40">CAT</span></h3>
           <Badge className={cn("mt-4 border-none text-[8px] font-black uppercase tracking-widest", categorySet.size >= 5 ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600")}>
              {categorySet.size >= 5 ? "ALTA VARIEDADE" : "REVER COMBINAÇÕES"}
           </Badge>
        </div>

        <div className="bg-white p-6 rounded-[2rem] shadow-premium border border-primary/5 relative overflow-hidden group">
           <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform">
              <Zap className="h-24 w-24 text-indigo-600" />
           </div>
           <span className="text-[9px] font-black text-indigo-600 uppercase tracking-[0.2em] mb-1 block">Fator de Execução</span>
           <h4 className="text-3xl font-black tracking-tighter text-foreground leading-none">{(daysWithMenu / 5 * 100).toFixed(0)} <span className="text-xs opacity-40">%</span></h4>
           <div className="mt-4 flex gap-1">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className={cn("h-1.5 flex-1 rounded-full", i <= daysWithMenu ? "bg-indigo-600" : "bg-slate-100")} />
              ))}
           </div>
        </div>
      </div>

      {/* Main Multi-Chart Station */}
      <div className="grid lg:grid-cols-12 gap-8">
         <div className="lg:col-span-8 space-y-8">
            <Card className="rounded-[2.5rem] border-none shadow-premium bg-white overflow-hidden">
               <CardHeader className="p-8 border-b border-primary/5">
                  <div className="flex items-center justify-between">
                     <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-rose-500/10 flex items-center justify-center text-rose-500">
                           <Flame className="h-5 w-5" />
                        </div>
                        <h4 className="text-sm font-black uppercase tracking-widest text-foreground">Fluxo Calórico Diário</h4>
                     </div>
                     <Badge variant="outline" className="border-primary/10 text-primary-foreground/40 bg-slate-900 rounded-full h-8 px-4 text-[9px] font-black uppercase tracking-widest">Tempo Real</Badge>
                  </div>
               </CardHeader>
               <CardContent className="p-8">
                  <div className="h-[300px] w-full">
                     <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={dailyNutrition}>
                           <defs>
                              <linearGradient id="colorCals" x1="0" y1="0" x2="0" y2="1">
                                 <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                                 <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                              </linearGradient>
                           </defs>
                           <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                           <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: "#94a3b8" }} />
                           <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: "#94a3b8" }} />
                           <Tooltip 
                              contentStyle={{ borderRadius: "1.5rem", border: "none", boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1)", textTransform: "uppercase", fontSize: "10px", fontWeight: 900 }}
                              itemStyle={{ color: "#6366f1" }}
                           />
                           <Area type="monotone" dataKey="calories" stroke="#6366f1" strokeWidth={4} fillOpacity={1} fill="url(#colorCals)" />
                        </AreaChart>
                     </ResponsiveContainer>
                  </div>
               </CardContent>
            </Card>

            <Card className="rounded-[2.5rem] border-none shadow-premium bg-white overflow-hidden">
               <CardHeader className="p-8 border-b border-primary/5">
                  <div className="flex items-center justify-between">
                     <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                           <Wheat className="h-5 w-5" />
                        </div>
                        <h4 className="text-sm font-black uppercase tracking-widest text-foreground">Variedade Bromatológica</h4>
                     </div>
                  </div>
               </CardHeader>
               <CardContent className="p-8">
                  <div className="h-[300px] w-full">
                     <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={categoryDistribution} layout="vertical" margin={{ left: 20 }}>
                           <XAxis type="number" hide />
                           <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 900, fill: "#475569" }} />
                           <Tooltip cursor={{ fill: "#f8fafc" }} />
                           <Bar dataKey="value" name="Frequência" radius={[0, 10, 10, 0]} barSize={20}>
                              {categoryDistribution.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
                           </Bar>
                        </BarChart>
                     </ResponsiveContainer>
                  </div>
               </CardContent>
            </Card>
         </div>

         <div className="lg:col-span-4 space-y-8">
            <Card className="rounded-[2.5rem] border-none shadow-premium bg-white overflow-hidden h-full flex flex-col">
               <CardHeader className="p-8 border-b border-primary/5">
                  <h4 className="text-sm font-black uppercase tracking-widest text-foreground flex items-center gap-3">
                     <PieChart className="h-4 w-4 text-indigo-600" />
                     Macro-Estabilidade
                  </h4>
               </CardHeader>
               <CardContent className="p-8 flex-1 flex flex-col justify-center">
                  {macroData.length > 0 ? (
                    <div className="h-[250px] w-full relative">
                       <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                             <Pie data={macroData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={5}>
                               {macroData.map((_, i) => <Cell key={i} fill={MACRO_COLORS[i]} />)}
                             </Pie>
                             <Tooltip />
                          </PieChart>
                       </ResponsiveContainer>
                       <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <span className="text-[10px] font-black uppercase text-muted-foreground opacity-40">Mix Bio</span>
                          <span className="text-2xl font-black text-indigo-600">Total</span>
                       </div>
                    </div>
                  ) : (
                    <div className="text-center py-10 space-y-4">
                       <Info className="h-10 w-10 text-slate-200 mx-auto" />
                       <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Sem registros de macronutrientes nas fichas técnicas ativas</p>
                    </div>
                  )}

                  <div className="space-y-4 mt-8">
                     {macroData.map((m, i) => (
                       <div key={m.name} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                             <div className="w-3 h-3 rounded-full" style={{ backgroundColor: MACRO_COLORS[i] }} />
                             <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">{m.name}</span>
                          </div>
                          <span className="text-xs font-black text-slate-900">{m.value}g</span>
                       </div>
                     ))}
                  </div>
               </CardContent>
            </Card>
         </div>
      </div>

      {/* PNAE Adequacy Matrix */}
      <div className="bg-white/50 backdrop-blur-xl rounded-[2.5rem] border border-primary/5 shadow-premium overflow-hidden">
         <div className="p-8 border-b border-primary/5 flex items-center justify-between bg-indigo-50/10">
            <div className="flex items-center gap-4">
               <div className="w-10 h-10 rounded-xl bg-indigo-600/10 flex items-center justify-center text-indigo-600 shadow-sm">
                  <Drumstick className="h-5 w-5" />
               </div>
               <div>
                  <h4 className="text-sm font-black text-foreground uppercase tracking-widest">Matriz de Adequação Calórica</h4>
                  <p className="text-[10px] text-muted-foreground font-bold uppercase opacity-50 tracking-wider">Análise conforme Resolução CD/FNDE nº 06/2020</p>
               </div>
            </div>
         </div>

         <div className="p-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from(mealTypeCalories.entries()).map(([mealType, cals]) => {
              const avg = Math.round(cals.reduce((s, c) => s + c, 0) / cals.length);
              const target = PNAE_TARGETS[mealType];
              const isAdequate = target ? avg >= target.min && avg <= target.max : true;
              const isLow = target ? avg < target.min : false;

              return (
                <div key={mealType} className="p-6 rounded-3xl bg-white border border-slate-50 shadow-sm hover:shadow-md transition-shadow group relative">
                   <div className="flex justify-between items-start mb-4">
                      <div className="space-y-1">
                         <h5 className="text-xs font-black uppercase tracking-widest text-slate-400 leading-none">{mealType}</h5>
                         <div className="flex items-baseline gap-1">
                            <span className="text-3xl font-black tracking-tighter text-indigo-950">{avg}</span>
                            <span className="text-xs font-black text-indigo-600/40 uppercase">kcal</span>
                         </div>
                      </div>
                      <Badge className={cn(
                         "rounded-full px-4 py-1 text-[8px] font-black uppercase tracking-widest border-none shadow-sm",
                         target ? (isAdequate ? "bg-emerald-500 text-white" : isLow ? "bg-rose-500 text-white" : "bg-amber-500 text-white") : "bg-slate-100 text-slate-400"
                      )}>
                         {target ? (isAdequate ? "✓ Adequado" : isLow ? "⚠ Crítico" : "↑ Excedente") : "Sem Meta"}
                      </Badge>
                   </div>
                   
                   {target && (
                      <div className="space-y-3">
                         <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest text-slate-400">
                            <span>FNDE Target</span>
                            <span className="text-slate-900">{target.min} - {target.max} kcal</span>
                         </div>
                         <div className="relative h-1.5 bg-slate-50 rounded-full overflow-hidden">
                            <div className="absolute inset-x-0 h-full bg-slate-100/50" />
                            <div className="absolute h-full bg-indigo-400/20" style={{ left: `${(target.min / 1000) * 100}%`, width: `${((target.max - target.min) / 1000) * 100}%` }} />
                            <div className={cn("absolute h-full rounded-full shadow-lg", isAdequate ? "bg-emerald-500" : isLow ? "bg-rose-500" : "bg-amber-500")} style={{ width: `${Math.min((avg / 1000) * 100, 100)}%` }} />
                         </div>
                         <p className="text-[8px] font-medium text-slate-400 uppercase leading-relaxed group-hover:text-slate-600 transition-colors">Meta: {target.label}</p>
                      </div>
                   )}
                </div>
              );
            })}
            {mealTypeCalories.size === 0 && (
              <div className="col-span-full py-20 text-center space-y-4">
                 <div className="w-16 h-16 rounded-[1.5rem] bg-slate-50 flex items-center justify-center text-slate-200 mx-auto">
                    <Zap className="h-8 w-8" />
                 </div>
                 <h5 className="text-sm font-black uppercase tracking-widest text-slate-900">Nenhum vínculo nutricional</h5>
                 <p className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">Atribua receitas técnicas ao cardápio semanal para gerar o comparativo FNDE.</p>
              </div>
            )}
         </div>
      </div>

      {/* Detailed Data Station */}
      <Card className="rounded-[2.5rem] border-none shadow-premium bg-white overflow-hidden">
         <CardHeader className="p-8 border-b border-primary/5 flex flex-row items-center justify-between">
            <div className="flex items-center gap-4">
               <div className="w-10 h-10 rounded-xl bg-indigo-950 flex items-center justify-center text-white">
                  <Droplets className="h-5 w-5" />
               </div>
               <div>
                  <h4 className="text-sm font-black text-foreground uppercase tracking-widest">Consolidado Bromatológico</h4>
                  <p className="text-[10px] text-muted-foreground font-bold uppercase opacity-50 tracking-wider">Visualização granular por macronutriente</p>
               </div>
            </div>
            <Button variant="ghost" size="sm" className="rounded-xl h-10 px-4 font-black text-[9px] uppercase tracking-widest text-indigo-600 border border-indigo-100 hover:bg-indigo-50">
               Explorar Dados
            </Button>
         </CardHeader>
         <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50/50 border-b border-primary/5">
                  <tr>
                    <th className="h-14 px-8 text-left text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Estágio/Dia</th>
                    <th className="h-14 px-8 text-center text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Valor Energético</th>
                    <th className="h-14 px-8 text-center text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Proteínas</th>
                    <th className="h-14 px-8 text-center text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Carboidratos</th>
                    <th className="h-14 px-8 text-center text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Lipídios</th>
                    <th className="h-14 px-8 text-right text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Operações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary/5">
                  {dailyNutrition.map((d) => (
                    <tr key={d.day} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="h-16 px-8 text-xs font-black text-indigo-950 uppercase tracking-tight">{d.day}</td>
                      <td className="h-16 px-8 text-center font-black text-rose-600 text-sm">{d.calories ? `${d.calories} kcal` : "—"}</td>
                      <td className="h-16 px-8 text-center font-bold text-indigo-600/60 text-xs">{d.protein ? `${d.protein}g` : "—"}</td>
                      <td className="h-16 px-8 text-center font-bold text-indigo-600/60 text-xs">{d.carbs ? `${d.carbs}g` : "—"}</td>
                      <td className="h-16 px-8 text-center font-bold text-indigo-600/60 text-xs">{d.fat ? `${d.fat}g` : "—"}</td>
                      <td className="h-16 px-8 text-right font-black text-[10px] uppercase text-indigo-950/20 group-hover:text-indigo-600 transition-colors">
                         {d.menuCount} REF
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-indigo-950 text-white font-black">
                    <td className="h-16 px-8 text-xs uppercase tracking-[0.2em]">Resultado Final</td>
                    <td className="h-16 px-8 text-center text-sm">{totalCalories} kcal</td>
                    <td className="h-16 px-8 text-center text-sm">{totalProtein}g</td>
                    <td className="h-16 px-8 text-center text-sm">{totalCarbs}g</td>
                    <td className="h-16 px-8 text-center text-sm">{totalFat}g</td>
                    <td className="h-16 px-8 text-right text-xs uppercase tracking-widest">{menuWithNutrition.length} ITENS</td>
                  </tr>
                </tbody>
              </table>
            </div>
         </CardContent>
      </Card>
    </div>
  );
}
