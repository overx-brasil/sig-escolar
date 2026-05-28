import { useState, useEffect, useRef } from "react";

interface LotterySorteioPainelProps {
  isRunning: boolean;
  finalNumber?: number;
  onComplete?: () => void;
}

export default function LotterySorteioPainel({ isRunning, finalNumber, onComplete }: LotterySorteioPainelProps) {
  const [displayNumber, setDisplayNumber] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setDisplayNumber(Math.floor(Math.random() * 999999));
      }, 50);

      timeoutRef.current = setTimeout(() => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        if (finalNumber !== undefined) setDisplayNumber(finalNumber);
        onComplete?.();
      }, 3000);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [isRunning, finalNumber, onComplete]);

  return (
    <div className="flex items-center justify-center py-8">
      <div className="bg-muted rounded-xl px-8 py-6 text-center shadow-lg border-2 border-primary/20">
        <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wider">Número do Sorteio</p>
        <p className={`text-5xl font-mono font-bold tabular-nums transition-all ${isRunning ? "text-primary animate-pulse" : "text-primary"}`}>
          {String(displayNumber).padStart(6, "0")}
        </p>
      </div>
    </div>
  );
}
