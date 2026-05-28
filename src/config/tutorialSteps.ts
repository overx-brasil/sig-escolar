/**
 * Tutorial Steps — SigEscolar v2.0 (React Joyride Format)
 *
 * Guia contextual para baixa maturidade digital.
 * Traduzimos conceitos complexos para benefícios diretos.
 */

export interface JoyrideStep {
  target: string;
  title: string;
  content: string;
  placement?: "top" | "bottom" | "left" | "right" | "center";
  disableBeacon?: boolean;
}

export function startTutorial(path?: string) {
  window.dispatchEvent(new CustomEvent("start-tutorial", { detail: { path } }));
}

export const tutorialStepsByPage: Record<string, JoyrideStep[]> = {

  // ╔════════════════════════════════════════════════════════════════════╗
  // ║  DASHBOARD — O Centro da Mente (Lei do Mentalismo)                 ║
  // ╚════════════════════════════════════════════════════════════════════╝
  "/": [
    {
      target: "[data-sidebar]",
      title: "Seu Painel Principal",
      content: "Aqui no menu lateral você encontra tudo que precisa. A tecnologia avançada trabalha sozinha para facilitar sua vida. Pense no que precisa, e clique aqui.",
      placement: "right",
    },
    {
      target: "[data-tour='notifications']",
      title: "Avisos Inteligentes",
      content: "Nossa Inteligência Artificial (Edu) avisa você apenas do que é realmente importante. Se um aluno faltar muito, você saberá na hora.",
      placement: "bottom",
    },
    {
      target: "[data-tour='theme-toggle']",
      title: "Claro e Escuro",
      content: "Ajuste as cores da tela para não cansar seus olhos. Um clique e tudo muda para ficar confortável para você.",
      placement: "bottom",
    },
  ],

  // ╔════════════════════════════════════════════════════════════════════╗
  // ║  GESTÃO ESCOLAR                                                    ║
  // ╚════════════════════════════════════════════════════════════════════╝
  "/escolas": [
    {
      target: "[data-tour='search-schools']",
      title: "Ache Qualquer Escola",
      content: "Não precisa decorar códigos difíceis. Digite apenas um pedaço do nome da escola e o sistema encontra num piscar de olhos.",
      placement: "bottom",
    },
  ],

  "/alunos": [
    {
      target: "[data-tour='search-students']",
      title: "Busca Rápida de Alunos",
      content: "Digite o nome do aluno ou da mãe. Nossa tecnologia junta todas as informações da rede para você não precisar procurar em papéis.",
      placement: "bottom",
    },
    {
      target: "[data-tour='btn-novo-aluno']",
      title: "Cadastrar sem Complicação",
      content: "O sistema preenche o endereço sozinho quando você digita o CEP. Menos digitação, menos chance de errar.",
      placement: "bottom",
    },
    {
      target: "[data-tour='btn-duplicates']",
      title: "Evitar Matrículas Duplas",
      content: "O sistema avisa se você tentar cadastrar alguém que já existe. Ele protege seu trabalho contra pequenos erros do dia a dia.",
      placement: "bottom",
    },
  ],

  "/turmas": [
    {
      target: "[data-tour='btn-nova-turma']",
      title: "Criar Turmas Facilmente",
      content: "Diga a série e o turno. O sistema já sabe quantas carteiras a sala tem e avisa se ficar lotado demais.",
      placement: "bottom",
    },
    {
      target: "[data-tour='btn-encerrar-periodo']",
      title: "Trancar o Bimestre",
      content: "Tudo flui no seu tempo certo. Ao encerrar o bimestre, as notas são gravadas com segurança máxima pós-quântica (ninguém pode alterar ou fraudar).",
      placement: "bottom",
    },
  ],

  // ╔════════════════════════════════════════════════════════════════════╗
  // ║  VIDA ACADÊMICA                                                    ║
  // ╚════════════════════════════════════════════════════════════════════╝
  "/frequencia": [
    {
      target: "[data-tour='select-turma']",
      title: "Diário de Classe Digital",
      content: "Esqueça o papel. Escolha a sua turma e o dia. É só clicar para dar presença ou falta. Simples assim.",
      placement: "bottom",
    },
    {
      target: "[data-tour='attendance-list']",
      title: "Atenção a quem precisa",
      content: "Se o bonequinho piscar ⚠️, seu aluno corre risco de abandonar a escola. A sabedoria do sistema te avisa quem precisa de carinho e atenção.",
      placement: "top",
    },
    {
      target: "[data-tour='btn-save-attendance']",
      title: "Salvar Chamada",
      content: "Uma vez salvo, a família fica sabendo se o aluno está na escola. Sua ação cria um ciclo de proteção para as crianças.",
      placement: "top",
    },
  ],

  "/notas": [
    {
      target: "[data-tour='grades-table']",
      title: "Lançar Notas Sem Fazer Contas",
      content: "Você digita apenas a nota que o aluno tirou. A nossa máquina super-inteligente faz todas as contas e médias sozinha, sem erros.",
      placement: "top",
    },
  ],

  // ╔════════════════════════════════════════════════════════════════════╗
  // ║  APOIO AO ALUNO                                                    ║
  // ╚════════════════════════════════════════════════════════════════════╝
  "/busca-ativa": [
    {
      target: "[data-tour='busca-ativa-list']",
      title: "Resgate de Alunos",
      content: "O sistema usa inteligência silenciosa para encontrar crianças que pararam de ir às aulas. Vamos trazê-las de volta para a luz do aprendizado.",
      placement: "top",
    },
  ],

  // ╔════════════════════════════════════════════════════════════════════╗
  // ║  TRANSPORTE                                                        ║
  // ╚════════════════════════════════════════════════════════════════════╝
  "/transporte": [
    {
      target: "[data-tour='route-map']",
      title: "Caminho Perfeito",
      content: "Nós usamos o que há de mais moderno no mundo (Cálculo Quântico). Para você, é apenas um mapa fácil de usar. Para o município, representa economia de 30% em combustível.",
      placement: "top",
    },
  ],

  // ╔════════════════════════════════════════════════════════════════════╗
  // ║  FINANCEIRO E GOVERNANÇA                                           ║
  // ╚════════════════════════════════════════════════════════════════════╝
  "/financeiro": [
    {
      target: "[data-tour='select-program']",
      title: "Dinheiro Público, Transparência Fácil",
      content: "Acompanhe tudo que é comprado com dinheiro do Governo. Nós ligamos o sistema diretamente aos Ministérios em Brasília (SICONFI).",
      placement: "bottom",
    },
  ],

  "/esg": [
    {
      target: "[data-tour='carbon-signature']",
      title: "Documentos Blindados",
      content: "Seus relatórios ganham um selo invisível que nem os computadores do futuro conseguem falsificar. Trabalhe com paz e segurança (Quip WOTS+).",
      placement: "top",
    },
  ],

  "/lgpd-compliance": [
    {
      target: "[data-tour='lgpd-dashboard']",
      title: "Lei da Colaboração",
      content: "Ao unirmos forças com o Governo e a indústria quântica, garantimos uma vantagem econômica e industrial duradoura para nossas escolas. O segredo do sucesso é a colaboração contínua para o bem de todos.",
      placement: "top",
    },
  ],
};
