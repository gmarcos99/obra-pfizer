-- Alcance de cada punto: nueva (del pliego), adicional (fuera del pliego), recambio (a demanda), alarma o switch
alter table public.puntos add column if not exists alcance text not null default 'nueva';
alter table public.puntos drop constraint if exists puntos_alcance_check;
alter table public.puntos add constraint puntos_alcance_check check (alcance in ('nueva','adicional','recambio','alarma','nodo'));
-- Para el inventario de lo desmontado en los recambios
alter table public.puntos add column if not exists retirado text not null default '';

update public.puntos set alcance = 'nodo' where tipo = 'N';
update public.puntos set alcance = 'alarma' where tipo = 'A';

-- En los puntos agregados (recambios, adicionales, alarmas) se puede cargar ubicación, zona y nodo;
-- el alcance solo lo cambia un administrador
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
       or new.x is distinct from old.x or new.y is distinct from old.y or new.extra <> old.extra
       or new.orden <> old.orden or new.alcance <> old.alcance
       or (not old.extra and (new.area <> old.area or new.zona is distinct from old.zona or new.nodo <> old.nodo)) then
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
