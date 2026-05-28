import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface GodModeState {
  modules: {
    criminal_check: boolean; // Antecedentes PF (Conecta GOV)
    spot_3d: boolean;        // Spot Mundos Virtuais (Metaverso)
    sig_ai: boolean;         // Inteligência Artificial Avançada
    whatsapp_bot: boolean;   // Bot IA WhatsApp Oficial
    transparency_hub: boolean; // Hub Transparência Ativa (EFGD)
    facial_recognition: boolean; // Catracas Biométricas/Faciais
    oidc_govbr: boolean;     // Login OIDC Gov.br (Prata/Ouro)
    quip: boolean;           // Quip Network (Experimental Carbon/PQC)
  };
  toggleModule: (moduleId: keyof GodModeState['modules']) => void;
  enableAll: () => void;
  disableAll: () => void;
}

export const useGodModeStore = create<GodModeState>()(
  persist(
    (set) => ({
      modules: {
        criminal_check: false,
        spot_3d: true,
        sig_ai: true,
        whatsapp_bot: false,
        transparency_hub: true,
        facial_recognition: false,
        oidc_govbr: false,
        quip: false,
      },
      toggleModule: (moduleId) => set((state) => ({
        modules: { ...state.modules, [moduleId]: !state.modules[moduleId] }
      })),
      enableAll: () => set({
        modules: {
          criminal_check: true, spot_3d: true, sig_ai: true, whatsapp_bot: true,
          transparency_hub: true, facial_recognition: true, oidc_govbr: true, quip: true,
        }
      }),
      disableAll: () => set({
        modules: {
          criminal_check: false, spot_3d: false, sig_ai: false, whatsapp_bot: false,
          transparency_hub: false, facial_recognition: false, oidc_govbr: false, quip: false,
        }
      })
    }),
    {
      name: 'sigescolar-godmode-storage',
    }
  )
);
