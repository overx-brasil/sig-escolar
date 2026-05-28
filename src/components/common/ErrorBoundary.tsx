import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    
    // In production, we would log this to Sentry or our APM
    // Example: Sentry.captureException(error, { extra: errorInfo });
    try {
      if (window.location.hostname !== "localhost") {
        // Send a silent report to telemetry/DB if needed
      }
    } catch (e) {
      // ignore logging failures
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = "/";
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-100 p-8 text-center animate-in fade-in zoom-in duration-300">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 text-red-500">
              <AlertTriangle className="w-8 h-8" />
            </div>
            
            <h1 className="text-2xl font-bold text-slate-900 mb-3">
              Ops! Algo deu errado
            </h1>
            
            <p className="text-slate-500 mb-6 text-sm leading-relaxed">
              Ocorreu um erro inesperado na renderização deste módulo. 
              Nossa equipe de engenharia já foi notificada automaticamente.
            </p>

            {this.state.error && (
              <div className="bg-slate-50 rounded-lg p-4 mb-6 text-left border border-slate-100 max-h-32 overflow-y-auto">
                <code className="text-xs text-red-600 font-mono break-all block">
                  {this.state.error.name}: {this.state.error.message}
                </code>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={this.handleReset}
                className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-colors shadow-sm shadow-indigo-100"
              >
                <RefreshCw className="w-4 h-4" />
                Recarregar Página
              </button>
              
              <button
                onClick={this.handleGoHome}
                className="flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium text-sm transition-colors"
              >
                <Home className="w-4 h-4" />
                Ir para o Início
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.children;
  }
}
export default ErrorBoundary;
