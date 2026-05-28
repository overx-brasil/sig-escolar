export interface TechnicalLaw {
  number: number;
  title: string;
  patron: string;
  patronColor: string;
  description: string;
  code: string;
}

export interface TribunalItem {
  id: string;
  label: string;
  section: "security" | "quality" | "tests";
}

export const TECHNICAL_LAWS: TechnicalLaw[] = [
  {
    number: 1,
    title: "Nenhum dado chega sem validação em runtime",
    patron: "Hejlsberg",
    patronColor: "bg-blue-600",
    description:
      "Todo input externo — formulários, query params, payloads de API — é validado com Zod antes de tocar qualquer lógica de negócio. TypeScript protege em compilação; Zod protege em execução.",
    code: `// validators.ts — schema obrigatório
import { z } from "zod";

export const studentSchema = z.object({
  full_name: z.string().min(3, "Nome deve ter ao menos 3 caracteres"),
  cpf: z.string().regex(/^\\d{11}$/, "CPF deve ter 11 dígitos"),
  birth_date: z.string().datetime(),
  school_id: z.string().uuid(),
});

// No componente:
const parsed = studentSchema.safeParse(formData);
if (!parsed.success) {
  toast.error(parsed.error.issues[0].message);
  return;
}`,
  },
  {
    number: 2,
    title: "Toda Edge Function tem tracing ou não existe",
    patron: "Hopper",
    patronColor: "bg-emerald-600",
    description:
      "Nenhuma Edge Function é deployada sem logging estruturado de entrada, saída e erro. Se falhar em silêncio, é como se nunca tivesse existido.",
    code: `// Edge Function padrão
Deno.serve(async (req) => {
  const start = performance.now();
  console.log("[START]", req.method, new URL(req.url).pathname);

  try {
    const result = await processRequest(req);
    console.log("[OK]", { ms: performance.now() - start });
    return new Response(JSON.stringify(result), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[FAIL]", { error: err.message, ms: performance.now() - start });
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
});`,
  },
  {
    number: 3,
    title: "Toda migração é reversível ou é cancelada",
    patron: "Torvalds",
    patronColor: "bg-orange-600",
    description:
      "Migrações SQL devem ser idempotentes (IF NOT EXISTS, IF EXISTS). Nunca DROP em produção. Cada ALTER deve ter um caminho de rollback documentado.",
    code: `-- Migração segura
ALTER TABLE students
  ADD COLUMN IF NOT EXISTS disability_type TEXT;

-- Rollback documentado (não executar automaticamente):
-- ALTER TABLE students DROP COLUMN IF EXISTS disability_type;

-- NUNCA fazer:
-- DROP TABLE students;
-- ALTER TABLE students RENAME TO students_old;`,
  },
  {
    number: 4,
    title: "Sequential scan em tabela grande é bug, não warning",
    patron: "Knuth",
    patronColor: "bg-red-600",
    description:
      "Tabelas com mais de 10k registros devem ter índices para todas as colunas usadas em WHERE, JOIN e ORDER BY. Seq scan detectado = issue P1.",
    code: `-- Índices obrigatórios para tabelas grandes
CREATE INDEX IF NOT EXISTS idx_attendance_student_date
  ON attendance(student_id, date);

CREATE INDEX IF NOT EXISTS idx_grades_class_subject
  ON grades(class_id, subject_id);

-- Verificar plano de execução:
EXPLAIN ANALYZE
  SELECT * FROM attendance
  WHERE student_id = $1 AND date >= $2;
-- Se aparecer "Seq Scan" → criar índice imediatamente`,
  },
  {
    number: 5,
    title: "Dados de crianças têm soberania declarada",
    patron: "Stallman",
    patronColor: "bg-purple-600",
    description:
      "Dados de menores (LGPD Art. 14 + ECA) exigem consentimento parental, anonimização em relatórios públicos, e nunca são enviados para APIs externas sem mascaramento.",
    code: `// Verificação de permissão para dados sensíveis
const canViewSensitiveData = usePermissions([
  "secretaria_educacao",
  "diretor",
  "coordenador_pedagogico",
]);

// Mascaramento de CPF
const maskCpf = (cpf: string) =>
  \`***.\${cpf.slice(3, 6)}.\${cpf.slice(6, 9)}-**\`;

// RLS obrigatória
CREATE POLICY "sensitive_data_access"
  ON students FOR SELECT
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'secretaria_educacao')
    OR school_id IN (
      SELECT school_id FROM profiles WHERE id = auth.uid()
    )
  );`,
  },
  {
    number: 6,
    title: "O sistema expõe o que consome",
    patron: "Cerf + Berners-Lee",
    patronColor: "bg-cyan-600",
    description:
      "Todo consumo de recursos (tokens IA, chamadas de API, storage) é rastreado e exibido no painel do desenvolvedor. Transparência total de custos operacionais.",
    code: `// Log de uso de IA
await supabase.from("ai_agent_usage_log").insert({
  user_id: userId,
  user_role: role,
  question,
  tokens_input: usage.prompt_tokens,
  tokens_output: usage.completion_tokens,
  response_time_ms: elapsed,
  data_tables_accessed: tablesUsed,
});

// Dashboard em /admin-dev mostra:
// - Tokens consumidos por período
// - Custo estimado por modelo
// - Top usuários por consumo`,
  },
  {
    number: 7,
    title: "Teste cobre intenção de negócio, não linhas",
    patron: "Dijkstra",
    patronColor: "bg-amber-600",
    description:
      "Testes verificam comportamento esperado do negócio: 'aluno com 5 faltas consecutivas gera alerta', não 'função retorna true'. Coverage de linhas é métrica de vaidade.",
    code: `// Teste de intenção de negócio
describe("Busca Ativa", () => {
  it("gera caso quando aluno atinge 5 faltas consecutivas", () => {
    const absences = generateConsecutiveAbsences(5);
    const shouldOpen = checkDropoutRisk(absences);
    expect(shouldOpen).toBe(true);
    expect(shouldOpen.riskLevel).toBe("high");
  });

  it("NÃO gera caso para 4 faltas intercaladas", () => {
    const absences = generateIntercalatedAbsences(4);
    const shouldOpen = checkDropoutRisk(absences);
    expect(shouldOpen).toBe(false);
  });
});`,
  },
];

