import { useState, useEffect } from 'react';
import { Joyride, STATUS } from 'react-joyride';
import type { Step as JoyrideStep, CallBackProps } from 'react-joyride';
import { supabase } from '@/integrations/supabase/client';
import { TOUR_STEPS } from './TourSteps';

interface FirstAccessTourProps {
  role: string;
  userId: string;
  onComplete: () => void;
}

export function FirstAccessTour({ role, userId, onComplete }: FirstAccessTourProps) {
  const [run, setRun] = useState(true);
  const [steps, setSteps] = useState<JoyrideStep[]>([]);

  useEffect(() => {
    const profileSteps = TOUR_STEPS[role] || TOUR_STEPS['professor'];
    setSteps(profileSteps.map(step => ({
      target: step.target,
      content: step.content,
      placement: step.placement || 'bottom',
      disableBeacon: true,
    })));
  }, [role]);

  const handleJoyrideCallback = async (data: CallBackProps) => {
    const { status } = data;
    if ([STATUS.FINISHED, STATUS.SKIPPED].includes(status as any)) {
      setRun(false);
      // Atualizar no banco que o onboarding foi concluído
      if (userId) {
        await supabase
          .from('profiles')
          .update({ first_login: false, onboarding_completed: true })
          .eq('id', userId);
      }
      onComplete();
    }
  };

  return (
    <Joyride
      steps={steps}
      run={run}
      continuous
      showProgress
      showSkipButton
      callback={handleJoyrideCallback}
      locale={{
        back: 'Voltar',
        close: 'Fechar',
        last: 'Finalizar',
        next: 'Próximo',
        skip: 'Pular tour',
      }}
      styles={{
        options: {
          primaryColor: '#6C5CE7',
          textColor: '#2D3436',
          zIndex: 10000,
        },
        tooltipContainer: {
          textAlign: 'left',
          borderRadius: '1rem',
          padding: '1rem',
        },
        buttonNext: {
          borderRadius: '0.5rem',
          fontWeight: 'bold',
        },
        buttonBack: {
          marginRight: '0.5rem',
        }
      }}
    />
  );
}
