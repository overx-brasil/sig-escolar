import { useLocation, Link } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";

const routeLabels: Record<string, string> = {
  "": "Início",
  escolas: "Escolas",
  alunos: "Alunos",
  professores: "Professores",
  turmas: "Turmas",
  matriculas: "Matrículas",
  frequencia: "Frequência",
  notas: "Notas e Avaliações",
  relatorios: "Relatórios",
  financeiro: "Financeiro",
  merenda: "Estoque & Operação",
  transporte: "Transporte",
  biblioteca: "Biblioteca",
  materiais: "Materiais e Mídias",
  comunicados: "Comunicados",
  vagas: "Gestão de Vagas",
  "busca-ativa": "Busca Ativa",
  configuracoes: "Configurações",
  auditoria: "Auditoria",
  documentos: "Documentos",
  planejamento: "Planejamento",
  calendario: "Calendário",
  cardapio: "Cardápio & Fichas",
};

export function Breadcrumbs() {
  const location = useLocation();
  const segments = location.pathname.split("/").filter(Boolean);

  if (segments.length === 0) return null;

  return (
    <nav className="flex items-center gap-1 mb-8 animate-in fade-in slide-in-from-left-4 duration-500">
      <Link 
        to="/" 
        className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/40 dark:bg-white/5 border border-black/5 dark:border-white/5 text-muted-foreground hover:text-primary hover:bg-white dark:hover:bg-white/10 transition-all shadow-sm group active:scale-90"
      >
        <Home className="h-4 w-4 transition-transform group-hover:scale-110" />
      </Link>
      
      {segments.map((seg, i) => {
        const path = "/" + segments.slice(0, i + 1).join("/");
        const label = routeLabels[seg] || seg;
        const isLast = i === segments.length - 1;
        
        return (
          <div key={path} className="flex items-center gap-1">
            <div className="flex items-center justify-center w-6 text-muted-foreground/30">
              <ChevronRight className="h-4 w-4" />
            </div>
            {isLast ? (
              <div className="px-5 h-10 flex items-center bg-slate-950 text-white rounded-xl text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-black/10 transition-all border border-white/10">
                {label}
              </div>
            ) : (
              <Link 
                to={path} 
                className="px-5 h-10 flex items-center bg-white/40 dark:bg-white/5 border border-black/5 dark:border-white/5 text-muted-foreground hover:text-primary hover:bg-white dark:hover:bg-white/10 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all shadow-sm active:scale-95"
              >
                {label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
