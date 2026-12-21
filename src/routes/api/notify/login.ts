import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { notifyOwnerEvent } from "../../../lib/owner-notify";
import { getSupabaseAdmin } from "../../../lib/supabase-client";

const bodySchema = z.object({
  appSlug: z.string().trim().min(2).max(64),
});

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const recentLogins = new Map<string, number>();
const DEDUPE_MS = 30 * 60 * 1000;

export const Route = createFileRoute("/api/notify/login")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS_HEADERS }),
      POST: async ({ request }) => {
        const authHeader = request.headers.get("authorization") ?? "";
        const token = authHeader.toLowerCase().startsWith("bearer ")
          ? authHeader.slice(7).trim()
          : "";
        if (!token) {
          return Response.json({ ok: false }, { status: 401, headers: CORS_HEADERS });
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false }, { status: 400, headers: CORS_HEADERS });
        }
        const parsed = bodySchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json({ ok: false }, { status: 400, headers: CORS_HEADERS });
        }

        try {
          const sb = getSupabaseAdmin();
          const { data: userData, error } = await sb.auth.getUser(token);
          if (error || !userData?.user) {
            return Response.json({ ok: false }, { status: 401, headers: CORS_HEADERS });
          }

          const user = userData.user;
          const key = `${user.id}:${parsed.data.appSlug}`;
          const last = recentLogins.get(key) ?? 0;
          if (Date.now() - last < DEDUPE_MS) {
            return Response.json({ ok: true, deduped: true }, { headers: CORS_HEADERS });
          }
          recentLogins.set(key, Date.now());

          const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
          const userName =
            typeof meta["full_name"] === "string"
              ? meta["full_name"]
              : typeof meta["name"] === "string"
                ? meta["name"]
                : undefined;

          await notifyOwnerEvent({
            kind: "login",
            appSlug: parsed.data.appSlug,
            userEmail: user.email ?? user.id,
            ...(userName ? { userName } : {}),
          });

          return Response.json({ ok: true }, { headers: CORS_HEADERS });
        } catch {
          return Response.json({ ok: false }, { status: 500, headers: CORS_HEADERS });
        }
      },
    },
  },
});
