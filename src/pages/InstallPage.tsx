import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, Smartphone, Monitor, CheckCircle2, Share } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallPage() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    setIsIOS(/iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream);

    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", () => setIsInstalled(true));

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setIsInstalled(true);
    setDeferredPrompt(null);
  };

  if (isInstalled) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md w-full text-center">
          <CardHeader>
            <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-foreground">App Instalado!</CardTitle>
            <CardDescription>
              O SigEscolar já está instalado no seu dispositivo. Você pode acessá-lo pela tela inicial.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold text-foreground">Instalar SigEscolar</h1>
        <p className="text-muted-foreground">
          Instale o aplicativo no seu dispositivo para acesso rápido e experiência similar a um app nativo.
        </p>
      </div>

      {deferredPrompt && (
        <Card className="border-primary">
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 h-14 w-14 rounded-xl bg-primary/10 flex items-center justify-center">
              <Download className="h-7 w-7 text-primary" />
            </div>
            <CardTitle className="text-foreground">Instalação Rápida</CardTitle>
            <CardDescription>Clique no botão abaixo para instalar o app.</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button size="lg" onClick={handleInstall} className="gap-2">
              <Download className="h-5 w-5" />
              Instalar Agora
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-accent flex items-center justify-center">
                <Smartphone className="h-5 w-5 text-accent-foreground" />
              </div>
              <div>
                <CardTitle className="text-base text-foreground">
                  {isIOS ? "iPhone / iPad" : "Android"}
                </CardTitle>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            {isIOS ? (
              <ol className="space-y-2 list-decimal list-inside">
                <li>Toque no ícone <Share className="inline h-4 w-4" /> (Compartilhar)</li>
                <li>Role para baixo e toque em <strong>"Adicionar à Tela de Início"</strong></li>
                <li>Toque em <strong>"Adicionar"</strong></li>
              </ol>
            ) : (
              <ol className="space-y-2 list-decimal list-inside">
                <li>Toque no menu <strong>⋮</strong> do navegador</li>
                <li>Toque em <strong>"Instalar aplicativo"</strong> ou <strong>"Adicionar à tela inicial"</strong></li>
                <li>Confirme a instalação</li>
              </ol>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-accent flex items-center justify-center">
                <Monitor className="h-5 w-5 text-accent-foreground" />
              </div>
              <div>
                <CardTitle className="text-base text-foreground">Computador</CardTitle>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <ol className="space-y-2 list-decimal list-inside">
              <li>No Chrome, clique no ícone <strong>⊕</strong> na barra de endereço</li>
              <li>Ou acesse <strong>Menu → Instalar SigEscolar</strong></li>
              <li>Confirme clicando em <strong>"Instalar"</strong></li>
            </ol>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-muted/50">
        <CardContent className="pt-6">
          <h3 className="font-semibold text-foreground mb-3">Benefícios do App</h3>
          <ul className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary shrink-0" /> Acesso rápido pela tela inicial</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary shrink-0" /> Funciona offline (navegação básica)</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary shrink-0" /> Experiência em tela cheia</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary shrink-0" /> Carregamento mais rápido</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
