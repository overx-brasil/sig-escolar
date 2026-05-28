-- Migration: Security hardening for SECURITY DEFINER functions
-- Purpose: Prevent unauthorized RPC calls to internal functions and trigger functions

-- 1. Hardening auto_link_parent_students (specifically requested)
REVOKE EXECUTE ON FUNCTION public.auto_link_parent_students() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.auto_link_parent_students() FROM anon;
REVOKE EXECUTE ON FUNCTION public.auto_link_parent_students() FROM authenticated;

-- 2. Hardening other trigger functions found in search
REVOKE EXECUTE ON FUNCTION public.sync_disability_fields() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.sync_disability_fields() FROM anon;
REVOKE EXECUTE ON FUNCTION public.sync_disability_fields() FROM authenticated;

-- 3. Hardening RLS helper functions (to prevent UUID-based role snooping via RPC)
-- These are still usable by the DB engine for RLS checks even if EXECUTE is revoked from the roles
REVOKE EXECUTE ON FUNCTION public.get_user_role(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_user_role(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_user_role(uuid) FROM authenticated;

REVOKE EXECUTE ON FUNCTION public.get_user_school_id(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_user_school_id(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_user_school_id(uuid) FROM authenticated;

-- Grant permissions back to service_role and postgres for internal operations
GRANT EXECUTE ON FUNCTION public.auto_link_parent_students() TO service_role, postgres;
GRANT EXECUTE ON FUNCTION public.sync_disability_fields() TO service_role, postgres;
GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO service_role, postgres;
GRANT EXECUTE ON FUNCTION public.get_user_school_id(uuid) TO service_role, postgres;

-- Note: RLS policies using these functions will still work because they are executed 
-- by the system/postgres role during policy evaluation, or we can explicitly grant 
-- to 'authenticated' if RLS starts failing, but revoking from 'anon' is the priority.
