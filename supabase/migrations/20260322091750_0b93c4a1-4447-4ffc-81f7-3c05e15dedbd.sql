
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT CASE 
    WHEN role = 'desenvolvedor' THEN 'secretaria_educacao'
    ELSE role 
  END
  FROM public.profiles WHERE id = _user_id LIMIT 1;
$function$;
