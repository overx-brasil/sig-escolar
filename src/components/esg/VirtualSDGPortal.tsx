import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ODS_COLORS } from "@/pages/ESGPage";
import { Target, Globe, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface VirtualSDGPortalProps {
  onEnterWorld?: () => void;
}

export default function VirtualSDGPortal({ onEnterWorld }: VirtualSDGPortalProps) {
  // Mock dos Top 3 ODS mais ativos na escola
  const activeODS = [
    { id: 4, title: "Educação de Qualidade", progress: 85 },
    { id: 5, title: "Igualdade de Gênero", progress: 60 },
    { id: 13, title: "Ação Contra a Mudança Global do Clima", progress: 45 },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {activeODS.map((ods) => (
          <Card key={ods.id} className="overflow-hidden border-none shadow-md">
            <div 
              className="h-2 w-full" 
              style={{ backgroundColor: (ODS_COLORS as any)[ods.id] }} 
            />
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-black opacity-20">#{ods.id}</span>
                <Target className="h-4 w-4 text-muted-foreground" />
              </div>
              <CardTitle className="text-sm font-bold leading-tight">
                {ods.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-bold">
                  <span>PROGRESSO MUNICIPAL</span>
                  <span>{ods.progress}%</span>
                </div>
                <Progress value={ods.progress} className="h-1" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-slate-900 text-white overflow-hidden border-none relative group">
        <div className="absolute inset-0 bg-blue-600/10 group-hover:bg-blue-600/20 transition-colors duration-500" />
        <CardContent className="p-6 relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center animate-[pulse_3s_infinite]">
              <Globe className="h-8 w-8 text-blue-400" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-black tracking-tight">Portal da Transparência 17 ODS</h3>
              <p className="text-xs text-slate-400 max-w-md">
                Entre no ambiente 3D onde cada unidade da ODS é um edifício interativo contendo relatórios, fotos e vídeos das ações socioambientais da sua escola.
              </p>
            </div>
          </div>
          <Button 
            onClick={onEnterWorld}
            className="bg-blue-500 hover:bg-blue-600 text-white font-bold px-6 h-12 shadow-[0_0_20px_rgba(59,130,246,0.5)] transition-transform hover:scale-105"
          >
            Explorar Portal 3D <ArrowUpRight className="h-4 w-4 ml-2" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

// Utilitário para exportar cores ODS
export { ODS_COLORS };
