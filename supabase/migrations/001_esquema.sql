-- Obra CCTV: esquema, roles y seguridad
-- Roles de la app: admin (todo), inst (carga sin borrar), lect (solo mirar), pendiente (sin acceso)

create table if not exists public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null default '',
  email text,
  rol text not null default 'pendiente' check (rol in ('admin','inst','lect','pendiente')),
  creado timestamptz not null default now()
);

create or replace function public.mi_rol() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select rol from public.perfiles where id = auth.uid()), 'pendiente')
$$;
create or replace function public.puede_ver() returns boolean
language sql stable security definer set search_path = public as $$
  select public.mi_rol() in ('admin','inst','lect')
$$;
create or replace function public.puede_cargar() returns boolean
language sql stable security definer set search_path = public as $$
  select public.mi_rol() in ('admin','inst')
$$;
create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.mi_rol() = 'admin'
$$;
create or replace function public.hay_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where rol = 'admin')
$$;
grant execute on function public.hay_admin() to anon, authenticated;

-- Cada usuario nuevo de Auth recibe un perfil sin rol
create or replace function public.nuevo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, email, nombre)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'nombre', ''))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.nuevo_usuario();

create table if not exists public.zonas (
  id text primary key,
  nombre text not null,
  img text not null,
  w int not null,
  h int not null,
  orden int not null default 0
);

create table if not exists public.puntos (
  id text primary key,
  tipo text not null,
  nodo text not null,
  conf boolean not null default true,
  sector text not null,
  area text not null default '',
  zona text references public.zonas(id),
  x numeric,
  y numeric,
  orden int not null default 1000,
  extra boolean not null default false,
  etapas jsonb not null default '{}'::jsonb,
  bloq boolean not null default false,
  motivo text not null default '',
  metros numeric,
  altura numeric,
  nota text not null default '',
  ubic text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.archivos (
  id uuid primary key default gen_random_uuid(),
  punto text not null references public.puntos(id) on delete cascade,
  clase text not null check (clase in ('foto','cert')),
  path text not null unique,
  nombre text not null default '',
  size bigint,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.descargas (
  id uuid primary key default gen_random_uuid(),
  punto text not null references public.puntos(id) on delete cascade,
  fecha date not null default current_date,
  cuadrilla text not null default '',
  utp numeric, rj45 numeric, c1 numeric, c2 numeric, caj numeric, pat numeric,
  otros text not null default '',
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.partes (
  id uuid primary key default gen_random_uuid(),
  fecha date not null default current_date,
  gente text not null default '',
  trab text not null default '',
  nov text not null default '',
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.preguntas (
  n int primary key,
  texto text not null,
  hecho boolean not null default false,
  respuesta text not null default '',
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.config (
  k text primary key,
  v text
);

create index if not exists archivos_punto on public.archivos (punto);
create index if not exists descargas_punto on public.descargas (punto);

-- Un instalador no puede desmarcar etapas, cambiar la foto final ni tocar datos del plano
create or replace function public.puntos_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare k text;
begin
  if auth.uid() is null then return new; end if;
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
drop trigger if exists puntos_guard on public.puntos;
create trigger puntos_guard before update on public.puntos
for each row execute function public.puntos_guard();

create or replace function public.puntos_alta() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    new.extra := true;
    new.updated_by := auth.uid();
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists puntos_alta on public.puntos;
create trigger puntos_alta before insert on public.puntos
for each row execute function public.puntos_alta();

-- Seguridad por filas
alter table public.perfiles enable row level security;
alter table public.zonas enable row level security;
alter table public.puntos enable row level security;
alter table public.archivos enable row level security;
alter table public.descargas enable row level security;
alter table public.partes enable row level security;
alter table public.preguntas enable row level security;
alter table public.config enable row level security;

drop policy if exists perfiles_ver on public.perfiles;
create policy perfiles_ver on public.perfiles for select to authenticated using (id = auth.uid() or public.puede_ver());
drop policy if exists perfiles_admin on public.perfiles;
create policy perfiles_admin on public.perfiles for update to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists zonas_ver on public.zonas;
create policy zonas_ver on public.zonas for select to authenticated using (public.puede_ver());

drop policy if exists puntos_ver on public.puntos;
create policy puntos_ver on public.puntos for select to authenticated using (public.puede_ver());
drop policy if exists puntos_alta on public.puntos;
create policy puntos_alta on public.puntos for insert to authenticated with check (public.puede_cargar());
drop policy if exists puntos_cargar on public.puntos;
create policy puntos_cargar on public.puntos for update to authenticated using (public.puede_cargar()) with check (public.puede_cargar());
drop policy if exists puntos_borrar on public.puntos;
create policy puntos_borrar on public.puntos for delete to authenticated using (public.es_admin() and extra);

drop policy if exists archivos_ver on public.archivos;
create policy archivos_ver on public.archivos for select to authenticated using (public.puede_ver());
drop policy if exists archivos_alta on public.archivos;
create policy archivos_alta on public.archivos for insert to authenticated with check (public.puede_cargar() and created_by = auth.uid());
drop policy if exists archivos_borrar on public.archivos;
create policy archivos_borrar on public.archivos for delete to authenticated using (public.es_admin());

drop policy if exists descargas_ver on public.descargas;
create policy descargas_ver on public.descargas for select to authenticated using (public.puede_ver());
drop policy if exists descargas_alta on public.descargas;
create policy descargas_alta on public.descargas for insert to authenticated with check (public.puede_cargar() and created_by = auth.uid());
drop policy if exists descargas_borrar on public.descargas;
create policy descargas_borrar on public.descargas for delete to authenticated using (public.es_admin());

drop policy if exists partes_ver on public.partes;
create policy partes_ver on public.partes for select to authenticated using (public.puede_ver());
drop policy if exists partes_alta on public.partes;
create policy partes_alta on public.partes for insert to authenticated with check (public.puede_cargar() and created_by = auth.uid());
drop policy if exists partes_borrar on public.partes;
create policy partes_borrar on public.partes for delete to authenticated using (public.es_admin());

drop policy if exists preguntas_ver on public.preguntas;
create policy preguntas_ver on public.preguntas for select to authenticated using (public.puede_ver());
drop policy if exists preguntas_admin on public.preguntas;
create policy preguntas_admin on public.preguntas for update to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists config_ver on public.config;
create policy config_ver on public.config for select to authenticated using (public.puede_ver());
drop policy if exists config_alta on public.config;
create policy config_alta on public.config for insert to authenticated with check (public.es_admin());
drop policy if exists config_admin on public.config;
create policy config_admin on public.config for update to authenticated using (public.es_admin()) with check (public.es_admin());

-- Permisos de la API: nada para visitantes sin sesión (salvo saber si ya hay admin)
grant usage on schema public to anon, authenticated;
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
