-- Las funciones de rol solo las usan usuarios con sesión; los triggers no se llaman desde la API
revoke execute on function public.mi_rol(), public.puede_ver(), public.puede_cargar(), public.es_admin() from public, anon;
grant execute on function public.mi_rol(), public.puede_ver(), public.puede_cargar(), public.es_admin() to authenticated;
revoke execute on function public.nuevo_usuario(), public.puntos_alta(), public.puntos_guard() from public, anon, authenticated;
revoke execute on function public.hay_admin() from public;
grant execute on function public.hay_admin() to anon, authenticated;
