import { Component, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
  fallbackMessage?: string;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[300px] gap-4 p-8">
          <AlertTriangle className="h-12 w-12 text-destructive" />
          <h2 className="text-lg font-semibold text-foreground">
            {this.props.fallbackMessage || "Algo deu errado"}
          </h2>
          <p className="text-sm text-muted-foreground text-center max-w-md">
            Ocorreu um erro inesperado. Tente recarregar a página.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              this.setState({ hasError: false, error: undefined });
              window.location.reload();
            }}
            className="gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Recarregar
          </Button>
          
          {this.state.error && (
            <div className="mt-8 w-full max-w-4xl p-6 bg-slate-950 rounded-2xl shadow-xl overflow-hidden font-mono text-xs text-left animate-in fade-in slide-in-from-bottom-4 duration-500">
               <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-2">
                 <span className="font-bold text-rose-500 uppercase tracking-widest">Detalhes do Erro (Modo Testador)</span>
               </div>
               <p className="font-black text-rose-400 mb-4 text-sm">{this.state.error.toString()}</p>
               <pre className="whitespace-pre-wrap overflow-x-auto text-slate-400 leading-relaxed scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent pr-4 max-h-[300px] overflow-y-auto">
                 {this.state.error.stack}
               </pre>
            </div>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}
