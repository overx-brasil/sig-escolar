export interface Step {
  target: string;
  content: string;
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'center';
}

export const TOUR_STEPS: Record<string, Step[]> = {
  professor: [
    { target: '#sidebar-turmas', content: 'Aqui você acessa suas turmas e alunos.' },
    { target: '#sidebar-frequencia', content: 'Faça a chamada diária de forma rápida aqui.' },
    { target: '#sidebar-notas', content: 'Lance as notas e acompanhe o desempenho da turma.' },
    { target: '#edu-chat-button', content: 'Dúvidas? Pergunte ao Edu, seu assistente de IA.' },
  ],
  diretor: [
    { target: '#dashboard-kpis', content: 'Visão geral da sua escola em tempo real.' },
    { target: '#sidebar-escolas', content: 'Gerencie os dados institucionais aqui.' },
    { target: '#sidebar-alertas', content: 'Fique atento aos alertas críticos da rede.' },
  ],
  secretaria_educacao: [
    { target: '#dashboard-rede', content: 'Monitoramento completo de toda a rede municipal.' },
    { target: '#sidebar-financeiro', content: 'Acompanhe repasses e investimentos em educação.' },
    { target: '#sidebar-indicadores', content: 'Analise o IDEB e outros indicadores oficiais.' },
  ],
  pai_responsavel: [
    { target: '#filhos-cards', content: 'Acompanhe o progresso de cada um de seus filhos.' },
    { target: '#sidebar-boletim', content: 'Veja as notas e o desempenho escolar.' },
    { target: '#sidebar-merenda', content: 'Confira o cardápio da semana.' },
  ],
};
