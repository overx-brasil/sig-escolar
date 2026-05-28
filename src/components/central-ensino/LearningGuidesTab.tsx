import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { GraduationCap, BookOpen, CheckSquare, Settings, Wallet, Heart, Bus, UtensilsCrossed, Library } from "lucide-react";

interface Guide {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  steps: string[];
  roles: string[];
}

const GUIDES: Guide[] = [
  {
    title: "Gerenciar Frequência dos Alunos",
    icon: CheckSquare,
    steps: [
      "Acesse o menu 'Frequência' na barra lateral",
      "Selecione a turma e a data desejada",
      "Marque presença, falta ou falta justificada para cada aluno",
      "Clique em 'Salvar Frequência' para registrar",
      "Verifique alertas de alunos com faltas consecutivas na Busca Ativa",
    ],
    roles: ["professor", "secretario_escolar", "diretor", "coordenador_pedagogico"],
  },
  {
    title: "Cadastrar Alunos com Deficiência (PcD)",
    icon: Heart,
    steps: [
      "Acesse 'Alunos' e selecione o aluno",
      "Na aba 'Dados Pessoais', marque 'Pessoa com Deficiência'",
      "Selecione as categorias de deficiência aplicáveis",
      "Acesse 'Educação Inclusiva' para criar o PEI (obrigatório em até 30 dias)",
      "Registre sessões de AEE no contraturno",
      "Acompanhe o progresso das metas do PEI trimestralmente",
    ],
    roles: ["secretario_escolar", "diretor", "coordenador_pedagogico", "professor"],
  },
  {
    title: "Controlar Estoque da Merenda",
    icon: UtensilsCrossed,
    steps: [
      "Acesse 'Estoque & Operação' no menu",
      "Registre entradas de alimentos com data de validade",
      "O sistema alertará quando itens estiverem abaixo do mínimo",
      "Registre saídas diárias conforme o cardápio",
      "Verifique o relatório mensal para prestação de contas PNAE",
    ],
    roles: ["nutricionista", "diretor", "secretaria_educacao"],
  },
  {
    title: "Gerenciar Rotas de Transporte",
    icon: Bus,
    steps: [
      "Acesse 'Transporte' no menu lateral",
      "Cadastre veículos com placa, modelo e capacidade",
      "Crie rotas com pontos de parada e horários",
      "Vincule alunos às rotas por endereço",
      "Monitore custos e quilometragem para relatórios PNATE",
    ],
    roles: ["coordenador_transporte", "diretor", "secretaria_educacao"],
  },
  {
    title: "Emitir Documentos Escolares",
    icon: BookOpen,
    steps: [
      "Acesse 'Documentos' no menu",
      "Selecione o tipo: Declaração, Histórico ou Boletim",
      "Escolha o aluno pelo nome ou turma",
      "Revise os dados no preview",
      "Clique em 'Gerar PDF' para download ou impressão",
    ],
    roles: ["secretario_escolar", "diretor"],
  },
  {
    title: "Configurar Usuários e Permissões",
    icon: Settings,
    steps: [
      "Acesse 'Gestão de Usuários'",
      "Clique em 'Novo Usuário' e preencha os dados",
      "Selecione o perfil (cargo) adequado",
      "Vincule à escola correspondente",
      "O usuário receberá e-mail com senha temporária",
    ],
    roles: ["secretaria_educacao", "desenvolvedor"],
  },
  {
    title: "Acompanhar Indicadores Financeiros",
    icon: Wallet,
    steps: [
      "Acesse 'Financeiro' para visão geral dos programas",
      "Use 'Painel FUNDEB' para acompanhar VAAF, VAAT e VAAR",
      "Verifique 'Recursos Federais' para PDDE e PNAE",
      "Acesse 'Potencial de Investimentos' para gaps e oportunidades",
      "Exporte relatórios para prestação de contas",
    ],
    roles: ["secretaria_educacao", "contador", "diretor"],
  },
  {
    title: "Gerenciar Acervo da Biblioteca",
    icon: Library,
    steps: [
      "Acesse 'Biblioteca' no menu",
      "Cadastre livros com ISBN, título, autor e quantidade",
      "Registre empréstimos vinculando ao aluno",
      "O sistema alerta sobre devoluções atrasadas automaticamente",
      "Verifique relatórios de leitura por turma",
    ],
    roles: ["bibliotecario", "diretor"],
  },
];

export function LearningGuidesTab() {
  const { profile } = useAuth();
  const userRole = profile?.role || "professor";

  const relevantGuides = GUIDES.filter((g) => g.roles.includes(userRole));
  const otherGuides = GUIDES.filter((g) => !g.roles.includes(userRole));

  return (
    <div className="space-y-6">
      {relevantGuides.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-primary" />
            Guias para o seu perfil
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            {relevantGuides.map((guide) => (
              <GuideCard key={guide.title} guide={guide} highlighted />
            ))}
          </div>
        </div>
      )}

      {otherGuides.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-3 text-muted-foreground">Outros guias</h3>
          <div className="grid gap-4 md:grid-cols-2">
            {otherGuides.map((guide) => (
              <GuideCard key={guide.title} guide={guide} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function GuideCard({ guide, highlighted }: { guide: Guide; highlighted?: boolean }) {
  const Icon = guide.icon;
  return (
    <Card className={highlighted ? "border-primary/30" : ""}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Icon className="h-4 w-4 text-primary" />
          {guide.title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="space-y-1.5">
          {guide.steps.map((step, i) => (
            <li key={i} className="text-xs text-muted-foreground flex gap-2">
              <Badge variant="outline" className="h-5 w-5 shrink-0 flex items-center justify-center text-[10px] rounded-full p-0">
                {i + 1}
              </Badge>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
