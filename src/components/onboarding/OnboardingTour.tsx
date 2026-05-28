import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { X, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface TourStep {
  title: string;
  description: string;
  target?: string; // CSS selector
  position?: "top" | "bottom" | "left" | "right";
}

const TOUR_STEPS_BY_ROLE: Record<string, TourStep[]> = {
  secretaria_educacao: [
    {
      title: "Governança 360° ativada! 🏛️",
      description: "Este é o seu Centro de Comando Estratégico. Aqui, a IA monitora em tempo real a conformidade de toda a rede municipal.",
    },
    {
      title: "Hub de Navegação",
      description: "Navegue pelos módulos de Gestão, Alunos, Financeiro e Auditoria. Cada seção é protegida por Criptografia Pós-Quântica.",
      target: "[data-sidebar]",
      position: "right",
    },
    {
      title: "Portal de Transparência",
      description: "Acesse o 'Control Center' (ícone de escudo) para ver o status das Pontes Federativas com MEC, FNDE e Tesouro Nacional.",
      target: "[data-tour='notifications']",
      position: "bottom",
    },
    {
      title: "Inteligência SIG-C",
      description: "O sistema agora identifica automaticamente gaps de arrecadação no FUNDEB e riscos de evasão escolar (Busca Ativa).",
    },
  ],
  default: [
    {
      title: "Boas-vindas ao SigEscolar v2.0 🎉",
      description: "Sua plataforma de modernização educacional. Use o menu lateral para gerenciar sua escola com agilidade e total segurança de dados.",
    },
    {
      title: "Monitoramento Ativo",
      description: "Fique atento ao painel de notificações para alertas de conformidade e mensagens da Secretaria de Educação.",
      target: "[data-tour='notifications']",
      position: "bottom",
    },
  ],
};

export function OnboardingTour() {
  const { profile } = useAuth();
  const [visible, setVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const role = profile?.role ?? "default";
  const steps = TOUR_STEPS_BY_ROLE[role] ?? TOUR_STEPS_BY_ROLE.default;

  useEffect(() => {
    // Só inicia o tour se a LGPD já foi aceita (persistência local ou banco)
    const lgpdAccepted = localStorage.getItem("sigc-lgpd-accepted") === "true" || (profile as any)?.lgpd_accepted;
    
    if (profile && profile.tour_completed === false && lgpdAccepted) {
      const timer = setTimeout(() => setVisible(true), 1200);
      return () => clearTimeout(timer);
    }
  }, [profile]);

  const completeTour = useCallback(async () => {
    setVisible(false);
    if (profile?.id) {
      localStorage.setItem(`sigc-tour-done-${profile.id}`, "true");
      await supabase
        .from("profiles")
        .update({ tour_completed: true })
        .eq("id", profile.id);
    }
  }, [profile?.id]);

  const next = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(s => s + 1);
    } else {
      completeTour();
    }
  };

  const prev = () => {
    if (currentStep > 0) setCurrentStep(s => s - 1);
  };

  const skip = () => completeTour();

  if (!visible) return null;

  const step = steps[currentStep];
  const isLast = currentStep === steps.length - 1;
  const isFirst = currentStep === 0;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9998] pointer-events-none">
        {/* Overlay com Blur Suave */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/5 dark:bg-black/40 backdrop-blur-[2px] pointer-events-auto" 
          onClick={skip} 
        />

        {/* Tour Card Container */}
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            className="w-full max-w-md pointer-events-auto"
          >
            <Card className="shadow-premium border-primary/10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-[2rem] overflow-hidden">
              <CardContent className="p-8">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                       <Sparkles className="h-5 w-5 animate-pulse" />
                    </div>
                    <div>
                       <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60">Acesso Guiado</p>
                       <span className="text-[10px] font-bold text-muted-foreground">
                         Etapa {currentStep + 1} de {steps.length}
                       </span>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 rounded-full hover:bg-rose-500/10 hover:text-rose-500 transition-colors" 
                    onClick={skip}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-3 mb-8">
                  <h3 className="text-xl font-black tracking-tighter uppercase text-foreground">
                    {step.title}
                  </h3>
                  <p className="text-sm text-muted-foreground font-medium leading-relaxed italic">
                    "{step.description}"
                  </p>
                </div>

                {/* Progress Indicators */}
                <div className="flex gap-2 justify-center mb-8">
                  {steps.map((_, i) => (
                    <motion.div
                      key={i}
                      initial={false}
                      animate={{ 
                        width: i === currentStep ? 24 : 8,
                        backgroundColor: i === currentStep ? "var(--primary)" : "rgba(0,0,0,0.1)"
                      }}
                      className="h-1.5 rounded-full"
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-primary/5">
                  <Button variant="ghost" size="sm" onClick={skip} className="text-muted-foreground text-[10px] uppercase font-black tracking-widest hover:bg-transparent hover:text-primary transition-colors">
                    Pular Tudo
                  </Button>
                  <div className="flex gap-3">
                    {!isFirst && (
                      <Button variant="outline" size="sm" onClick={prev} className="rounded-xl border-primary/10 text-primary font-bold text-xs">
                        <ChevronLeft className="h-4 w-4 mr-1" /> Voltar
                      </Button>
                    )}
                    <Button size="sm" onClick={next} className="rounded-xl bg-primary shadow-lg shadow-primary/20 font-bold text-xs px-6">
                      {isLast ? "Finalizar" : "Próximo"}
                      {!isLast && <ChevronRight className="h-4 w-4 ml-1" />}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
}
