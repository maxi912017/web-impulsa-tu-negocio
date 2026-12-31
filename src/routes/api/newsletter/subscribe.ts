import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { getSupabaseAdmin } from "../../../lib/supabase-client";

const ALLOWED_ORIGINS = [
  "https://www.impulsatunegocio.digital",
  "https://impulsatunegocio.digital",
  "https://obras.impulsatunegocio.digital",
  "https://electricistas.impulsatunegocio.digital",
  "https://unifilares.impulsatunegocio.digital",
  "https://obra-saas.vercel.app",
  "https://arconstructora.vercel.app",
  "https://electro-saas.vercel.app",
];

function corsHeaders(request: Request): Record<string, string> {
  const origin = (request.headers.get("origin") ?? "").trim();
  const allowed =
    ALLOWED_ORIGINS.includes(origin) ||
    origin.endsWith(".impulsatunegocio.digital") ||
    origin.startsWith("http://localhost:") ||
    origin.startsWith("http://127.0.0.1:");
  return {
    "Access-Control-Allow-Origin": allowed ? origin : "https://www.impulsatunegocio.digital",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    Vary: "Origin",
  };
}

const subscribeSchema = z.object({
  appSlug: z.string().trim().max(64).optional(),
  wantsUpdates: z.boolean().default(true),
  wantsPromos: z.boolean().default(true),
  source: z.string().trim().max(40).optional(),
});

export const Route = createFileRoute("/api/newsletter/subscribe")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) =>
        new Response(null, { status: 204, headers: corsHeaders(request) }),
      GET: async ({ request }) => {
        const headers = corsHeaders(request);
        const authHeader = request.headers.get("authorization") ?? "";
        const token = authHeader.toLowerCase().startsWith("bearer ")
          ? authHeader.slice(7).trim()
          : "";
        if (!token) {
          return Response.json({ ok: true, answered: false }, { headers });
        }

        try {
          const supabaseAdmin = getSupabaseAdmin();
          const { data: userData } = await supabaseAdmin.auth.getUser(token);
          if (!userData?.user) {
            return Response.json({ ok: true, answered: false }, { headers });
          }
          const { data: row } = await supabaseAdmin
            .from("notification_subscriptions")
            .select("wants_updates, wants_promos, updated_at")
            .eq("user_id", userData.user.id)
            .maybeSingle();

          return Response.json(
            {
              ok: true,
              answered: Boolean(row),
              wantsUpdates: Boolean(row?.wants_updates),
              wantsPromos: Boolean(row?.wants_promos),
            },
            { headers },
          );
        } catch {
          return Response.json({ ok: true, answered: false }, { headers });
        }
      },
      POST: async ({ request }) => {
        const headers = corsHeaders(request);
        const authHeader = request.headers.get("authorization") ?? "";
        const token = authHeader.toLowerCase().startsWith("bearer ")
          ? authHeader.slice(7).trim()
          : "";
        if (!token) {
          return Response.json(
            { ok: false, error: "Iniciá sesión para guardar tus preferencias." },
            { status: 401, headers },
          );
        }

        let body: unknown = {};
        try {
          body = await request.json();
        } catch {
          return Response.json({ ok: false, error: "JSON inválido." }, { status: 400, headers });
        }

        const parsed = subscribeSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: "Preferencias inválidas." },
            { status: 400, headers },
          );
        }

        try {
          const supabaseAdmin = getSupabaseAdmin();
          const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
          if (userErr || !userData?.user?.email) {
            return Response.json(
              { ok: false, error: "Sesión inválida." },
              { status: 401, headers },
            );
          }

          const u = userData.user;
          const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
          const nombre =
            typeof meta["nombre"] === "string"
              ? meta["nombre"]
              : typeof meta["full_name"] === "string"
                ? meta["full_name"]
                : typeof meta["name"] === "string"
                  ? meta["name"]
                  : u.email.split("@")[0];

          const { error: upsertErr } = await supabaseAdmin
            .from("notification_subscriptions")
            .upsert(
              {
                user_id: u.id,
                email: u.email.trim().toLowerCase(),
                nombre,
                app_slug: parsed.data.appSlug ?? null,
                wants_updates: parsed.data.wantsUpdates,
                wants_promos: parsed.data.wantsPromos,
                source: parsed.data.source ?? "prompt",
                updated_at: new Date().toISOString(),
              },
              { onConflict: "user_id" },
            );

          if (upsertErr) {
            return Response.json(
              { ok: false, error: "No se pudieron guardar tus preferencias." },
              { status: 500, headers },
            );
          }

          return Response.json(
            {
              ok: true,
              wantsUpdates: parsed.data.wantsUpdates,
              wantsPromos: parsed.data.wantsPromos,
            },
            { headers },
          );
        } catch (err) {
          return Response.json(
            {
              ok: false,
              error: err instanceof Error ? err.message : "Error guardando preferencias.",
            },
            { status: 500, headers },
          );
        }
      },
    },
  },
});