export const TRIBUNAL_ITEMS: TribunalItem[] = [
  { id: "rls", label: "Todas as tabelas novas têm RLS ativado", section: "security" },
  { id: "secrets", label: "Nenhuma API key exposta no frontend", section: "security" },
  { id: "lgpd", label: "Dados sensíveis mascarados conforme perfil", section: "security" },
  { id: "validation", label: "Inputs validados com Zod no frontend e constraints no banco", section: "quality" },
  { id: "audit", label: "Operações CRUD logadas via auditLog", section: "quality" },
  { id: "migration", label: "Migrações usam IF NOT EXISTS e são reversíveis", section: "quality" },
  { id: "e2e", label: "Testes E2E cobrem o fluxo principal", section: "tests" },
  { id: "unit", label: "Funções de negócio têm testes unitários", section: "tests" },
  { id: "edge", label: "Edge Functions testadas com curl antes do deploy", section: "tests" },
];

export const SECTION_LABELS: Record<TribunalItem["section"], string> = {
  security: "🔒 Segurança",
  quality: "⚙️ Qualidade",
  tests: "🧪 Testes",
};

export const MASTER_PROMPT = `# SIG Escolar — Prompt Mestre v1.0

Você é um engenheiro sênior especializado no SIG Escolar.
Este sistema gerencia a educação pública municipal brasileira.

## Princípios invioláveis

1. **Validação runtime** — Todo input externo passa por Zod antes da lógica.
2. **Tracing obrigatório** — Edge Functions logam entrada, saída e erro.
3. **Migrações reversíveis** — IF NOT EXISTS, nunca DROP em produção.
4. **Performance** — Seq scan em tabela >10k registros = bug P1.
5. **Soberania de dados** — LGPD Art.14 + ECA para dados de menores.
6. **Transparência** — Todo consumo de recurso é rastreado e exibido.
7. **Testes de negócio** — Cobrir intenção, não linhas.

## Stack

- React 18 + TypeScript strict
- Vite 5 + Tailwind CSS + shadcn/ui
- Supabase (PostgreSQL + Auth + Edge Functions + Storage)
- TanStack Query para estado server-side
- Recharts para gráficos
- Lucide React para ícones

## Convenções

- Código em inglês, interface em português BR
- Componentes: PascalCase | Funções: camelCase | SQL: snake_case
- Cores: primária #1B4F72, sucesso #1DB954, destaque #C9952B
- Datas: DD/MM/AAAA na UI, ISO no banco
- CPF mascarado para perfis sem permissão

## Regras de ouro

- NUNCA apague tabelas existentes
- NUNCA exponha chaves de API no frontend
- SEMPRE use RLS em tabelas novas
- SEMPRE valide no frontend E no backend
- SEMPRE logue operações CRUD via auditLog
- SEMPRE peça confirmação para exclusões
- SEMPRE teste antes de avançar

## Perfis do sistema

secretaria_educacao, diretor, coordenador_pedagogico, professor,
secretario_escolar, nutricionista, monitor, contador,
bibliotecario, responsavel, presidente_cae, conselheiro_fundeb,
coordenador_transporte, desenvolvedor

## Checklist pre-deploy

□ RLS em todas as tabelas novas
□ Nenhuma API key no frontend
□ Dados sensíveis mascarados
□ Inputs validados (Zod + SQL constraints)
□ CRUD logado via auditLog
□ Migrações com IF NOT EXISTS
□ Testes E2E do fluxo principal
□ Funções de negócio com testes unitários
□ Edge Functions testadas com curl`;
