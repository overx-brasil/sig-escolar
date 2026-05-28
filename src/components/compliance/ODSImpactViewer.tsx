import { Database, Globe, Heart, Sprout, BookOpen, Droplets, Zap, Building, Recycle, TreeDeciduous } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const odsIcons: Record<string, any> = {
  "ODS 2": { icon: <Heart className="h-5 w-5 text-rose-500" />, label: "Fome Zero" },
  "ODS 4": { icon: <BookOpen className="h-5 w-5 text-red-600" />, label: "Educação de Qualidade" },
  "ODS 6": { icon: <Droplets className="h-5 w-5 text-blue-500" />, label: "Água Limpa e Saneamento" },
  "ODS 7": { icon: <Zap className="h-5 w-5 text-amber-500" />, label: "Energia Limpa" },
  "ODS 9": { icon: <Building className="h-5 w-5 text-orange-600" />, label: "Indústria e Infra" },
  "ODS 11": { icon: <Building className="h-5 w-5 text-indigo-500" />, label: "Cidades Sustentáveis" },
  "ODS 12": { icon: <Recycle className="h-5 w-5 text-emerald-600" />, label: "Consumo Responsável" },
  "ODS 13": { icon: <Globe className="h-5 w-5 text-emerald-700" />, label: "Ação Contra a Mudança Global" },
  "ODS 15": { icon: <TreeDeciduous className="h-5 w-5 text-green-600" />, label: "Vida na Terra" },
};

export function ODSImpactViewer() {
  return (
    <Card className="border-none shadow-premium rounded-[2.5rem] bg-white overflow-hidden">
      <CardHeader className="bg-emerald-50/50 p-8 border-b border-emerald-100">
        <div className="space-y-1">
          <Badge className="bg-emerald-500 text-white font-black uppercase tracking-widest text-[10px]">
            Social & Governance
          </Badge>
          <CardTitle className="text-2xl font-black tracking-tighter uppercase">Impacto ODS (Agenda 2030)</CardTitle>
          <CardDescription className="text-slate-500 font-medium italic">
            Mapeamento dos 12 fatores educacionais com os Objetivos de Desenvolvimento Sustentável da ONU.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="p-8">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {Object.entries(odsIcons).map(([key, data]) => (
            <div key={key} className="p-6 rounded-[2rem] border-2 border-slate-50 bg-slate-50/30 hover:border-emerald-200 transition-all group">
              <div className="mb-4 bg-white p-3 rounded-2xl w-fit shadow-sm group-hover:shadow-md transition-all">
                {data.icon}
              </div>
              <h5 className="font-black text-slate-900 text-sm leading-tight mb-1">{key}</h5>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">{data.label}</p>
            </div>
          ))}
        </div>
        
        <div className="mt-8 p-6 bg-slate-900 rounded-[2.5rem] text-white">
          <div className="flex items-center gap-4">
            <div className="bg-emerald-500 p-4 rounded-3xl">
              <Sprout className="h-8 w-8 text-white" />
            </div>
            <div>
              <h4 className="font-black uppercase tracking-tighter">Sinergia Transversal</h4>
              <p className="text-xs text-slate-400">
                Cada tonelada de CO₂e evitada no SigEscolar contribui diretamente para 9 das 17 metas globais da ONU.
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
