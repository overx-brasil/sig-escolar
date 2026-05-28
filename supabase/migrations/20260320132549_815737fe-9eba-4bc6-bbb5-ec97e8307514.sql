CREATE TABLE public.landing_page_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_key text UNIQUE NOT NULL,
  sections jsonb DEFAULT '[{"id":"hero","type":"hero","visible":true,"order":0},{"id":"info_cards","type":"info_cards","visible":true,"order":1},{"id":"how_it_works","type":"timeline","visible":true,"order":2},{"id":"motivational","type":"banner","visible":true,"order":3},{"id":"footer","type":"footer","visible":true,"order":4}]'::jsonb,
  hero_title text DEFAULT 'Pré-Matrícula Online 2026',
  hero_subtitle text DEFAULT 'Garanta a vaga do seu filho na rede municipal de ensino',
  hero_description text DEFAULT 'O processo é rápido, seguro e 100% gratuito.',
  hero_gradient_start text DEFAULT '#1B4F72',
  hero_gradient_end text DEFAULT '#27AE60',
  hero_image_url text,
  motivational_text text DEFAULT 'Toda criança merece uma educação de qualidade.',
  motivational_subtext text DEFAULT 'Estamos aqui para acolher o seu filho.',
  footer_text text DEFAULT 'Secretaria Municipal de Educação',
  info_cards jsonb DEFAULT '[]'::jsonb,
  timeline_steps jsonb DEFAULT '[]'::jsonb,
  updated_by uuid,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.landing_page_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view landing config" ON public.landing_page_config FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Secretaria can manage landing config" ON public.landing_page_config FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor')) WITH CHECK (get_user_role(auth.uid()) IN ('secretaria_educacao', 'diretor'));

INSERT INTO public.landing_page_config (page_key, info_cards, timeline_steps) VALUES ('pre_enrollment', '[{"title":"Documentos","icon":"FileText","color":"#27AE60","bg":"#E8F8F0","lines":["Certidão de Nascimento","CPF do responsável","Comprovante de residência","Cartão de vacinação"]},{"title":"Período","icon":"CalendarDays","color":"#F39C12","bg":"#FEF5E7","lines":["Inscrições abertas durante todo o ano, sujeito à disponibilidade de vagas."]},{"title":"Dúvidas?","icon":"Phone","color":"#2E86C1","bg":"#EBF5FB","lines":["Secretaria de Educação","(88) 3614-0000","Seg a Sex — 8h às 14h"]},{"title":"100% Gratuito","icon":"Heart","color":"#E74C8C","bg":"#FDEDF3","lines":["Processo totalmente online e sem custo para os pais."]}]'::jsonb, '[{"number":"1","text":"Preencha o formulário com os dados do aluno e do responsável","color":"#27AE60"},{"number":"2","text":"Receba um protocolo exclusivo para acompanhamento","color":"#F39C12"},{"number":"3","text":"Acompanhe o status e aguarde a convocação da escola","color":"#2E86C1"}]'::jsonb);