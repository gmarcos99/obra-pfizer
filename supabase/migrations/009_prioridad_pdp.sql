-- Prioridad PDP: puntos dentro de las nubes PDP del plano, que se hacen primero

alter table public.puntos add column if not exists pdp boolean not null default false;

-- La prioridad es dato del plano: solo un administrador la cambia
create or replace function public.puntos_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare k text;
begin
  if auth.uid() is null then return new; end if;
  if new.bloq and not old.bloq and coalesce(btrim(new.motivo), '') = '' then
    raise exception 'Cargá el motivo del bloqueo';
  end if;
  if public.mi_rol() <> 'admin' then
    if new.id <> old.id or new.tipo <> old.tipo or new.conf <> old.conf or new.sector <> old.sector
       or new.extra <> old.extra or new.orden <> old.orden or new.alcance <> old.alcance or new.pdp <> old.pdp
       or (not old.extra and (new.area <> old.area or new.zona is distinct from old.zona
           or new.nodo <> old.nodo or new.x is distinct from old.x or new.y is distinct from old.y
           or new.equipo <> old.equipo)) then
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
