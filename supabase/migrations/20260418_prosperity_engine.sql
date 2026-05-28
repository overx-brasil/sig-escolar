-- Migration: Prosperity Data Engine & Credential Vault
-- Description: Creates tables for tracking synchronization logs and storing encrypted API credentials.

-- 1. Table for Synchronization Logs
CREATE TABLE IF NOT EXISTS public.prosperity_sync_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    module_name TEXT NOT NULL, -- SICONFI, SETE, CAF, PNCP, etc.
    status TEXT NOT NULL, -- SUCCESS, ERROR, DISCREPANCY
    external_data JSONB,
    local_data JSONB,
    message TEXT,
    resolved BOOLEAN DEFAULT FALSE,
    resolution_notes TEXT
);

-- 2. Table for Credential Vault (Storing API Tokens)
-- Note: In a production environment, these should be stored in Supabase Vault or encrypted at rest.
-- For this implementation, we use a dedicated table with restricted RLS.
CREATE TABLE IF NOT EXISTS public.credential_vault (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    service_name TEXT UNIQUE NOT NULL, -- 'SERPRO', 'GOVBR', 'SICONFI_API', etc.
    api_key TEXT NOT NULL,
    environment TEXT DEFAULT 'production', -- 'sandbox', 'production'
    is_active BOOLEAN DEFAULT TRUE,
    metadata JSONB DEFAULT '{}'::jsonb
);

-- 3. Enable RLS
ALTER TABLE public.prosperity_sync_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credential_vault ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies (Restricted to Admins)
-- Assuming 'service_role' or 'admin' role exists or we use metadata based check
CREATE POLICY "Super Admins can manage sync logs"
ON public.prosperity_sync_log
FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role' OR (auth.jwt() -> 'user_metadata' ->> 'is_admin')::boolean = true);

CREATE POLICY "Super Admins can manage credentials"
ON public.credential_vault
FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role' OR (auth.jwt() -> 'user_metadata' ->> 'is_admin')::boolean = true);

-- 5. Trigger for updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at
BEFORE UPDATE ON public.credential_vault
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();
