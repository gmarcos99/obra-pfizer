-- Canalizaciones nuevas: tramos de caño Daisa 1", caño Daisa 2" o bandeja, dibujados sobre el plano

create table if not exists public.canalizaciones (
  id text primary key,
  tipo text not null check (tipo in ('c1','c2','ban')),
  zona text references public.zonas(id) on delete set null,
  traza jsonb not null default '[]'::jsonb check (jsonb_typeof(traza) = 'array'),
  metros numeric check (metros is null or metros >= 0),
  montaje text not null default '',
  desde text not null default '',
  hasta text not null default '',
  puntos text[] not null default '{}',
  etapas jsonb not null default '{}'::jsonb,
  bloq boolean not null default false,
  motivo text not null default '',
  nota text not null default '',
  orden int not null default 0,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.canalizaciones enable row level security;
revoke all on public.canalizaciones from anon;
grant select, insert, update, delete on public.canalizaciones to authenticated;

drop policy if exists canal_ver on public.canalizaciones;
create policy canal_ver on public.canalizaciones for select to authenticated using (public.puede_ver());
drop policy if exists canal_alta on public.canalizaciones;
create policy canal_alta on public.canalizaciones for insert to authenticated
  with check (public.puede_cargar() and created_by = auth.uid());
drop policy if exists canal_cargar on public.canalizaciones;
create policy canal_cargar on public.canalizaciones for update to authenticated
  using (public.puede_cargar()) with check (public.puede_cargar());
drop policy if exists canal_borrar on public.canalizaciones;
create policy canal_borrar on public.canalizaciones for delete to authenticated using (public.es_admin());

-- Mismas reglas que en los puntos: el bloqueo lleva motivo y solo un administrador desmarca etapas
create or replace function public.canal_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare k text;
begin
  if auth.uid() is null then return new; end if;
  if new.bloq and not old.bloq and coalesce(btrim(new.motivo), '') = '' then
    raise exception 'Cargá el motivo del bloqueo';
  end if;
  if public.mi_rol() <> 'admin' then
    if new.id <> old.id or new.created_by is distinct from old.created_by then
      raise exception 'Solo un administrador puede cambiar los datos del plano';
    end if;
    for k in select jsonb_object_keys(old.etapas) loop
      if (old.etapas->>k) = 'true' and coalesce(new.etapas->>k, 'false') <> 'true' then
        raise exception 'Solo un administrador puede desmarcar una etapa';
      end if;
    end loop;
  end if;
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.canal_guard() from public, anon, authenticated;
drop trigger if exists canal_guard on public.canalizaciones;
create trigger canal_guard before update on public.canalizaciones
  for each row execute function public.canal_guard();

-- Fotos y evidencia de bloqueo de cada tramo, en la misma tabla de archivos
alter table public.archivos alter column punto drop not null;
alter table public.archivos add column if not exists canal text references public.canalizaciones(id) on delete cascade;
alter table public.archivos drop constraint if exists archivos_dueno;
alter table public.archivos add constraint archivos_dueno check ((punto is null) <> (canal is null));

-- Escala de cada plano (metros por píxel de la imagen) para medir los recorridos
alter table public.zonas add column if not exists mpp numeric check (mpp is null or mpp > 0);
drop policy if exists zonas_admin on public.zonas;
create policy zonas_admin on public.zonas for update to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- Cambios en tiempo real
do $$ begin
  alter publication supabase_realtime add table public.canalizaciones;
exception when others then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.zonas;
exception when others then null; end $$;
