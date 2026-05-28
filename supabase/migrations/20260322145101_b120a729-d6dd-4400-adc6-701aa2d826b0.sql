
-- Complete role_permissions for all roles
-- All 24 modules: alunos, auditoria, aulas_remotas, biblioteca, busca_ativa, calendario, cardapio, comunicados, configuracoes, documentos, escolas, financeiro, frequencia, matriculas, merenda, metas, notas, planejamento, professores, relatorios, transporte, turmas, usuarios, vagas

-- Remove duplicate 'pais' role (should be pai_responsavel)
DELETE FROM role_permissions WHERE role = 'pais';

-- BIBLIOTECARIO: view biblioteca, empréstimos. View-only for most.
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('bibliotecario', 'biblioteca', true, true, true, true, true),
('bibliotecario', 'alunos', true, false, false, false, false),
('bibliotecario', 'turmas', true, false, false, false, false),
('bibliotecario', 'comunicados', true, false, false, false, false),
('bibliotecario', 'frequencia', true, false, false, false, false),
('bibliotecario', 'notas', true, false, false, false, false),
('bibliotecario', 'matriculas', true, false, false, false, false),
('bibliotecario', 'documentos', true, false, false, false, false),
('bibliotecario', 'relatorios', true, false, false, false, true),
('bibliotecario', 'busca_ativa', true, false, false, false, false),
('bibliotecario', 'merenda', false, false, false, false, false),
('bibliotecario', 'transporte', false, false, false, false, false),
('bibliotecario', 'financeiro', false, false, false, false, false),
('bibliotecario', 'professores', true, false, false, false, false),
('bibliotecario', 'escolas', true, false, false, false, false),
('bibliotecario', 'usuarios', false, false, false, false, false),
('bibliotecario', 'configuracoes', false, false, false, false, false),
('bibliotecario', 'auditoria', false, false, false, false, false),
('bibliotecario', 'vagas', false, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- CONTADOR: view financeiro, relatorios
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('contador', 'financeiro', true, true, true, false, true),
('contador', 'relatorios', true, false, false, false, true),
('contador', 'alunos', true, false, false, false, false),
('contador', 'turmas', true, false, false, false, false),
('contador', 'comunicados', true, false, false, false, false),
('contador', 'frequencia', true, false, false, false, false),
('contador', 'notas', false, false, false, false, false),
('contador', 'matriculas', true, false, false, false, false),
('contador', 'documentos', true, false, false, false, true),
('contador', 'busca_ativa', false, false, false, false, false),
('contador', 'merenda', true, false, false, false, true),
('contador', 'transporte', true, false, false, false, true),
('contador', 'biblioteca', false, false, false, false, false),
('contador', 'professores', true, false, false, false, false),
('contador', 'escolas', true, false, false, false, false),
('contador', 'usuarios', false, false, false, false, false),
('contador', 'configuracoes', false, false, false, false, false),
('contador', 'auditoria', true, false, false, false, true),
('contador', 'vagas', false, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- COORDENADOR_PEDAGOGICO: manage pedagogy related
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('coordenador_pedagogico', 'alunos', true, false, true, false, true),
('coordenador_pedagogico', 'turmas', true, false, true, false, true),
('coordenador_pedagogico', 'comunicados', true, true, true, false, true),
('coordenador_pedagogico', 'frequencia', true, true, true, false, true),
('coordenador_pedagogico', 'notas', true, true, true, false, true),
('coordenador_pedagogico', 'matriculas', true, false, false, false, true),
('coordenador_pedagogico', 'documentos', true, false, false, false, true),
('coordenador_pedagogico', 'busca_ativa', true, true, true, false, true),
('coordenador_pedagogico', 'merenda', true, false, false, false, false),
('coordenador_pedagogico', 'transporte', true, false, false, false, false),
('coordenador_pedagogico', 'biblioteca', true, false, false, false, false),
('coordenador_pedagogico', 'professores', true, false, true, false, true),
('coordenador_pedagogico', 'escolas', true, false, false, false, false),
('coordenador_pedagogico', 'financeiro', false, false, false, false, false),
('coordenador_pedagogico', 'usuarios', false, false, false, false, false),
('coordenador_pedagogico', 'configuracoes', false, false, false, false, false),
('coordenador_pedagogico', 'auditoria', false, false, false, false, false),
('coordenador_pedagogico', 'relatorios', true, false, false, false, true),
('coordenador_pedagogico', 'vagas', true, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- COORDENADOR_TRANSPORTE: manage transporte
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('coordenador_transporte', 'transporte', true, true, true, true, true),
('coordenador_transporte', 'alunos', true, false, false, false, false),
('coordenador_transporte', 'turmas', true, false, false, false, false),
('coordenador_transporte', 'comunicados', true, false, false, false, false),
('coordenador_transporte', 'frequencia', true, false, false, false, false),
('coordenador_transporte', 'notas', false, false, false, false, false),
('coordenador_transporte', 'matriculas', true, false, false, false, false),
('coordenador_transporte', 'documentos', true, false, false, false, false),
('coordenador_transporte', 'busca_ativa', false, false, false, false, false),
('coordenador_transporte', 'merenda', false, false, false, false, false),
('coordenador_transporte', 'biblioteca', false, false, false, false, false),
('coordenador_transporte', 'professores', false, false, false, false, false),
('coordenador_transporte', 'escolas', true, false, false, false, false),
('coordenador_transporte', 'financeiro', false, false, false, false, false),
('coordenador_transporte', 'usuarios', false, false, false, false, false),
('coordenador_transporte', 'configuracoes', false, false, false, false, false),
('coordenador_transporte', 'auditoria', false, false, false, false, false),
('coordenador_transporte', 'relatorios', true, false, false, false, true),
('coordenador_transporte', 'vagas', false, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- MONITOR: view-only for most
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('monitor', 'alunos', true, false, false, false, false),
('monitor', 'turmas', true, false, false, false, false),
('monitor', 'comunicados', true, false, false, false, false),
('monitor', 'frequencia', true, true, true, false, false),
('monitor', 'notas', true, false, false, false, false),
('monitor', 'matriculas', true, false, false, false, false),
('monitor', 'documentos', false, false, false, false, false),
('monitor', 'busca_ativa', true, false, false, false, false),
('monitor', 'merenda', true, true, false, false, false),
('monitor', 'transporte', true, false, false, false, false),
('monitor', 'biblioteca', true, false, false, false, false),
('monitor', 'professores', false, false, false, false, false),
('monitor', 'escolas', true, false, false, false, false),
('monitor', 'financeiro', false, false, false, false, false),
('monitor', 'usuarios', false, false, false, false, false),
('monitor', 'configuracoes', false, false, false, false, false),
('monitor', 'auditoria', false, false, false, false, false),
('monitor', 'relatorios', false, false, false, false, false),
('monitor', 'vagas', false, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- NUTRICIONISTA: manage merenda, cardapio
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('nutricionista', 'merenda', true, true, true, true, true),
('nutricionista', 'alunos', true, false, false, false, false),
('nutricionista', 'turmas', true, false, false, false, false),
('nutricionista', 'comunicados', true, false, false, false, false),
('nutricionista', 'frequencia', true, false, false, false, false),
('nutricionista', 'notas', false, false, false, false, false),
('nutricionista', 'matriculas', false, false, false, false, false),
('nutricionista', 'documentos', false, false, false, false, false),
('nutricionista', 'busca_ativa', false, false, false, false, false),
('nutricionista', 'transporte', false, false, false, false, false),
('nutricionista', 'biblioteca', false, false, false, false, false),
('nutricionista', 'professores', false, false, false, false, false),
('nutricionista', 'escolas', true, false, false, false, false),
('nutricionista', 'financeiro', false, false, false, false, false),
('nutricionista', 'usuarios', false, false, false, false, false),
('nutricionista', 'configuracoes', false, false, false, false, false),
('nutricionista', 'auditoria', false, false, false, false, false),
('nutricionista', 'relatorios', true, false, false, false, true),
('nutricionista', 'vagas', false, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- PAI_RESPONSAVEL: view-only for child data
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('pai_responsavel', 'alunos', true, false, false, false, false),
('pai_responsavel', 'turmas', true, false, false, false, false),
('pai_responsavel', 'calendario', true, false, false, false, false),
('pai_responsavel', 'cardapio', true, false, false, false, false),
('pai_responsavel', 'matriculas', true, false, false, false, false),
('pai_responsavel', 'documentos', true, false, false, false, false),
('pai_responsavel', 'busca_ativa', false, false, false, false, false),
('pai_responsavel', 'merenda', false, false, false, false, false),
('pai_responsavel', 'transporte', true, false, false, false, false),
('pai_responsavel', 'biblioteca', true, false, false, false, false),
('pai_responsavel', 'professores', false, false, false, false, false),
('pai_responsavel', 'escolas', true, false, false, false, false),
('pai_responsavel', 'financeiro', false, false, false, false, false),
('pai_responsavel', 'usuarios', false, false, false, false, false),
('pai_responsavel', 'configuracoes', false, false, false, false, false),
('pai_responsavel', 'auditoria', false, false, false, false, false),
('pai_responsavel', 'relatorios', false, false, false, false, false),
('pai_responsavel', 'vagas', true, false, false, false, false),
('pai_responsavel', 'aulas_remotas', true, false, false, false, false),
('pai_responsavel', 'planejamento', false, false, false, false, false),
('pai_responsavel', 'metas', false, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- PROFESSOR: manage own pedagogy
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('professor', 'biblioteca', true, false, false, false, false),
('professor', 'busca_ativa', true, true, false, false, false),
('professor', 'documentos', true, false, false, false, false),
('professor', 'escolas', true, false, false, false, false),
('professor', 'financeiro', false, false, false, false, false),
('professor', 'matriculas', true, false, false, false, false),
('professor', 'merenda', true, false, false, false, false),
('professor', 'professores', true, false, false, false, false),
('professor', 'relatorios', true, false, false, false, true),
('professor', 'transporte', true, false, false, false, false),
('professor', 'usuarios', false, false, false, false, false),
('professor', 'configuracoes', false, false, false, false, false),
('professor', 'auditoria', false, false, false, false, false),
('professor', 'vagas', false, false, false, false, false)
ON CONFLICT (role, module) DO NOTHING;

-- SECRETARIO_ESCOLAR: manage school-level data
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export) VALUES
('secretario_escolar', 'biblioteca', true, true, true, false, true),
('secretario_escolar', 'busca_ativa', true, true, true, false, true),
('secretario_escolar', 'merenda', true, true, true, false, true),
('secretario_escolar', 'transporte', true, false, false, false, true),
('secretario_escolar', 'professores', true, false, true, false, true),
('secretario_escolar', 'escolas', true, false, false, false, true),
('secretario_escolar', 'financeiro', true, false, false, false, true),
('secretario_escolar', 'usuarios', true, true, true, false, false),
('secretario_escolar', 'configuracoes', false, false, false, false, false),
('secretario_escolar', 'auditoria', false, false, false, false, false),
('secretario_escolar', 'relatorios', true, false, false, false, true),
('secretario_escolar', 'notas', true, true, true, false, true)
ON CONFLICT (role, module) DO NOTHING;

-- Add desenvolvedor with same permissions as secretaria_educacao
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export)
SELECT 'desenvolvedor', module, can_view, can_create, can_edit, can_delete, can_export
FROM role_permissions WHERE role = 'secretaria_educacao'
ON CONFLICT (role, module) DO NOTHING;
