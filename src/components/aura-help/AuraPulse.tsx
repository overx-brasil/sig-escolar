import { motion } from "framer-motion";

interface AuraPulseProps {
  target: string;
  onClick: () => void;
  active?: boolean;
}

export function AuraPulse({ target, onClick, active }: AuraPulseProps) {
  return (
    <div className="absolute -top-1 -right-1 z-[999]">
      <motion.button
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ 
          scale: [1, 1.2, 1],
          opacity: active ? 1 : 0.6
        }}
        transition={{
          repeat: Infinity,
          duration: 2,
          ease: "easeInOut"
        }}
        className="relative flex items-center justify-center w-6 h-6 outline-none focus:outline-none group"
      >
        {/* Core Dot */}
        <div className="w-3 h-3 rounded-full bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.8)] border border-white/50" />
        
        {/* Ripples */}
        <motion.div
          animate={{ scale: [1, 2], opacity: [0.5, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute inset-0 rounded-full border border-indigo-400"
        />
        <motion.div
          animate={{ scale: [1, 2.5], opacity: [0.3, 0] }}
          transition={{ repeat: Infinity, duration: 2, delay: 0.5 }}
          className="absolute inset-0 rounded-full border border-indigo-300"
        />

        {/* Hover Label */}
        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 px-2 py-1 bg-slate-900/90 text-white text-[8px] font-black uppercase tracking-widest rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
          Dica Aura
        </div>
      </motion.button>
    </div>
  );
}
