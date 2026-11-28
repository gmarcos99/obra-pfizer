-- Evidencia de bloqueos (fotos y videos) y motivo obligatorio al bloquear
alter table public.archivos drop constraint if exists archivos_clase_check;
alter table public.archivos add constraint archivos_clase_check check (clase in ('foto','cert','bloqueo'));

-- Videos: hasta 50 MB por archivo (el máximo del plan gratuito)
update storage.buckets set file_size_limit = 52428800 where id = 'obra';

create or replace function public.puntos_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare k text;
begin
  if auth.uid() is null then return new; end if;
  if new.bloq and not old.bloq and coalesce(btrim(new.motivo), '') = '' then
    raise exception 'Cargá el motivo del bloqueo';
  end if;
  if public.mi_rol() <> 'admin' then
    if new.id <> old.id or new.tipo <> old.tipo or new.nodo <> old.nodo or new.conf <> old.conf
       or new.sector <> old.sector or new.zona is distinct from old.zona or new.x is distinct from old.x
       or new.y is distinct from old.y or new.extra <> old.extra or new.orden <> old.orden
       or (new.area <> old.area and not old.extra) then
      raise exception 'Solo un administrador puede cambiar los datos del plano';
    end if;
    for k in select jsonb_object_keys(old.etapas) loop
      if (old.etapas->>k) = 'true' and coalesce(new.etapas->>k, 'false') <> 'true' then
        raise exception 'Solo un administrador puede desmarcar una etapa';
      end if;
    end loop;
    if old.ubic is not null and new.ubic is distinct from old.ubic then
      raise exception 'Solo un administrador puede cambiar la foto de ubicación final';
    end if;
  end if;
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.puntos_guard() from public, anon, authenticated;
