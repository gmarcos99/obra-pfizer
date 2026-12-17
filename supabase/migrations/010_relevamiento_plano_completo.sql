-- Relevamiento en cada punto y plano completo de la obra

-- Notas de relevamiento (dónde va a ir cada punto); las edita cualquier usuario que carga datos
alter table public.puntos add column if not exists relev text not null default '';

-- Fotos de relevamiento, aparte de las fotos de instalación
alter table public.archivos drop constraint if exists archivos_clase_check;
alter table public.archivos add constraint archivos_clase_check check (clase in ('foto','cert','bloqueo','relev'));

-- Qué parte del plano completo ocupa cada plano: [x, y, ancho, alto] en % del plano completo.
-- El plano completo tiene [0, 0, 100, 100]. Con esto la app pasa puntos y recorridos de un plano a otro.
alter table public.zonas add column if not exists marco jsonb;
alter table public.zonas drop constraint if exists zonas_marco;
alter table public.zonas add constraint zonas_marco check (marco is null or (jsonb_typeof(marco) = 'array' and jsonb_array_length(marco) = 4));
