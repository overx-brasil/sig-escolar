import { useLocation } from "react-router-dom";
import { HelpCircle, Play } from "lucide-react";
import { startTutorial, tutorialStepsByPage } from "@/config/tutorialSteps";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { helpContent } from "@/config/helpContent";

export function PageHelp() {
  const location = useLocation();
  const path = location.pathname;
  const help = helpContent[path];

  if (!help) return null;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          size="icon"
          variant="outline"
          className="fixed top-24 right-7 z-50 h-12 w-12 rounded-full shadow-lg border-primary/30 bg-background hover:bg-primary hover:text-primary-foreground transition-all"
          aria-label="Ajuda"
        >
          <HelpCircle className="h-6 w-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[360px] sm:w-[400px]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 text-lg">
            <span>{help.icon}</span> {help.title}
          </SheetTitle>
        </SheetHeader>
        <ScrollArea className="h-[calc(100vh-100px)] mt-4 pr-2">
          <div className="space-y-6 pb-8">
            {/* Tutorial button - At the top */}
            {tutorialStepsByPage[path] && (
              <div>
                <Button
                  variant="outline"
                  className="w-full gap-2 border-primary/30 text-primary"
                  onClick={() => startTutorial(path)}
                >
                  <Play className="h-4 w-4" /> Iniciar Tutorial Guiado
                </Button>
              </div>
            )}

            {/* Description */}
            <div className="bg-muted/50 rounded-lg p-4">
              <p className="text-sm text-muted-foreground leading-relaxed">{help.description}</p>
            </div>

            {/* Steps */}
            {help.steps && help.steps.length > 0 && (
              <div>
                <h4 className="font-semibold text-sm mb-3 text-primary">📌 Passo a passo</h4>
                <ol className="space-y-2">
                  {help.steps.map((step, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <span className="flex-shrink-0 h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">
                        {i + 1}
                      </span>
                      <span className="pt-0.5">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Buttons */}
            {help.buttons && help.buttons.length > 0 && (
              <div>
                <h4 className="font-semibold text-sm mb-3 text-primary">🖱️ Botões desta página</h4>
                <div className="space-y-3">
                  {help.buttons.map((btn, i) => (
                    <div key={i} className="border rounded-lg p-3">
                      <p className="font-medium text-sm">• {btn.label}</p>
                      <p className="text-xs text-muted-foreground mt-1">{btn.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tips */}
            {help.tips && help.tips.length > 0 && (
              <div>
                <h4 className="font-semibold text-sm mb-3 text-primary">💡 Dicas</h4>
                <ul className="space-y-2">
                  {help.tips.map((tip, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex gap-2">
                      <span className="text-primary flex-shrink-0">→</span>
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Privacy link */}
            <div className="border-t pt-4">
              <a href="/privacidade" className="text-xs text-muted-foreground hover:text-primary underline">
                Política de Privacidade
              </a>
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
