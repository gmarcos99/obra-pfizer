-- Archivos privados (fotos, certificados y planos) y tiempo real
insert into storage.buckets (id, name, public, file_size_limit)
values ('obra', 'obra', false, 20971520)
on conflict (id) do nothing;

drop policy if exists obra_ver on storage.objects;
create policy obra_ver on storage.objects for select to authenticated
  using (bucket_id = 'obra' and public.puede_ver());
drop policy if exists obra_subir on storage.objects;
create policy obra_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'obra' and (
    ((storage.foldername(name))[1] = 'puntos' and public.puede_cargar())
    or ((storage.foldername(name))[1] = 'planos' and public.es_admin())));
drop policy if exists obra_actualizar on storage.objects;
create policy obra_actualizar on storage.objects for update to authenticated
  using (bucket_id = 'obra' and public.es_admin()) with check (bucket_id = 'obra' and public.es_admin());
drop policy if exists obra_borrar on storage.objects;
create policy obra_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'obra' and public.es_admin());

do $$ begin
  alter publication supabase_realtime add table public.puntos, public.archivos, public.descargas, public.partes, public.preguntas, public.config, public.perfiles;
exception when others then null; end $$;
