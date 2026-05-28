import React, { useState } from 'react';
import { 
  FileText, Brain, ChevronRight, ChevronLeft, CheckCircle2, 
  Sparkles, Zap, AlertCircle,
  X, Loader2, Trophy
} from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import Confetti from 'react-confetti';

interface Step {
  id: string;
  tipo: 'video' | 'texto' | 'quiz' | 'reflexao' | 'desafio_pratico';
  titulo: string;
  conteudo: any;
  xp_valor: number;
}

interface SkillStepPlayerProps {
  step: Step;
  onComplete: (data: any) => Promise<void>;
  onClose: () => void;
  isLastStep?: boolean;
}

export function SkillStepPlayer({ step, onComplete, onClose, isLastStep }: SkillStepPlayerProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [reflectionText, setReflectionText] = useState("");

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      let data: any = { concluido: true };

      if (step.tipo === 'quiz') {
        const total = step.conteudo.perguntas.length;
        const acertos = quizAnswers.filter((ans, idx) => ans === step.conteudo.perguntas[idx].correta_idx).length;
        data = {
          respostas: quizAnswers.map((ans, idx) => ({
            pergunta_idx: idx,
            alternativa_idx: ans,
            correta: ans === step.conteudo.perguntas[idx].correta_idx
          })),
          acertos,
          total
        };
      } else if (step.tipo === 'reflexao') {
        data = { texto: reflectionText };
      }

      await onComplete(data);
      setShowConfetti(true);
      toast.success(`Parabéns! +${step.xp_valor} XP conquistados.`);
      
      setTimeout(() => {
        setShowConfetti(false);
        onClose();
      }, 3000);
    } catch (error) {
      toast.error("Erro ao processar sua conquista. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderContent = () => {
    switch (step.tipo) {
      case 'video':
        return (
          <div className="space-y-6">
            <div className="aspect-video rounded-[2rem] overflow-hidden bg-slate-900 shadow-2xl relative group">
               <iframe 
                 src={step.conteudo.video_url.replace("watch?v=", "embed/")}
                 className="w-full h-full border-none"
                 allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                 allowFullScreen
               />
            </div>
            <div className="p-8 rounded-[2rem] bg-white/5 border border-white/10 backdrop-blur-md">
               <h4 className="text-sm font-black text-white/40 uppercase tracking-widest mb-2 italic">Sobre esta aula</h4>
               <p className="text-white/80 leading-relaxed">{step.conteudo.descricao}</p>
            </div>
          </div>
        );
      case 'texto':
        return (
          <div className="p-10 rounded-[3rem] bg-white/5 border border-white/10 backdrop-blur-xl space-y-8 animate-in slide-in-from-bottom-4 duration-700">
             <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary/20 text-primary flex items-center justify-center">
                   <FileText className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-black text-white tracking-tighter uppercase">{step.titulo}</h3>
             </div>
             <div className="prose prose-invert max-w-none">
                <p className="text-lg text-white/80 leading-relaxed italic">{step.conteudo.texto}</p>
             </div>
             <div className="flex items-center gap-2 text-[10px] font-black text-white/30 uppercase tracking-[0.3em] pt-8 border-t border-white/5">
                <Sparkles className="h-4 w-4" /> Tempo estimado de leitura: {step.conteudo.leitura_minutos} min
             </div>
          </div>
        );
      case 'quiz':
        return (
          <div className="space-y-8">
            {step.conteudo.perguntas.map((q: any, qIdx: number) => (
              <div key={qIdx} className="p-8 rounded-[2.5rem] bg-white/5 border border-white/10 backdrop-blur-md space-y-6">
                 <h4 className="text-lg font-black text-white tracking-tight leading-snug">
                    <span className="text-primary mr-3 italic">#{qIdx + 1}</span> {q.enunciado}
                 </h4>
                 <div className="grid grid-cols-1 gap-3">
                    {q.alternativas.map((alt: string, aIdx: number) => (
                      <button
                        key={aIdx}
                        onClick={() => {
                          const newAns = [...quizAnswers];
                          newAns[qIdx] = aIdx;
                          setQuizAnswers(newAns);
                        }}
                        className={cn(
                          "w-full p-6 rounded-2xl text-left font-bold text-sm transition-all border group",
                          quizAnswers[qIdx] === aIdx 
                            ? "bg-primary border-primary text-white shadow-xl shadow-primary/20 scale-[1.02]" 
                            : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:border-white/20"
                        )}
                      >
                         <div className="flex items-center gap-4">
                            <div className={cn(
                              "w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black",
                              quizAnswers[qIdx] === aIdx ? "bg-white/20 text-white" : "bg-white/5 text-white/40"
                            )}>
                               {String.fromCharCode(65 + aIdx)}
                            </div>
                            {alt}
                         </div>
                      </button>
                    ))}
                 </div>
              </div>
            ))}
          </div>
        );
      case 'reflexao':
        return (
          <div className="p-10 rounded-[3rem] bg-white/5 border border-white/10 backdrop-blur-xl space-y-8">
             <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-500 flex items-center justify-center">
                   <Brain className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-black text-white tracking-tighter uppercase">Espaço de Reflexão</h3>
             </div>
             <p className="text-lg font-bold text-white leading-relaxed italic">{step.conteudo.pergunta}</p>
             <Textarea 
               placeholder="Escreva sua reflexão aqui..."
               className="min-h-[200px] rounded-[2rem] bg-white/5 border-white/10 text-white p-8 focus:ring-primary focus:border-primary text-base font-medium placeholder:text-white/20"
               value={reflectionText}
               onChange={(e) => setReflectionText(e.target.value)}
             />
             <div className="flex items-center gap-2 text-[10px] font-black text-white/40 uppercase tracking-widest">
                <AlertCircle className="h-4 w-4" /> Mínimo de {step.conteudo.min_caracteres} caracteres para validar.
             </div>
          </div>
        );
      default:
        return null;
    }
  };

  const isCompleteButtonDisabled = () => {
    if (step.tipo === 'quiz') return quizAnswers.length < step.conteudo.perguntas.length;
    if (step.tipo === 'reflexao') return reflectionText.length < (step.conteudo.min_caracteres || 10);
    return false;
  };

  return (
    <div className="fixed inset-0 z-[1000] bg-slate-950 flex flex-col items-center justify-center p-4 md:p-8 overflow-y-auto animate-in fade-in duration-500">
      {showConfetti && <Confetti numberOfPieces={200} recycle={false} />}
      
      <div className="w-full max-w-5xl space-y-8 pb-12">
         {/* Header */}
         <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
               <Button 
                 variant="ghost" 
                 size="icon" 
                 onClick={onClose}
                 className="rounded-2xl bg-white/5 text-white hover:bg-white/10"
               >
                  <X className="h-6 w-6" />
               </Button>
               <div>
                  <h2 className="text-3xl font-black text-white tracking-tighter uppercase leading-none mb-2">
                     Etapa: <span className="text-primary italic">{step.titulo}</span>
                  </h2>
                  <div className="flex items-center gap-3">
                     <Badge className="bg-primary/20 text-primary border-none px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">
                        +{step.xp_valor} XP DISPONÍVEL
                     </Badge>
                     <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Módulo Quark SIG v2.0</span>
                  </div>
               </div>
            </div>
            
            <div className="hidden md:flex items-center gap-4">
               <div className="w-48 h-2 bg-white/5 rounded-full overflow-hidden">
                  <Progress value={65} className="h-full bg-primary" />
               </div>
               <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">Seu Progresso: 65%</span>
            </div>
         </div>

         {/* Main Content Area */}
         <div className="relative">
            <div className="absolute -left-20 top-1/2 -translate-y-1/2 hidden xl:block">
               <Button variant="ghost" className="h-20 w-20 rounded-full bg-white/5 text-white/20 hover:text-white transition-all">
                  <ChevronLeft className="h-10 w-10" />
               </Button>
            </div>
            
            {renderContent()}

            <div className="absolute -right-20 top-1/2 -translate-y-1/2 hidden xl:block">
               <Button variant="ghost" className="h-20 w-20 rounded-full bg-white/5 text-white/20 hover:text-white transition-all">
                  <ChevronRight className="h-10 w-10" />
               </Button>
            </div>
         </div>

         {/* Action Bar */}
         <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-12 border-t border-white/5">
            <div className="flex items-center gap-8 text-white/30">
               <div className="flex items-center gap-3">
                  <Zap className="h-5 w-5" />
                  <span className="text-[10px] font-black uppercase tracking-widest">Foco Máximo Ativado</span>
               </div>
               <div className="flex items-center gap-3">
                  <Trophy className="h-5 w-5" />
                  <span className="text-[10px] font-black uppercase tracking-widest">Bônus de Streak: 1.2x</span>
               </div>
            </div>

            <Button 
              onClick={handleSubmit}
              disabled={isSubmitting || isCompleteButtonDisabled()}
              className="w-full sm:w-auto h-16 px-12 bg-primary hover:bg-primary/90 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-primary/20 transition-all active:scale-95 gap-4"
            >
               {isSubmitting ? (
                 <Loader2 className="h-5 w-5 animate-spin" />
               ) : (
                 <>
                   {isLastStep ? "Finalizar Trilha e Ganhar Badge" : "Concluir Etapa e Ganhar XP"} 
                   <CheckCircle2 className="h-5 w-5" />
                 </>
               )}
            </Button>
         </div>
      </div>

      {/* Aesthetic Background Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
         <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-primary/20 blur-[150px] rounded-full animate-pulse" />
         <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-500/10 blur-[150px] rounded-full" />
      </div>
    </div>
  );
}
