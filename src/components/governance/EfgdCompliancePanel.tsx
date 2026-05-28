import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ShieldCheck, Users, Zap, Database, Globe, Leaf, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

const pillars = [
  {
    id: 1,
    title: "Centrado no Cidadão",
    description: "Inclusão radical de alunos PcD/TEA e interface acessível.",
    icon: Users,
    progress: 98,
    color: "text-indigo-600",
    bg: "bg-indigo-50",
  },
  {
    id: 2,
    title: "Integrado e Colaborativo",
    description: "Interoperabilidade plena com a Rede GOV.BR.",
    icon: Zap,
    progress: 85,
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  {
    id: 3,
    title: "Inteligente e Inovador",
    description: "Uso estratégico de IA e dados para gestão de vagas.",
    icon: Sparkles,
    progress: 92,
    color: "text-primary",
    bg: "bg-primary/5",
  },
  {
    id: 4,
    title: "Confiável e Seguro",
    description: "Conformidade LGPD e Auditoria em tempo real.",
    icon: ShieldCheck,
    progress: 100,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  {
    id: 5,
    title: "Transparente e Aberto",
    description: "Dados abertos e participação social ativa.",
    icon: Database,
    progress: 95,
    color: "text-rose-600",
    bg: "bg-rose-50",
  },
  {
    id: 6,
    title: "Eficiente e Sustentável",
    description: "Digital First: Redução de 90% no uso de papel.",
    icon: Leaf,
    progress: 88,
    color: "text-teal-600",
    bg: "bg-teal-50",
  },
];

export function EfgdCompliancePanel() {
  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white/40 backdrop-blur-md p-8 rounded-[3rem] border border-primary/10 shadow-premium">
        <div className="space-y-2">
           <div className="flex items-center gap-3">
              <Badge className="bg-[#003B5C] text-white border-none rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] shadow-lg">
                Estratégia Nacional 2024-2027
              </Badge>
              <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
              <Globe className="h-4 w-4 text-indigo-400 animate-spin-slow" />
           </div>
           <h2 className="text-3xl font-black text-slate-950 uppercase tracking-tighter leading-none">
              Alinhamento <span className="text-primary italic">EFGD & ENGD</span>
           </h2>
           <p className="text-xs text-slate-500 font-bold max-w-2xl leading-relaxed italic opacity-70">
              O SigEscolar v2.0 opera em conformidade com os seis pilares da Estratégia Federal de Governo Digital, garantindo interoperebilidade e cidadania plena.
           </p>
        </div>

        <div className="flex items-center gap-6">
           <div className="text-center">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Score Compliance</p>
              <p className="text-4xl font-black text-indigo-950">93%</p>
           </div>
           <div className="w-px h-12 bg-slate-200" />
           <div className="flex -space-x-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="w-12 h-12 rounded-full border-4 border-white bg-indigo-50 flex items-center justify-center text-indigo-600 font-black text-xs shadow-sm">
                   {i}
                </div>
              ))}
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {pillars.map((pillar, index) => (
          <motion.div
            key={pillar.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className="border border-primary/5 shadow-soft hover:shadow-premium bg-white/70 backdrop-blur-xl rounded-[2.5rem] p-8 group transition-all duration-500 relative overflow-hidden h-full">
              <div className="relative z-10 space-y-6">
                <div className="flex items-start justify-between">
                  <div className={`w-14 h-14 rounded-2xl ${pillar.bg} ${pillar.color} flex items-center justify-center transition-transform group-hover:rotate-6 shadow-sm`}>
                    <pillar.icon className="h-7 w-7" />
                  </div>
                  <Badge variant="outline" className="border-primary/10 text-[9px] font-black uppercase tracking-widest">
                     Pilar 0{pillar.id}
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-xl font-black text-slate-950 uppercase tracking-tighter">{pillar.title}</h3>
                  <p className="text-xs text-slate-500 font-bold leading-relaxed opacity-80">{pillar.description}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                     <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Atingimento de Metas</p>
                     <p className={`text-xs font-black ${pillar.color}`}>{pillar.progress}%</p>
                  </div>
                  <Progress value={pillar.progress} className={`h-1.5 ${pillar.bg.replace('bg-', 'bg-')}/50`} />
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
