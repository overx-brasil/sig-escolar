import { motion } from "framer-motion";
import { X, Sparkles, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AuraPopoverProps {
  title: string;
  content: string;
  onClose: () => void;
  onComplete: () => void;
}

export function AuraPopover({ title, content, onClose, onComplete }: AuraPopoverProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="fixed z-[10001] w-[320px] bg-white/80 backdrop-blur-2xl border border-white/40 shadow-[0_30px_90px_rgba(30,41,59,0.25)] rounded-[2.5rem] overflow-hidden"
      style={{
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)' // Fallback handled by motion
      }}
    >
      {/* Visual Header Decoration */}
      <div className="h-24 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-from)_0%,_transparent_70%)]" />
        <div className="absolute top-4 left-6">
          <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
        </div>
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-xl bg-black/10 hover:bg-black/20 flex items-center justify-center text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-8 space-y-6">
        <div className="space-y-2">
          <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight leading-tight">
            {title}
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed font-medium">
            {content}
          </p>
        </div>

        <div className="flex gap-2">
          <Button 
            onClick={onComplete}
            className="flex-1 h-12 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest gap-2 shadow-xl shadow-slate-200"
          >
            <CheckCircle2 className="h-4 w-4" /> Entendido
          </Button>
          <Button 
            onClick={onClose}
            variant="ghost"
            className="h-12 px-6 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-400 hover:text-slate-600 hover:bg-slate-50"
          >
            Pular
          </Button>
        </div>
      </div>

      {/* Subtle Bottom Accent */}
      <div className="px-8 pb-4">
        <div className="flex items-center gap-1.5 grayscale opacity-30">
          <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
          <span className="text-[8px] font-black uppercase tracking-widest text-slate-900">Aura IntelliGuide v2.0</span>
        </div>
      </div>
    </motion.div>
  );
}
