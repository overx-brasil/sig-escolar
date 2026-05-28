-- Add missing modules to role_permissions for all roles that currently have hardcoded access

-- calendario
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export)
SELECT r.role, 'calendario', true, 
  CASE WHEN r.role IN ('diretor','secretario_escolar','secretaria_educacao') THEN true ELSE false END,
  CASE WHEN r.role IN ('diretor','secretario_escolar','secretaria_educacao') THEN true ELSE false END,
  CASE WHEN r.role IN ('diretor','secretario_escolar','secretaria_educacao') THEN true ELSE false END,
  true
FROM (VALUES ('secretaria_educacao'),('diretor'),('secretario_escolar'),('professor'),('coordenador_pedagogico'),('nutricionista'),('coordenador_transporte'),('monitor'),('contador'),('bibliotecario'),('pais')) AS r(role)
WHERE NOT EXISTS (SELECT 1 FROM role_permissions WHERE role = r.role AND module = 'calendario');

-- cardapio
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export)
SELECT r.role, 'cardapio', true,
  CASE WHEN r.role IN ('diretor','secretario_escolar','secretaria_educacao','nutricionista') THEN true ELSE false END,
  CASE WHEN r.role IN ('diretor','secretario_escolar','secretaria_educacao','nutricionista') THEN true ELSE false END,
  CASE WHEN r.role IN ('diretor','secretario_escolar','secretaria_educacao','nutricionista') THEN true ELSE false END,
  true
FROM (VALUES ('secretaria_educacao'),('diretor'),('secretario_escolar'),('professor'),('coordenador_pedagogico'),('nutricionista'),('coordenador_transporte'),('monitor'),('contador'),('bibliotecario'),('pais')) AS r(role)
WHERE NOT EXISTS (SELECT 1 FROM role_permissions WHERE role = r.role AND module = 'cardapio');

-- metas
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export)
SELECT r.role, 'metas', true,
  CASE WHEN r.role IN ('secretaria_educacao','diretor') THEN true ELSE false END,
  CASE WHEN r.role IN ('secretaria_educacao','diretor') THEN true ELSE false END,
  CASE WHEN r.role IN ('secretaria_educacao','diretor') THEN true ELSE false END,
  true
FROM (VALUES ('secretaria_educacao'),('diretor'),('secretario_escolar'),('professor'),('coordenador_pedagogico'),('nutricionista'),('coordenador_transporte'),('monitor'),('contador'),('bibliotecario'),('pais')) AS r(role)
WHERE NOT EXISTS (SELECT 1 FROM role_permissions WHERE role = r.role AND module = 'metas');

-- planejamento
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export)
SELECT r.role, 'planejamento', true,
  CASE WHEN r.role IN ('professor','diretor','secretario_escolar','secretaria_educacao','coordenador_pedagogico') THEN true ELSE false END,
  CASE WHEN r.role IN ('professor','diretor','secretario_escolar','secretaria_educacao','coordenador_pedagogico') THEN true ELSE false END,
  CASE WHEN r.role IN ('professor','diretor','secretario_escolar','secretaria_educacao','coordenador_pedagogico') THEN true ELSE false END,
  true
FROM (VALUES ('secretaria_educacao'),('diretor'),('secretario_escolar'),('professor'),('coordenador_pedagogico'),('nutricionista'),('coordenador_transporte'),('monitor'),('contador'),('bibliotecario'),('pais')) AS r(role)
WHERE NOT EXISTS (SELECT 1 FROM role_permissions WHERE role = r.role AND module = 'planejamento');

-- aulas_remotas
INSERT INTO role_permissions (role, module, can_view, can_create, can_edit, can_delete, can_export)
SELECT r.role, 'aulas_remotas', true,
  CASE WHEN r.role IN ('professor','diretor','secretaria_educacao') THEN true ELSE false END,
  CASE WHEN r.role IN ('professor','diretor','secretaria_educacao') THEN true ELSE false END,
  CASE WHEN r.role IN ('professor','diretor','secretaria_educacao') THEN true ELSE false END,
  true
FROM (VALUES ('secretaria_educacao'),('diretor'),('secretario_escolar'),('professor'),('coordenador_pedagogico'),('nutricionista'),('coordenador_transporte'),('monitor'),('contador'),('bibliotecario'),('pais')) AS r(role)
WHERE NOT EXISTS (SELECT 1 FROM role_permissions WHERE role = r.role AND module = 'aulas_remotas');