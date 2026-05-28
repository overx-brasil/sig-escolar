
-- Permissões granulares por perfil
CREATE TABLE public.role_permissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  role TEXT NOT NULL,
  module TEXT NOT NULL,
  can_view BOOLEAN DEFAULT false,
  can_create BOOLEAN DEFAULT false,
  can_edit BOOLEAN DEFAULT false,
  can_delete BOOLEAN DEFAULT false,
  can_export BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_role_module UNIQUE(role, module)
);

-- Permissões customizadas por usuário
CREATE TABLE public.user_permissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  module TEXT NOT NULL,
  can_view BOOLEAN DEFAULT false,
  can_create BOOLEAN DEFAULT false,
  can_edit BOOLEAN DEFAULT false,
  can_delete BOOLEAN DEFAULT false,
  can_export BOOLEAN DEFAULT false,
  granted_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_user_module UNIQUE(user_id, module)
);

-- Histórico de login
CREATE TABLE public.login_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id),
  login_at TIMESTAMPTZ DEFAULT now(),
  ip_address TEXT,
  user_agent TEXT,
  success BOOLEAN DEFAULT true,
  failure_reason TEXT
);

-- Convites pendentes
CREATE TABLE public.user_invitations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL,
  school_id UUID REFERENCES public.schools(id),
  invited_by UUID REFERENCES public.profiles(id),
  token TEXT UNIQUE NOT NULL,
  status TEXT DEFAULT 'Pendente',
  expires_at TIMESTAMPTZ DEFAULT (now() + INTERVAL '7 days'),
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Preferências do usuário
CREATE TABLE public.user_preferences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  theme TEXT DEFAULT 'claro',
  sidebar_collapsed BOOLEAN DEFAULT false,
  notifications_email BOOLEAN DEFAULT true,
  notifications_push BOOLEAN DEFAULT true,
  notifications_frequency BOOLEAN DEFAULT false,
  notifications_grades BOOLEAN DEFAULT false,
  notifications_announcements BOOLEAN DEFAULT true,
  language TEXT DEFAULT 'pt-BR',
  items_per_page INTEGER DEFAULT 20,
  default_school_id UUID REFERENCES public.schools(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- role_permissions: todos autenticados podem ver, secretaria gerencia
CREATE POLICY "Authenticated can view role_permissions" ON public.role_permissions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Secretaria can manage role_permissions" ON public.role_permissions FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'secretaria_educacao') WITH CHECK (get_user_role(auth.uid()) = 'secretaria_educacao');

-- user_permissions: ver próprias ou se admin
CREATE POLICY "Users can view own permissions" ON public.user_permissions FOR SELECT TO authenticated USING (user_id = auth.uid() OR get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));
CREATE POLICY "Admins can manage user_permissions" ON public.user_permissions FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor')) WITH CHECK (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

-- login_history: ver próprio ou se admin
CREATE POLICY "Users can view own login_history" ON public.login_history FOR SELECT TO authenticated USING (user_id = auth.uid() OR get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));
CREATE POLICY "Authenticated can insert login_history" ON public.login_history FOR INSERT TO authenticated WITH CHECK (true);

-- user_invitations: admins gerenciam
CREATE POLICY "Admins can manage invitations" ON public.user_invitations FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor')) WITH CHECK (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

-- user_preferences: próprio usuário ou admin
CREATE POLICY "Users can manage own preferences" ON public.user_preferences FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Admins can view all preferences" ON public.user_preferences FOR SELECT TO authenticated USING (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));
