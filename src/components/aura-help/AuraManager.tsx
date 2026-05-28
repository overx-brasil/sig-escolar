import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { tutorialStepsByPage } from "@/config/tutorialSteps";
import { AuraPulse } from "./AuraPulse";
import { AuraPopover } from "./AuraPopover";
import { AnimatePresence } from "framer-motion";

export function AuraManager() {
  const { profile } = useAuth();
  const location = useLocation();
  const [activeStep, setActiveStep] = useState<any>(null);
  const [foundTargets, setFoundTargets] = useState<Record<string, HTMLElement>>({});
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  
  const path = location.pathname;
  const steps = tutorialStepsByPage[path] || [];

  // Load completed state from LocalStorage and Profile
  useEffect(() => {
    const local = localStorage.getItem(`sigc-aura-completed-${path}`);
    const localList = local ? JSON.parse(local) : [];
    const profileList = (profile as any)?.tutorial_steps_completed || [];
    setCompletedSteps(Array.from(new Set([...localList, ...profileList])));
  }, [path, profile]);

  // DOM Observer to find target elements as they appear
  useEffect(() => {
    const findTargets = () => {
      const newTargets: Record<string, HTMLElement> = {};
      steps.forEach((step) => {
        if (completedSteps.includes(step.target)) return;
        const el = document.querySelector(step.target) as HTMLElement;
        if (el) {
          // Adjust parent to be relative if it lacks positioning, so pulse can be absolute
          const style = window.getComputedStyle(el);
          if (style.position === 'static') {
            el.style.position = 'relative';
          }
          newTargets[step.target] = el;
        }
      });
      setFoundTargets(newTargets);
    };

    findTargets();
    const observer = new MutationObserver(findTargets);
    observer.observe(document.body, { childList: true, subtree: true });
    
    return () => observer.disconnect();
  }, [steps, path, completedSteps]);

  const handleStepDismiss = useCallback(async (target: string, permanent: boolean) => {
    if (permanent) {
      const newList = [...completedSteps, target];
      setCompletedSteps(newList);
      localStorage.setItem(`sigc-aura-completed-${path}`, JSON.stringify(newList));
      
      if (profile?.id) {
        try {
          await supabase.from("profiles").update({
            tutorial_steps_completed: newList
          } as any).eq("id", profile.id);
        } catch (e) {
          console.warn("Aura: Failed to sync progress to cloud", e);
        }
      }
    }
    setActiveStep(null);
  }, [completedSteps, path, profile?.id]);

  return (
    <>
      {/* 1. Pulse Indicators (Portalized per element) */}
      {Object.entries(foundTargets).map(([targetSelector, el]) => {
        if (completedSteps.includes(targetSelector)) return null;
        
        return createPortal(
          <AuraPulse 
            key={targetSelector}
            target={targetSelector}
            active={activeStep?.target === targetSelector}
            onClick={() => {
              const step = steps.find(s => s.target === targetSelector);
              setActiveStep(step);
            }} 
          />,
          el
        );
      })}

      {/* 2. Global Modal/Popover Overlay */}
      <AnimatePresence>
        {activeStep && (
          <AuraPopover 
            title={activeStep.title}
            content={activeStep.content}
            onClose={() => setActiveStep(null)}
            onComplete={() => handleStepDismiss(activeStep.target, true)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
