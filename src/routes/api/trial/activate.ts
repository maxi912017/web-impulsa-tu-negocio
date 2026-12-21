import crypto from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { notifyOwnerEvent } from "../../../lib/owner-notify";
import { getSupabaseAdmin } from "../../../lib/supabase-client";

const bodySchema = z.object({
  appSlug: z.string().trim().min(2).max(64),
});

function getClientIpHash(request: Request): string | null {
  const rawIp =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0] ??
    request.headers.get("x-real-ip") ??
    "";
  const ip = rawIp.trim();
  if (!ip) return null;
  const salt = (process.env["TRIAL_IP_SALT"] ?? "impulsa-hub-trial-salt-v1").trim();
  return crypto.createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export const Route = createFileRoute("/api/trial/activate")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get("authorization") ?? "";
        const token = authHeader.toLowerCase().startsWith("bearer ")
          ? authHeader.slice(7).trim()
          : "";
        if (!token) {
          return Response.json(
            {
              ok: false,
              reason: "unauthenticated",
              error: "Iniciá sesión para activar tu prueba.",
            },
            { status: 401 },
          );
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Cuerpo JSON inválido." }, { status: 400 });
        }

        const parsed = bodySchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json({ ok: false, error: "Aplicación inválida." }, { status: 400 });
        }

        let supabaseAdmin;
        try {
          supabaseAdmin = getSupabaseAdmin();
        } catch (err) {
          return Response.json(
            {
              ok: false,
              error: err instanceof Error ? err.message : "Servidor no configurado.",
            },
            { status: 500 },
          );
        }

        const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
        if (userErr || !userData?.user) {
          return Response.json(
            { ok: false, reason: "unauthenticated", error: "Sesión inválida o expirada." },
            { status: 401 },
          );
        }

        const ipHash = getClientIpHash(request);
        const { data, error } = await supabaseAdmin.rpc("activate_app_trial_internal", {
          p_user_id: userData.user.id,
          p_user_email: userData.user.email ?? "",
          p_app_slug: parsed.data.appSlug,
          p_ip_hash: ipHash,
        });

        if (error) {
          console.error("[Trial Activate] Error RPC:", error);
          return Response.json(
            { ok: false, error: "No se pudo activar la prueba gratuita." },
            { status: 500 },
          );
        }

        const resObj = (data ?? {}) as Record<string, unknown>;
        if (resObj["ok"] === true) {
          const meta = (userData.user.user_metadata ?? {}) as Record<string, unknown>;
          const userName =
            typeof meta["full_name"] === "string"
              ? meta["full_name"]
              : typeof meta["name"] === "string"
                ? meta["name"]
                : undefined;
          await notifyOwnerEvent({
            kind: "demo",
            appSlug: parsed.data.appSlug,
            userEmail: userData.user.email ?? userData.user.id,
            ...(userName ? { userName } : {}),
            detail: `Activó prueba gratuita (${resObj["trial_days"] ?? "demo"} días)`,
          });
        }

        return Response.json(resObj);
      },
    },
  },
});
