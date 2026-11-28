// Alta y administración de usuarios de la app de obra.
// Usa la clave de servicio del lado del servidor: nunca llega al navegador.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const ROLES = ["admin", "inst", "lect"];
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const b = await req.json().catch(() => ({}));
    const accion = String(b.accion || "");
    const email = String(b.email || "").trim().toLowerCase();
    const nombre = String(b.nombre || "").trim().slice(0, 80);
    const password = String(b.password || "");
    const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const okPass = password.length >= 8;

    if (accion === "primer_admin") {
      const { count } = await admin.from("perfiles").select("id", { count: "exact", head: true }).eq("rol", "admin");
      if ((count ?? 0) > 0) return json({ error: "Ya hay un administrador creado" }, 403);
      if (!okEmail || !okPass || !nombre) return json({ error: "Completá nombre, email y una contraseña de 8 caracteres o más" }, 400);
      const { data: habil } = await admin.from("config").select("v").eq("k", "admin_email").maybeSingle();
      if (habil?.v && String(habil.v).trim().toLowerCase() !== email) return json({ error: "Ese email no está habilitado para crear el administrador" }, 403);
      const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { nombre } });
      if (error || !data.user) return json({ error: error?.message || "No se pudo crear el usuario" }, 400);
      const { error: e2 } = await admin.from("perfiles").upsert({ id: data.user.id, email, nombre, rol: "admin" });
      if (e2) return json({ error: e2.message }, 500);
      return json({ ok: true });
    }

    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: quien, error: eq } = await admin.auth.getUser(token);
    if (eq || !quien.user) return json({ error: "Tu sesión venció: volvé a entrar" }, 401);
    const { data: perfil } = await admin.from("perfiles").select("rol").eq("id", quien.user.id).single();
    if (perfil?.rol !== "admin") return json({ error: "Solo un administrador puede hacer esto" }, 403);

    if (accion === "crear") {
      const rol = String(b.rol || "");
      if (!okEmail || !okPass || !nombre || !ROLES.includes(rol)) {
        return json({ error: "Completá nombre, usuario, rol y una contraseña de 8 caracteres o más" }, 400);
      }
      const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { nombre } });
      if (error || !data.user) {
        const msg = /already|registered|exists/i.test(error?.message || "") ? "Ya existe un usuario con ese nombre o email" : (error?.message || "No se pudo crear el usuario");
        return json({ error: msg }, 400);
      }
      const { error: e2 } = await admin.from("perfiles").upsert({ id: data.user.id, email, nombre, rol });
      if (e2) return json({ error: e2.message }, 500);
      return json({ ok: true, id: data.user.id });
    }

    const id = String(b.id || "");
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Usuario inválido" }, 400);

    if (accion === "clave") {
      if (!okPass) return json({ error: "La contraseña tiene que tener 8 caracteres o más" }, 400);
      const { error } = await admin.auth.admin.updateUserById(id, { password });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    if (accion === "borrar") {
      if (id === quien.user.id) return json({ error: "No podés borrar tu propio usuario" }, 400);
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    return json({ error: "Acción desconocida" }, 400);
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
