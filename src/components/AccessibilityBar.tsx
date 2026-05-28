import { useState, useEffect } from "react";
import { Accessibility, Type, Sun, Moon, Contrast, Space, MousePointer, BookOpen, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AccessibilityPrefs {
  fontSize: number;
  contrast: string;
  spacing: boolean;
  bigCursor: boolean;
  readingMode: boolean;
}

const STORAGE_KEY = "sigescolar-accessibility";

const defaultPrefs: AccessibilityPrefs = {
  fontSize: 0,
  contrast: "normal",
  spacing: false,
  bigCursor: false,
  readingMode: false,
};

function loadPrefs(): AccessibilityPrefs {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? { ...defaultPrefs, ...JSON.parse(stored) } : defaultPrefs;
  } catch {
    return defaultPrefs;
  }
}

function applyPrefs(prefs: AccessibilityPrefs) {
  const root = document.documentElement;
  const body = document.body;

  // Font size: -2 to +2 steps
  const sizes = ["87.5%", "93.75%", "100%", "112.5%", "125%"];
  root.style.fontSize = sizes[prefs.fontSize + 2] || "100%";

  // Contrast
  body.classList.remove("high-contrast", "dark-mode-acc", "daltonism-mode");
  if (prefs.contrast === "high") body.classList.add("high-contrast");
  else if (prefs.contrast === "dark") body.classList.add("dark-mode-acc");
  else if (prefs.contrast === "daltonism") body.classList.add("daltonism-mode");

  // Spacing
  body.classList.toggle("wide-spacing", prefs.spacing);

  // Big cursor
  body.classList.toggle("big-cursor", prefs.bigCursor);

  // Reading mode
  body.classList.toggle("reading-mode", prefs.readingMode);
}

export function AccessibilityBar() {
  const [isOpen, setIsOpen] = useState(false);
  const [prefs, setPrefs] = useState<AccessibilityPrefs>(loadPrefs);

  useEffect(() => {
    applyPrefs(prefs);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }, [prefs]);

  // Apply on mount
  useEffect(() => {
    applyPrefs(loadPrefs());
  }, []);

  const update = (patch: Partial<AccessibilityPrefs>) =>
    setPrefs((p) => ({ ...p, ...patch }));

  const reset = () => setPrefs(defaultPrefs);

  const fontLabels = ["A-", "A", "A", "A+", "A++"];

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "fixed bottom-24 right-6 z-40 h-12 w-12 rounded-full",
          "bg-primary text-primary-foreground shadow-lg",
          "flex items-center justify-center",
          "hover:shadow-xl hover:scale-105 active:scale-95",
          "transition-all duration-200"
        )}
        title="Acessibilidade"
        aria-label="Abrir barra de acessibilidade"
      >
        <Accessibility className="h-5 w-5" />
      </button>

      {isOpen && (
        <div className="fixed bottom-24 right-20 z-50 w-72 bg-background border rounded-xl shadow-2xl p-4 space-y-4 animate-in slide-in-from-right duration-200">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Accessibility className="h-4 w-4" /> Acessibilidade
            </h3>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setIsOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Font Size */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Type className="h-3 w-3" /> Tamanho da fonte
            </label>
            <div className="flex gap-1">
              {[-2, -1, 0, 1, 2].map((step, i) => (
                <Button
                  key={step}
                  variant={prefs.fontSize === step ? "default" : "outline"}
                  size="sm"
                  className="flex-1 text-xs h-8"
                  onClick={() => update({ fontSize: step })}
                >
                  {fontLabels[i]}
                </Button>
              ))}
            </div>
          </div>

          {/* Contrast */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Contrast className="h-3 w-3" /> Contraste
            </label>
            <div className="grid grid-cols-2 gap-1">
              {[
                { key: "normal", label: "Normal", icon: Sun },
                { key: "high", label: "Alto", icon: Contrast },
                { key: "dark", label: "Escuro", icon: Moon },
                { key: "daltonism", label: "Daltonismo", icon: Contrast },
              ].map(({ key, label, icon: Icon }) => (
                <Button
                  key={key}
                  variant={prefs.contrast === key ? "default" : "outline"}
                  size="sm"
                  className="text-xs h-8 gap-1"
                  onClick={() => update({ contrast: key })}
                >
                  <Icon className="h-3 w-3" /> {label}
                </Button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-1.5">
            {[
              { key: "spacing" as const, label: "Espaçamento amplo", icon: Space, value: prefs.spacing },
              { key: "bigCursor" as const, label: "Cursor ampliado", icon: MousePointer, value: prefs.bigCursor },
              { key: "readingMode" as const, label: "Modo leitura", icon: BookOpen, value: prefs.readingMode },
            ].map(({ key, label, icon: Icon, value }) => (
              <Button
                key={key}
                variant={value ? "default" : "outline"}
                size="sm"
                className="w-full justify-start text-xs h-8 gap-2"
                onClick={() => update({ [key]: !value })}
              >
                <Icon className="h-3 w-3" /> {label}
              </Button>
            ))}
          </div>

          <Button variant="ghost" size="sm" className="w-full text-xs" onClick={reset}>
            Restaurar padrão
          </Button>
        </div>
      )}
    </>
  );
}
