-- Alarmas y dispositivos cargados a mano, con ubicación tocando el plano

-- Qué equipo es (sensor PIR, contacto magnético, lector de tarjetas…)
alter table public.puntos add column if not exists equipo text not null default '';

-- Nuevo alcance: dispositivo
alter table public.puntos drop constraint if exists puntos_alcance_check;
alter table public.puntos add constraint puntos_alcance_check
  check (alcance in ('nueva','adicional','recambio','alarma','dispositivo','nodo'));

-- La posición en el plano se guarda en porcentaje del ancho y alto de la imagen
alter table public.puntos drop constraint if exists puntos_xy_check;
alter table public.puntos add constraint puntos_xy_check
  check ((x is null or x between 0 and 100) and (y is null or y between 0 and 100));

-- En los puntos agregados (alarmas, dispositivos, recambios, adicionales) el instalador
-- puede cargar ubicación, equipo, nodo y la posición en el plano.
-- En los puntos del plano original eso lo cambia solo un administrador.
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
       or new.extra <> old.extra or new.orden <> old.orden or new.alcance <> old.alcance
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
