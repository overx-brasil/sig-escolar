
-- Migration 4: ai_generated_reports + outsourced_kitchens + kitchen_meal_deliveries
CREATE TABLE IF NOT EXISTS public.ai_generated_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id),
  school_id UUID REFERENCES public.schools(id),
  report_type TEXT NOT NULL CHECK (report_type IN (
    'parecer_descritivo_bimestral','relatorio_desenvolvimento_pcd','parecer_aee',
    'relatorio_adaptacao_curricular','laudo_encaminhamento_saude','relatorio_busca_ativa',
    'parecer_conselho_classe','relatorio_socioemocional','relatorio_altas_habilidades'
  )),
  input_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  ai_draft TEXT NOT NULL DEFAULT '',
  human_edited_text TEXT,
  edited_by UUID,
  edited_at TIMESTAMPTZ,
  status TEXT DEFAULT 'rascunho' CHECK (status IN ('rascunho','revisado','aprovado','exportado')),
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  pdf_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ai_generated_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read ai_generated_reports" ON public.ai_generated_reports FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert ai_generated_reports" ON public.ai_generated_reports FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update ai_generated_reports" ON public.ai_generated_reports FOR UPDATE TO authenticated USING (true);

CREATE TABLE IF NOT EXISTS public.outsourced_kitchens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_name TEXT NOT NULL,
  cnpj TEXT,
  contact_name TEXT,
  contact_phone TEXT,
  contact_email TEXT,
  contract_number TEXT,
  contract_start DATE,
  contract_end DATE,
  contract_value_monthly DECIMAL(10,2),
  meals_per_day INTEGER,
  serves_schools UUID[],
  has_sustainability_certification BOOLEAN DEFAULT false,
  certification_details TEXT,
  waste_management_policy TEXT,
  uses_local_suppliers BOOLEAN DEFAULT false,
  local_supplier_percentage DECIMAL DEFAULT 0,
  uses_organic BOOLEAN DEFAULT false,
  organic_percentage DECIMAL DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.outsourced_kitchens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read outsourced_kitchens" ON public.outsourced_kitchens FOR SELECT TO authenticated USING (true);
CREATE POLICY "Master can manage outsourced_kitchens" ON public.outsourced_kitchens FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) IN ('secretaria_educacao','nutricionista'));

CREATE TABLE IF NOT EXISTS public.kitchen_meal_deliveries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  kitchen_id UUID REFERENCES public.outsourced_kitchens(id),
  school_id UUID REFERENCES public.schools(id),
  delivery_date DATE NOT NULL DEFAULT CURRENT_DATE,
  meal_type TEXT CHECK (meal_type IN ('Desjejum','Lanche Manhã','Almoço','Lanche Tarde','Jantar')),
  meals_ordered INTEGER NOT NULL DEFAULT 0,
  meals_delivered INTEGER NOT NULL DEFAULT 0,
  meals_consumed INTEGER,
  meals_wasted INTEGER DEFAULT 0,
  temperature_check BOOLEAN DEFAULT true,
  packaging_quality TEXT CHECK (packaging_quality IN ('Adequada','Parcial','Inadequada')),
  taste_rating INTEGER CHECK (taste_rating BETWEEN 1 AND 5),
  observations TEXT,
  delivery_distance_km DECIMAL,
  delivery_vehicle_type TEXT CHECK (delivery_vehicle_type IN ('Carro','Van','Caminhão','Moto','Bicicleta')),
  delivery_co2_kg DECIMAL,
  waste_co2_kg DECIMAL,
  packaging_type TEXT CHECK (packaging_type IN ('Descartável plástico','Descartável biodegradável','Retornável','Marmita inox')),
  packaging_co2_kg DECIMAL,
  total_co2_kg DECIMAL,
  registered_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.kitchen_meal_deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read kitchen_meal_deliveries" ON public.kitchen_meal_deliveries FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert kitchen_meal_deliveries" ON public.kitchen_meal_deliveries FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update kitchen_meal_deliveries" ON public.kitchen_meal_deliveries FOR UPDATE TO authenticated USING (true);

-- Storage bucket for medical reports
INSERT INTO storage.buckets (id, name, public) VALUES ('medical-reports', 'medical-reports', false) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated can upload medical reports" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'medical-reports');
CREATE POLICY "Authenticated can read medical reports" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'medical-reports');
