const STORAGE_BASE = "https://klacqncziyukwjzkscou.supabase.co/storage/v1/object/public/manual-screenshots";

export interface ManualScreenshot {
  url: string;
  alt: string;
  caption: string;
}

export interface ManualUsuarioSection {
  id: string;
  title: string;
  icon: string;
  moduleUrl?: string;
  items: {
    question: string;
    answer: string;
    screenshots?: ManualScreenshot[];
  }[];
}

export const manualUsuarioSections: ManualUsuarioSection[] = [
  {
    id: "primeiros-passos",
    title: "Primeiros Passos",
    icon: "🚀",
    items: [
      {
        question: "Como faço login no sistema?",
        answer:
          "Acesse a página de login, digite seu e-mail e senha fornecidos pela Secretaria de Educação. No primeiro acesso, o sistema pedirá que você troque a senha por uma nova, pessoal e segura.",
        screenshots: [
          {
            url: `${STORAGE_BASE}/login-anotado.jpg`,
            alt: "Tela de login do SIG Escolar com anotações",
            caption: "Tela de login — digite e-mail e senha para acessar o sistema",
          },
        ],
      },
      {
        question: "Esqueci minha senha, o que faço?",
        answer:
          'Na tela de login, clique em "Esqueci minha senha". Você receberá um e-mail com um link para criar uma nova senha. Verifique também a pasta de spam.',
      },
      {
        question: "Como navegar pelo sistema?",
        answer:
          "Use o menu lateral (sidebar) à esquerda para acessar os módulos. Em telas menores, toque no ícone de menu (☰) no canto superior. Cada módulo agrupa funcionalidades relacionadas.",
        screenshots: [
          {
            url: `${STORAGE_BASE}/dashboard-anotado.jpg`,
            alt: "Dashboard do SIG Escolar com anotações",
            caption: "Dashboard — menu lateral, cards de métricas e seletor de perfil",
          },
        ],
      },
      {
        question: "Como alterar meus dados de perfil?",
        answer:
          'Clique no seu nome no canto superior direito e selecione "Meu Perfil". Lá você pode alterar nome, telefone e foto.',
      },
      {
        question: "O que é o modal de LGPD que aparece no primeiro login?",
        answer:
          "É o termo de consentimento exigido pela Lei Geral de Proteção de Dados. Você precisa aceitar para usar o sistema. Seus dados são protegidos conforme a legislação.",
      },
    ],
  },
  {
    id: "gestao-escolar",
    title: "Gestão Escolar",
    icon: "🏫",
    moduleUrl: "/escolas",
    items: [
      {
        question: "Como cadastrar uma nova escola?",
        answer:
          'Acesse o módulo "Escolas" e clique em "Nova Escola". Preencha os dados obrigatórios: nome, código INEP, endereço, telefone e tipo de ensino. Após salvar, a escola estará disponível em todo o sistema.',
        screenshots: [
          {
            url: `${STORAGE_BASE}/escolas-anotado.jpg`,
            alt: "Tela de escolas com anotações",
            caption: "Listagem de escolas — busca, cadastro e exportação de dados",
          },
        ],
      },
      {
        question: "Como cadastrar alunos?",
        answer:
          'Acesse "Alunos" e clique em "Novo Aluno". Informe nome completo, data de nascimento, CPF (se tiver), escola e turma. Campos com asterisco (*) são obrigatórios.',
        screenshots: [
          {
            url: `${STORAGE_BASE}/alunos-anotado.jpg`,
            alt: "Tela de alunos com anotações",
            caption: "Listagem de alunos — filtro, cadastro e ações por aluno",
          },
        ],
      },
      {
        question: "Como cadastrar professores e servidores?",
        answer:
          'Em "Professores / Servidores", clique em "Novo Professor". Informe dados pessoais, formação, disciplinas e escola de lotação.',
      },
      {
        question: "Como criar e gerenciar turmas?",
        answer:
          'No módulo "Turmas", clique em "Nova Turma". Defina o nome (ex: 5º Ano A), série, turno e escola. Depois, vincule os alunos e professores à turma.',
      },
    ],
  },
  {
    id: "vida-academica",
    title: "Vida Acadêmica",
    icon: "📚",
    moduleUrl: "/matriculas",
    items: [
      {
        question: "Como realizar uma matrícula?",
        answer:
          'Em "Matrículas", clique em "Nova Matrícula". Selecione o aluno, a escola, a turma e o ano letivo. O sistema verificará automaticamente se há vaga disponível.',
        screenshots: [
          {
            url: `${STORAGE_BASE}/matriculas-anotado.jpg`,
            alt: "Tela de matrículas com anotações",
            caption: "Matrículas — abas de nova matrícula, transferências e vagas",
          },
        ],
      },
      {
        question: "Como registrar a frequência dos alunos?",
        answer:
          'Acesse "Frequência", selecione a turma e a data. Marque a presença de cada aluno (presente, falta ou justificado). Clique em "Salvar Frequência" ao final.',
        screenshots: [
          {
            url: `${STORAGE_BASE}/frequencia-anotado.jpg`,
            alt: "Tela de frequência com anotações",
            caption: "Frequência — selecione turma, data e marque presença/falta",
          },
        ],
      },
      {
        question: "Como lançar notas?",
        answer:
          'Em "Notas", selecione a turma, disciplina e período avaliativo. Digite a nota de cada aluno no campo correspondente. As notas são salvas automaticamente.',
        screenshots: [
          {
            url: `${STORAGE_BASE}/notas-anotado.jpg`,
            alt: "Tela de notas com anotações",
            caption: "Notas — lançamento por bimestre com média automática",
          },
        ],
      },
      {
        question: "Como gerar boletins?",
        answer:
          'Na aba "Boletim" dentro de Notas, selecione o aluno ou a turma. Clique em "Gerar PDF" para baixar o boletim com notas e frequência consolidadas.',
      },
      {
        question: "Como gerar documentos (declarações, históricos)?",
        answer:
          'No módulo "Documentos", selecione o tipo de documento e o aluno. Clique em "Gerar". O documento é criado em PDF com código de verificação único.',
      },
    ],
  },
  {
    id: "alimentacao-transporte",
    title: "Alimentação e Transporte",
    icon: "🍽️",
    moduleUrl: "/merenda",
    items: [
      {
        question: "Como controlar o estoque de merenda?",
        answer:
          'Em "Estoque & Operação", cadastre os itens recebidos com quantidade, validade e fornecedor. O sistema alerta automaticamente quando itens estão próximos do vencimento ou com estoque baixo.',
        screenshots: [
          {
            url: `${STORAGE_BASE}/merenda-anotado.jpg`,
            alt: "Tela de merenda escolar com anotações",
            caption: "Merenda Escolar — cardápio semanal e informações nutricionais",
          },
        ],
      },
      {
        question: "Como planejar cardápios?",
        answer:
          'Em "Cardápio & Fichas", crie cardápios semanais ou mensais. Vincule receitas e o sistema calcula automaticamente os nutrientes e verifica conformidade com o PNAE.',
      },
      {
        question: "Como gerenciar rotas de transporte escolar?",
        answer:
          'No módulo "Transporte", cadastre veículos, motoristas e rotas. Vincule os alunos às rotas. O sistema exibe o mapa com os pontos de parada e calcula distâncias.',
        screenshots: [
          {
            url: `${STORAGE_BASE}/transporte-anotado.jpg`,
            alt: "Tela de transporte escolar com anotações",
            caption: "Transporte — mapa de rotas, lista de rotas e veículos",
          },
        ],
      },
    ],
  },
  {
    id: "financeiro",
    title: "Financeiro e FUNDEB",
    icon: "💰",
    moduleUrl: "/financeiro",
    items: [
      {
        question: "Como acompanhar a execução orçamentária?",
        answer:
          'No módulo "Financeiro", visualize os programas orçamentários (PDDE, PNAE, PNATE, etc.) com valores previstos e executados. Os gráficos mostram o percentual de execução.',
        screenshots: [
          {
            url: `${STORAGE_BASE}/financeiro-anotado.jpg`,
            alt: "Dashboard financeiro com anotações",
            caption: "Financeiro — orçamento, execução e distribuição por categoria",
          },
        ],
      },
      {
        question: "Como registrar despesas?",
        answer:
          'Na aba "Despesas", clique em "Nova Despesa". Informe o programa, fornecedor, valor, data e anexe a nota fiscal. O sistema valida automaticamente se há saldo disponível.',
      },
      {
        question: "Como acompanhar o FUNDEB?",
        answer:
          'Acesse o módulo "Painel FUNDEB" para ver indicadores de cumprimento legal: mínimo de 70% em pessoal do magistério, VAAR, e comparativo com metas.',
      },
      {
        question: "Como gerar relatórios financeiros?",
        answer:
          'Na aba de relatórios do Financeiro, selecione o período e o tipo de relatório. Exporte em CSV (planilha) ou PDF (documento formatado).',
      },
    ],
  },
  {
    id: "comunicacao",
    title: "Comunicação",
    icon: "📢",
    moduleUrl: "/comunicados",
    items: [
      {
        question: "Como enviar comunicados?",
        answer:
          'Em "Comunicados", clique em "Novo Comunicado". Selecione os destinatários (por escola, turma ou todos), escreva o texto e envie. Os pais recebem a notificação no portal.',
      },
      {
        question: "Como funciona a Busca Ativa?",
        answer:
          'O módulo "Busca Ativa" identifica automaticamente alunos com faltas consecutivas. Crie casos de acompanhamento, registre visitas e ações até a resolução (retorno do aluno ou transferência).',
      },
      {
        question: "Como ver as notificações do sistema?",
        answer:
          "Clique no ícone de sino (🔔) no canto superior. As notificações incluem alertas de estoque, faltas excessivas, documentos pendentes e prazos.",
      },
    ],
  },
  {
    id: "relatorios",
    title: "Relatórios e Metas",
    icon: "📊",
    moduleUrl: "/relatorios",
    items: [
      {
        question: "Quais relatórios estão disponíveis?",
        answer:
          "O sistema oferece relatórios de: matrículas, frequência, notas, professores e alunos. Cada relatório pode ser filtrado por escola, período e turma, e exportado em CSV ou PDF.",
        screenshots: [
          {
            url: `${STORAGE_BASE}/relatorios-anotado.jpg`,
            alt: "Tela de relatórios com anotações",
            caption: "Relatórios — tipos de relatório com exportação CSV e PDF",
          },
        ],
      },
      {
        question: "O que é o Índice de Qualidade?",
        answer:
          "É um indicador composto que considera frequência, notas, evasão e infraestrutura de cada escola. Varia de 0 a 100 e permite comparar o desempenho entre escolas da rede.",
      },
      {
        question: "Como definir e acompanhar metas?",
        answer:
          'Em "Metas", crie metas por escola ou para a rede. Defina o indicador (ex: frequência > 90%), o prazo e acompanhe o progresso no gráfico de evolução.',
      },
      {
        question: "Como comparar escolas?",
        answer:
          'Na seção de relatórios, use "Comparação entre Escolas" para visualizar lado a lado indicadores de frequência, notas e matrículas de diferentes unidades.',
      },
    ],
  },
  {
    id: "configuracoes",
    title: "Configurações",
    icon: "⚙️",
    moduleUrl: "/configuracoes",
    items: [
      {
        question: "Como configurar as fórmulas de avaliação?",
        answer:
          'Em "Configurações" > "Avaliação", defina os períodos avaliativos (bimestral, trimestral), pesos das notas e fórmula de cálculo da média final.',
        screenshots: [
          {
            url: `${STORAGE_BASE}/configuracoes-anotado.jpg`,
            alt: "Tela de configurações com anotações",
            caption: "Configurações — perfil, permissões, alertas, LGPD e integrações",
          },
        ],
      },
      {
        question: "Como gerenciar alertas do sistema?",
        answer:
          'Na aba "Alertas", defina os limites para notificações automáticas: quantidade de faltas consecutivas, estoque mínimo de merenda, prazo de contratos, etc.',
      },
      {
        question: "Como gerenciar usuários e permissões?",
        answer:
          'Em "Usuários", crie contas para novos servidores, defina o perfil (diretor, professor, nutricionista, etc.) e a escola de lotação. Cada perfil já vem com permissões padrão que podem ser ajustadas.',
      },
    ],
  },
  {
    id: "faq",
    title: "Perguntas Frequentes",
    icon: "❓",
    items: [
      {
        question: "O sistema funciona no celular?",
        answer:
          "Sim! O SIG Escolar é responsivo e funciona em smartphones, tablets e computadores. Recomendamos usar navegadores atualizados (Chrome, Firefox, Edge ou Safari).",
      },
      {
        question: "Meus dados estão seguros?",
        answer:
          "Sim. O sistema segue a LGPD (Lei Geral de Proteção de Dados). Os dados são criptografados, o acesso é controlado por perfis e todas as ações são registradas em log de auditoria.",
      },
      {
        question: "Posso exportar dados para planilha?",
        answer:
          'Sim! Todas as tabelas possuem o botão "Exportar CSV" que gera um arquivo compatível com Excel, Google Sheets e LibreOffice.',
      },
      {
        question: "O que fazer se o sistema estiver lento?",
        answer:
          "Verifique sua conexão com a internet. Tente atualizar a página (F5). Se o problema persistir, entre em contato com o suporte técnico da Secretaria.",
      },
      {
        question: "Como reportar um erro ou sugerir melhoria?",
        answer:
          "Use o botão do Assistente Edu (IA) no canto inferior para tirar dúvidas. Para erros técnicos, entre em contato com a equipe de suporte ou o coordenador de TI da Secretaria.",
      },
      {
        question: "Posso acessar o sistema de casa?",
        answer:
          "Sim, o sistema é 100% online. Basta acessar o endereço fornecido pela Secretaria de Educação usando qualquer navegador com internet.",
      },
    ],
  },
];
