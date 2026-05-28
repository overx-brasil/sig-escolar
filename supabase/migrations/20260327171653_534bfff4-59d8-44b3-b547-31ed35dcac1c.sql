
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS invoice_file_url TEXT;

INSERT INTO storage.buckets (id, name, public) VALUES ('invoice-files', 'invoice-files', false)
ON CONFLICT DO NOTHING;

CREATE POLICY "Auth users upload invoices" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'invoice-files');

CREATE POLICY "Auth users read invoices" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'invoice-files');

CREATE POLICY "Auth users delete invoices" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'invoice-files');
