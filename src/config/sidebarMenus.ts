import { 
  LayoutDashboard, School, GraduationCap, UserCheck, Users, 
  ClipboardCheck, CalendarCheck, FileText, PenTool, BookOpen, 
  Heart, Brain, Search, Sparkles, UtensilsCrossed, Apple, Bus, 
  BookMarked, Shirt, Landmark, DollarSign, Wallet, FileSignature, 
  BarChart3, Target, Megaphone, Banknote, Shield, Lock, Scale, 
  Leaf, Bell, Calendar, FileOutput, BarChart, Settings, Monitor,
  Building2, CreditCard, Code, Database, Activity, TestTube,
  MapPin, HelpCircle, Package, Truck, Globe, LucideIcon
} from "lucide-react";

export interface MenuItem {
  icon: LucideIcon;
  label: string;
  path: string;
  isNew?: boolean;
  badge?: number;
}

export interface MenuGroup {
  group: string;
  items: MenuItem[];
}

export const SIDEBAR_MENUS: Record<string, MenuGroup[]> = {
  super_master: [
    // Anulando Super Admin temporariamente: Copiando menu da Secretaria
    { group: "Painel", items: [
      { icon: LayoutDashboard, label: "Painel Principal", path: "/" },
    ]},
    { group: "Pedagógico", items: [
      { icon: School, label: "Escolas", path: "/escolas" },
      { icon: GraduationCap, label: "Alunos", path: "/alunos" },
      { icon: UserCheck, label: "Professores", path: "/professores" },
      { icon: Users, label: "Turmas", path: "/turmas" },
      { icon: ClipboardCheck, label: "Matrículas", path: "/matriculas" },
      { icon: CalendarCheck, label: "Frequência", path: "/frequencia" },
      { icon: FileText, label: "Notas", path: "/notas" },
      { icon: Globe, label: "Mundos Virtuais (Spot)", path: "/spot-hub", isNew: true },
    ]},
    { group: "Gestão", items: [
      { icon: DollarSign, label: "Financeiro", path: "/financeiro" },
      { icon: Wallet, label: "FUNDEB", path: "/fundeb" },
      { icon: FileSignature, label: "Contratos", path: "/contratos" },
    ]},
  ],
  desenvolvedor: [
    // Anulando Super Admin temporariamente: Menu base da Secretaria + Dev
    { group: "Painel", items: [
      { icon: LayoutDashboard, label: "Painel Principal", path: "/" },
    ]},
    { group: "Pedagógico", items: [
      { icon: School, label: "Escolas", path: "/escolas" },
      { icon: GraduationCap, label: "Alunos", path: "/alunos" },
      { icon: UserCheck, label: "Professores", path: "/professores" },
      { icon: Users, label: "Turmas", path: "/turmas" },
    ]},
    { group: "Gestão", items: [
      { icon: Wallet, label: "FUNDEB", path: "/fundeb" },
      { icon: BarChart3, label: "Indicadores", path: "/indicadores-inep" },
      { icon: Banknote, label: "Recursos Federais", path: "/recursos-federais" },
    ]},
    { group: "Desenvolvimento", items: [
      { icon: Code, label: "Painel Dev", path: "/admin-dev" },
      { icon: Globe, label: "Mundos Virtuais (Spot)", path: "/spot-hub", isNew: true },
    ]},
    { group: "Monitoramento", items: [
      { icon: Activity, label: "Saúde do Sistema", path: "/api-monitor" },
      { icon: Shield, label: "Auditoria Global", path: "/super-admin/audit" },
    ]},
  ],
  consultor: [
    { group: "Painel", items: [
      { icon: LayoutDashboard, label: "Painel", path: "/" },
    ]},
  ],
  secretaria_educacao: [
    { group: "Painel", items: [
      { icon: LayoutDashboard, label: "Painel Principal", path: "/" },
    ]},
    { group: "Pedagógico", items: [
      { icon: School, label: "Escolas", path: "/escolas" },
      { icon: GraduationCap, label: "Alunos", path: "/alunos" },
      { icon: UserCheck, label: "Professores", path: "/professores" },
      { icon: Users, label: "Turmas", path: "/turmas" },
      { icon: ClipboardCheck, label: "Matrículas", path: "/matriculas" },
      { icon: CalendarCheck, label: "Frequência", path: "/frequencia" },
      { icon: FileText, label: "Notas", path: "/notas" },
      { icon: PenTool, label: "Avaliações", path: "/avaliacoes" },
      { icon: BookOpen, label: "Planejamento", path: "/planejamento" },
      { icon: Heart, label: "Inclusão", path: "/inclusao" },
      { icon: Brain, label: "Saúde Mental", path: "/saude-mental" },
      { icon: Search, label: "Busca Ativa", path: "/busca-ativa" },
      { icon: Sparkles, label: "Trilhas de Habilidades", path: "/ensino-digital/trilhas", isNew: true },
      { icon: Globe, label: "Mundos Virtuais (Spot)", path: "/spot-hub", isNew: true },
    ]},
    { group: "Operacional", items: [
      { icon: UtensilsCrossed, label: "Merenda", path: "/merenda" },
      { icon: Apple, label: "Cardápio", path: "/cardapio" },
      { icon: Bus, label: "Transporte", path: "/transporte" },
      { icon: BookMarked, label: "Biblioteca", path: "/biblioteca" },
      { icon: Shirt, label: "Fardamento", path: "/fardamento" },
      { icon: Landmark, label: "Patrimônio", path: "/patrimonio" },
    ]},
    { group: "Gestão", items: [
      { icon: DollarSign, label: "Financeiro", path: "/financeiro" },
      { icon: Wallet, label: "FUNDEB", path: "/fundeb" },
      { icon: FileSignature, label: "Contratos", path: "/contratos" },
      { icon: BarChart3, label: "Indicadores", path: "/indicadores-inep" },
      { icon: Target, label: "PME / PNE", path: "/pme-pne" },
      { icon: Megaphone, label: "Audiência Pública", path: "/audiencia-publica" },
      { icon: Banknote, label: "Recursos Federais", path: "/recursos-federais" },
      { icon: BarChart, label: "IEG-M", path: "/ieg-m" },
    ]},
    { group: "Compliance", items: [
      { icon: Shield, label: "Auditoria", path: "/auditoria" },
      { icon: Lock, label: "LGPD", path: "/lgpd-compliance" },
      { icon: Scale, label: "ECA Digital", path: "/eca-digital" },
      { icon: Users, label: "Conselhos", path: "/conselhos" },
      { icon: Leaf, label: "ESG", path: "/esg" },
      { icon: ClipboardCheck, label: "Vistorias", path: "/vistorias" },
      { icon: UserCheck, label: "Estágio Probatório", path: "/estagio-probatorio" },
    ]},
    { group: "Comunicação", items: [
      { icon: Bell, label: "Comunicados", path: "/comunicados" },
      { icon: Calendar, label: "Calendário", path: "/calendario" },
      { icon: FileOutput, label: "Documentos", path: "/documentos" },
      { icon: BarChart, label: "Relatórios", path: "/relatorios" },
    ]},
    { group: "Configurações", items: [
      { icon: Users, label: "Usuários", path: "/usuarios" },
      { icon: Settings, label: "Configurações", path: "/configuracoes" },
      { icon: Monitor, label: "API Monitor", path: "/api-monitor" },
    ]},
  ],
  professor: [
    { group: "Minhas Aulas", items: [
      { icon: LayoutDashboard, label: "Meu Painel", path: "/" },
      { icon: Users, label: "Minhas Turmas", path: "/professor/turmas" },
      { icon: CalendarCheck, label: "Chamada", path: "/frequencia" },
      { icon: FileText, label: "Lançar Notas", path: "/notas" },
      { icon: BookOpen, label: "Planejamento", path: "/planejamento" },
    ]},
    { group: "Alunos", items: [
      { icon: Heart, label: "Inclusão", path: "/inclusao" },
      { icon: Search, label: "Busca Ativa", path: "/busca-ativa" },
      { icon: Sparkles, label: "Trilhas", path: "/ensino-digital/trilhas/gestao", isNew: true },
    ]},
    { group: "Comunicação", items: [
      { icon: Bell, label: "Comunicados", path: "/comunicados" },
      { icon: Calendar, label: "Calendário", path: "/calendario" },
    ]},
  ],
  pai_responsavel: [
    { group: "Acompanhamento", items: [
      { icon: LayoutDashboard, label: "Meus Filhos", path: "/responsavel/filhos" },
      { icon: FileText, label: "Boletim", path: "/responsavel/boletim" },
      { icon: CalendarCheck, label: "Frequência", path: "/responsavel/frequencia" },
      { icon: Apple, label: "Cardápio da Semana", path: "/responsavel/cardapio" },
      { icon: Bus, label: "Transporte", path: "/responsavel/transporte" },
      { icon: Bell, label: "Comunicados", path: "/responsavel/comunicados" },
      { icon: Sparkles, label: "Habilidades", path: "/responsavel/trilhas", isNew: true },
    ]},
  ],
  nutricionista: [
    { group: "Merenda", items: [
      { icon: LayoutDashboard, label: "Painel", path: "/" },
      { icon: UtensilsCrossed, label: "Merenda", path: "/merenda" },
      { icon: Apple, label: "Cardápio", path: "/cardapio" },
      { icon: Package, label: "Estoque e Validade", path: "/merenda/estoque-validade" },
      { icon: Truck, label: "Fornecedores", path: "/merenda/fornecedores" },
      { icon: FileText, label: "Relatórios", path: "/relatorios" },
      { icon: Bell, label: "Comunicados", path: "/comunicados" },
    ]},
  ],
  bibliotecario: [
    { group: "Biblioteca", items: [
      { icon: LayoutDashboard, label: "Painel", path: "/" },
      { icon: BookMarked, label: "Acervo", path: "/biblioteca" },
      { icon: FileText, label: "Empréstimos", path: "/biblioteca/emprestimos" },
      { icon: Bell, label: "Comunicados", path: "/comunicados" },
    ]},
  ],
};
