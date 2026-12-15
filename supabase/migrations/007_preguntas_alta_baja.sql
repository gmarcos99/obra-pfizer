-- Preguntas para el comitente: agregar (administrador e instalador) y borrar (solo administrador)

-- Quién agregó cada pregunta
alter table public.preguntas add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.preguntas alter column created_by set default auth.uid();

-- Número automático para las preguntas nuevas (sigue después de la última cargada)
create sequence if not exists public.preguntas_n_seq owned by public.preguntas.n;
select setval('public.preguntas_n_seq',
              greatest(coalesce((select max(n) from public.preguntas), 0), 1),
              exists (select 1 from public.preguntas));
alter table public.preguntas alter column n set default nextval('public.preguntas_n_seq');
grant usage, select on sequence public.preguntas_n_seq to authenticated;

-- Alta: administrador o instalador, a su nombre y sin respuesta
drop policy if exists preguntas_alta on public.preguntas;
create policy preguntas_alta on public.preguntas for insert to authenticated
  with check (public.puede_cargar() and created_by = auth.uid() and not hecho and respuesta = '');

-- Baja: solo administrador
drop policy if exists preguntas_borrar on public.preguntas;
create policy preguntas_borrar on public.preguntas for delete to authenticated
  using (public.es_admin());
