import crypto from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { findAppPlan, mapDbCatalogRow, type DbAppCatalogRow } from "../../../lib/apps-catalog";
import { getSupabaseAdmin } from "../../../lib/supabase-client";

const checkoutSchema = z.object({
  appSlug: z.string().trim().min(1).max(64),
  planId: z.string().trim().min(1).max(64),
});

export const Route = createFileRoute("/api/mp/checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get("authorization") ?? "";
        const token = authHeader.toLowerCase().startsWith("bearer ")
          ? authHeader.slice(7).trim()
          : "";
        if (!token) {
          return Response.json(
            { ok: false, error: "Iniciá sesión para continuar con el pago." },
            { status: 401 },
          );
        }

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Cuerpo JSON inválido." }, { status: 400 });
        }

        const parsed = checkoutSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: "Parámetros de suscripción inválidos." },
            { status: 400 },
          );
        }

        let supabaseAdmin;
        try {
          supabaseAdmin = getSupabaseAdmin();
        } catch (err) {
          return Response.json(
            {
              ok: false,
              error: err instanceof Error ? err.message : "Supabase admin no configurado.",
            },
            { status: 500 },
          );
        }

        // Leer precio y plan en vivo desde Supabase (fallback a catálogo estático).
        let resolved = findAppPlan(parsed.data.appSlug, parsed.data.planId);
        const { data: dbApp } = await supabaseAdmin
          .from("apps_catalog")
          .select(
            "slug, name, short_name, tagline, description, app_url, trial_days, status, features, plans, sort_order",
          )
          .eq("slug", parsed.data.appSlug)
          .maybeSingle();

        if (dbApp) {
          const liveApp = mapDbCatalogRow(dbApp as DbAppCatalogRow);
          if (liveApp.status !== "available") {
            return Response.json(
              { ok: false, error: "Esta aplicación aún no está disponible para compra." },
              { status: 400 },
            );
          }
          const livePlan = liveApp.plans.find((p) => p.id === parsed.data.planId);
          if (!livePlan) {
            return Response.json(
              { ok: false, error: "El plan seleccionado no existe." },
              { status: 400 },
            );
          }
          resolved = { app: liveApp, plan: livePlan };
        }

        if (!resolved) {
          return Response.json(
            { ok: false, error: "Plan o aplicación no disponible." },
            { status: 400 },
          );
        }

        const mpAccessToken = (process.env["MP_ACCESS_TOKEN"] ?? "").trim();
        if (!mpAccessToken) {
          return Response.json(
            {
              ok: false,
              error: "Mercado Pago no está configurado en el servidor (MP_ACCESS_TOKEN).",
            },
            { status: 500 },
          );
        }

        const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
        if (userErr || !userData?.user) {
          return Response.json(
            { ok: false, error: "Sesión inválida o expirada. Volvé a ingresar." },
            { status: 401 },
          );
        }

        const user = userData.user;
        const { app, plan } = resolved;
        const reqOrigin = new URL(request.url).origin;
        const siteUrl = (process.env["PUBLIC_SITE_URL"]?.trim() || reqOrigin).replace(/\/$/, "");
        // Máximo 64 chars en Orders API y solo [a-zA-Z0-9_-] (sin "|"):
        // UUID compacto (32 hex) - app_slug - días - tipo ("m"|"u")
        const externalReference = `${user.id.replace(/-/g, "")}-${app.slug}-${plan.days}-${plan.planType === "pago_unico" ? "u" : "m"}`;
        const amountStr = plan.priceArs.toFixed(2);

        const mpResponse = await fetch("https://api.mercadopago.com/v1/orders", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${mpAccessToken}`,
            "X-Idempotency-Key": crypto.randomUUID(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            type: "online",
            processing_mode: "manual",
            total_amount: amountStr,
            external_reference: externalReference,
            ...(user.email ? { payer: { email: user.email } } : {}),
            items: [
              {
                title: `${app.shortName} - ${plan.label}`,
                quantity: 1,
                unit_price: amountStr,
              },
            ],
            config: {
              online: {
                success_url: `${siteUrl}/mis-apps?payment=success&app=${encodeURIComponent(app.slug)}`,
                pending_url: `${siteUrl}/mis-apps?payment=pending&app=${encodeURIComponent(app.slug)}`,
                failure_url: `${siteUrl}/mis-apps?payment=failure&app=${encodeURIComponent(app.slug)}`,
                auto_return: "approved",
              },
            },
          }),
        });

        const mpData = (await mpResponse.json().catch(() => ({}))) as {
          id?: string;
          checkout_url?: string;
          init_point?: string;
          message?: string;
          errors?: Array<{ message?: string; details?: string[] }>;
        };

        const checkoutUrl = mpData.checkout_url ?? mpData.init_point;
        if (!mpResponse.ok || !checkoutUrl) {
          console.error(
            "[MP Checkout Orders] Error creando orden:",
            mpResponse.status,
            JSON.stringify(mpData),
          );
          const firstErr = mpData.errors?.[0];
          const detailStr =
            firstErr?.details && firstErr.details.length > 0
              ? ` (${firstErr.details.join("; ")})`
              : "";
          const apiErr = firstErr?.message ? `${firstErr.message}${detailStr}` : mpData.message;
          return Response.json(
            { ok: false, error: apiErr || "No se pudo iniciar el checkout en Mercado Pago." },
            { status: 400 },
          );
        }

        return Response.json({
          ok: true,
          id: mpData.id,
          initPoint: checkoutUrl,
        });
      },
    },
  },
});
