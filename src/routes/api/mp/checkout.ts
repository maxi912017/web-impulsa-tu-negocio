import crypto from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { findAppPlan, mapDbCatalogRow, type DbAppCatalogRow } from "../../../lib/apps-catalog";
import { getSupabaseAdmin } from "../../../lib/supabase-client";

const checkoutSchema = z.object({
  appSlug: z.string().trim().min(1).max(64),
  planId: z.string().trim().min(1).max(64),
});

interface MpPreferenceResponse {
  id?: string;
  init_point?: string;
  sandbox_init_point?: string;
  message?: string;
  cause?: Array<{ code?: string; description?: string }>;
}

async function createMpCheckoutPreference({
  mpAccessToken,
  title,
  itemId,
  priceArs,
  externalReference,
  siteUrl,
  successUrl,
  pendingUrl,
  failureUrl,
  payerEmail,
}: {
  mpAccessToken: string;
  title: string;
  itemId: string;
  priceArs: number;
  externalReference: string;
  siteUrl: string;
  successUrl: string;
  pendingUrl: string;
  failureUrl: string;
  payerEmail?: string | undefined;
}): Promise<{ ok: true; id: string; initPoint: string } | { ok: false; error: string }> {
  const prefRes = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${mpAccessToken}`,
      "X-Idempotency-Key": crypto.randomUUID(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      items: [
        {
          id: itemId,
          title,
          quantity: 1,
          currency_id: "ARS",
          unit_price: Number(priceArs.toFixed(2)),
        },
      ],
      ...(payerEmail ? { payer: { email: payerEmail } } : {}),
      external_reference: externalReference,
      notification_url: `${siteUrl}/api/mp/webhook`,
      back_urls: {
        success: successUrl,
        pending: pendingUrl,
        failure: failureUrl,
      },
      auto_return: "approved",
      statement_descriptor: "IMPULSA NEGOCIO",
    }),
  });

  const prefData = (await prefRes.json().catch(() => ({}))) as MpPreferenceResponse;
  const initPoint = mpAccessToken.startsWith("TEST-")
    ? (prefData.sandbox_init_point ?? prefData.init_point)
    : (prefData.init_point ?? prefData.sandbox_init_point);

  if (!prefRes.ok || !initPoint) {
    console.error(
      "[MP Checkout Preferences] Error creando preferencia:",
      prefRes.status,
      JSON.stringify(prefData),
    );
    const causeMsg = prefData.cause?.[0]?.description;
    return {
      ok: false,
      error: causeMsg || prefData.message || "No se pudo iniciar el checkout en Mercado Pago.",
    };
  }

  return {
    ok: true,
    id: String(prefData.id ?? ""),
    initPoint,
  };
}

export const Route = createFileRoute("/api/mp/checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get("authorization") ?? "";
        const token = authHeader.toLowerCase().startsWith("bearer ")
          ? authHeader.slice(7).trim()
          : "";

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

        // Sesión opcional: si hay token válido vinculamos directo al user_id;
        // si el comprador aún no inició sesión, va directo a Mercado Pago sin modal de login.
        let authenticatedUser: { id: string; email?: string | undefined } | null = null;
        if (token) {
          const { data: userData } = await supabaseAdmin.auth.getUser(token);
          if (userData?.user) {
            authenticatedUser = {
              id: userData.user.id,
              email: userData.user.email,
            };
          }
        }

        const { app, plan } = resolved;
        const reqOrigin = new URL(request.url).origin;
        const siteUrl = (process.env["PUBLIC_SITE_URL"]?.trim() || reqOrigin).replace(/\/$/, "");
        const itemTitle = `${app.shortName} - ${plan.label}`;
        const itemId = `${app.slug}_${plan.id}`;

        // Flujo 1: Usuario con sesión iniciada
        if (authenticatedUser?.email) {
          const externalReference = `${authenticatedUser.id.replace(/-/g, "")}-${app.slug}-${plan.days}-${plan.planType === "pago_unico" ? "u" : "m"}`;
          const amountStr = plan.priceArs.toFixed(2);
          const successUrl = `${siteUrl}/mis-apps?payment=success&app=${encodeURIComponent(app.slug)}`;
          const pendingUrl = `${siteUrl}/mis-apps?payment=pending&app=${encodeURIComponent(app.slug)}`;
          const failureUrl = `${siteUrl}/mis-apps?payment=failure&app=${encodeURIComponent(app.slug)}`;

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
              payer: { email: authenticatedUser.email },
              items: [
                {
                  title: itemTitle,
                  quantity: 1,
                  unit_price: amountStr,
                },
              ],
              config: {
                online: {
                  success_url: successUrl,
                  pending_url: pendingUrl,
                  failure_url: failureUrl,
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
          if (mpResponse.ok && checkoutUrl) {
            return Response.json({
              ok: true,
              id: mpData.id,
              initPoint: checkoutUrl,
              mode: "authenticated",
            });
          }

          // Fallback automático a Checkout Pro Preferences si Orders API rechaza algún campo
          const prefFallback = await createMpCheckoutPreference({
            mpAccessToken,
            title: itemTitle,
            itemId,
            priceArs: plan.priceArs,
            externalReference,
            siteUrl,
            successUrl,
            pendingUrl,
            failureUrl,
            payerEmail: authenticatedUser.email,
          });
          if (!prefFallback.ok) {
            return Response.json({ ok: false, error: prefFallback.error }, { status: 400 });
          }
          return Response.json({
            ok: true,
            id: prefFallback.id,
            initPoint: prefFallback.initPoint,
            mode: "authenticated",
          });
        }

        // Flujo 2: Pago directo sin iniciar sesión (Guest Checkout directo a Mercado Pago)
        const { data: intentRow, error: intentErr } = await supabaseAdmin
          .from("guest_payment_intents")
          .insert({
            app_slug: app.slug,
            plan_id: plan.id,
            days: plan.days,
            plan_type: plan.planType,
            amount: plan.priceArs,
            currency: "ARS",
            status: "pending",
          })
          .select("id")
          .single();

        if (intentErr || !intentRow?.id) {
          console.error("[MP Guest Checkout] Error creando intent:", intentErr);
          return Response.json(
            { ok: false, error: "No se pudo preparar la orden de pago directo." },
            { status: 500 },
          );
        }

        const claimId = String(intentRow.id);
        const externalReference = `g-${claimId.replace(/-/g, "")}`;
        const qs = `app=${encodeURIComponent(app.slug)}&claim=${encodeURIComponent(claimId)}`;

        const prefResult = await createMpCheckoutPreference({
          mpAccessToken,
          title: itemTitle,
          itemId,
          priceArs: plan.priceArs,
          externalReference,
          siteUrl,
          successUrl: `${siteUrl}/mis-apps?payment=success&${qs}`,
          pendingUrl: `${siteUrl}/mis-apps?payment=pending&${qs}`,
          failureUrl: `${siteUrl}/mis-apps?payment=failure&${qs}`,
        });

        if (!prefResult.ok) {
          await supabaseAdmin.from("guest_payment_intents").delete().eq("id", claimId);
          return Response.json({ ok: false, error: prefResult.error }, { status: 400 });
        }

        if (prefResult.id) {
          await supabaseAdmin
            .from("guest_payment_intents")
            .update({ mp_preference_id: prefResult.id })
            .eq("id", claimId);
        }

        return Response.json({
          ok: true,
          id: prefResult.id,
          initPoint: prefResult.initPoint,
          claimId,
          mode: "guest",
        });
      },
    },
  },
});
