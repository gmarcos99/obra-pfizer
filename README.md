# Gestión de obra

App web para el seguimiento de una obra de CCTV y alarmas: avance por cámara y por etapa, plano con marcadores, fotos, archivos del certificador, descarga de materiales, parte diario y reportes en PDF.

Funciona en el celular (se puede agregar a la pantalla de inicio) y en la compu.

## Cómo está armada

- **Frontend:** HTML, CSS y JavaScript sin compilar. Se publica con GitHub Pages.
- **Datos y archivos:** Supabase (Postgres, Auth y Storage). Los datos de la obra, el plano y las fotos están en Supabase y solo se ven con usuario y contraseña. Este repositorio no tiene datos del cliente.
- **Usuarios:** los crea un administrador desde la app. La función `admin-usuarios` usa la clave de servicio del lado del servidor; esa clave nunca está en el navegador.

## Roles

| Rol | Puede |
| --- | --- |
| Administrador | Todo: crear usuarios, asignar roles, borrar fotos, archivos, materiales, partes y puntos, desmarcar etapas |
| Instalador | Cargar avance, fotos, archivos del certificador, materiales, partes y puntos nuevos. No borra ni desmarca |
| Solo lectura | Ver todo y bajar reportes |

Las reglas se aplican en la base (RLS y triggers), no solo en la pantalla.

## Puesta en marcha

1. En Supabase, ejecutar en orden los archivos de `supabase/migrations/` y después el archivo de datos de la obra (no está en este repo).
2. Crear la Edge Function `admin-usuarios` con el código de `supabase/functions/admin-usuarios/index.ts`.
3. En Authentication → Sign In / Providers, desactivar "Allow new users to sign up". Los usuarios los crea el administrador.
4. Completar `config.js` con la URL del proyecto y la clave pública (anon o publishable).
5. Activar GitHub Pages: Settings → Pages → Deploy from a branch → `main` / raíz.
6. Abrir la app: el primer ingreso pide crear el administrador.
7. Como administrador: Usuarios → Planos → subir las imágenes de las zonas (`z1.png`, `z2.png`, …).
