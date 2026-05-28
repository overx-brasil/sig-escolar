ALTER TABLE public.profiles DROP CONSTRAINT profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role = ANY (ARRAY[
  'secretaria_educacao'::text, 'diretor'::text, 'secretario_escolar'::text,
  'professor'::text, 'monitor'::text, 'pai_responsavel'::text,
  'contador'::text, 'bibliotecario'::text,
  'coordenador_pedagogico'::text, 'nutricionista'::text, 'coordenador_transporte'::text
]));