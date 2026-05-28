
-- 1. Add vault_secret_id column
ALTER TABLE public.gov_api_config ADD COLUMN IF NOT EXISTS vault_secret_id uuid;

-- 2. Function to upsert secret into Vault
CREATE OR REPLACE FUNCTION public.upsert_gov_api_secret(
  p_api_config_id uuid,
  p_client_secret text
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_secret_id uuid;
  v_existing_vault_id uuid;
  v_api_name text;
BEGIN
  SELECT api_name, vault_secret_id INTO v_api_name, v_existing_vault_id
  FROM public.gov_api_config WHERE id = p_api_config_id;

  IF v_existing_vault_id IS NOT NULL THEN
    DELETE FROM vault.secrets WHERE id = v_existing_vault_id;
  END IF;

  INSERT INTO vault.secrets (secret, name, description)
  VALUES (p_client_secret, 'gov_api_' || v_api_name, 'OAuth secret for ' || v_api_name)
  RETURNING id INTO v_secret_id;

  UPDATE public.gov_api_config
  SET vault_secret_id = v_secret_id, client_secret = NULL
  WHERE id = p_api_config_id;
END;
$$;

-- 3. Function to read decrypted secret (for Edge Functions via service_role)
CREATE OR REPLACE FUNCTION public.get_gov_api_secret(p_api_name text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT ds.decrypted_secret
  FROM public.gov_api_config gac
  JOIN vault.decrypted_secrets ds ON ds.id = gac.vault_secret_id
  WHERE gac.api_name = p_api_name;
$$;
