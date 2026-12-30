import crypto from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import {
  creditUserForGuestIntent,
  extractMpPayerEmail,
  findExistingProfileByEmail,
  normalizeUuid,
  parseGuestExternalReference,
  type GuestPaymentIntentRow,
} from "../../../lib/mp-guest-claim";
import { notifyOwnerEvent } from "../../../lib/owner-notify";
import { getSupabaseAdmin } from "../../../lib/supabase-client";

function verifyMpSignature({
  secret,
  xSignature,
  xRequestId,
  dataId,
}: {
  secret: string;
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string;
}): boolean {
  if (!xSignature || !xRequestId) return false;
  const parts = Object.fromEntries(
    xSignature.split(",").map((kv) => {
      const idx = kv.indexOf("=");
      return idx === -1 ? ["", ""] : [kv.slice(0, idx).trim(), kv.slice(idx + 1).trim()];
    }),
  );
  const ts = parts["ts"];
  const v1 = parts["v1"];
  if (!ts || !v1) return false;

  const providedBuf = Buffer.from(v1, "utf8");
  const candidates = dataId.toLowerCase() !== dataId ? [dataId.toLowerCase(), dataId] : [dataId];

  return candidates.some((idValue) => {
    const manifest = `id:${idValue};request-id:${xRequestId};ts:${ts};`;
    const expectedHex = crypto.createHmac("sha256", secret).update(manifest).digest("hex");
    const expectedBuf = Buffer.from(expectedHex, "utf8");
    if (expectedBuf.length !== providedBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, providedBuf);
  });
}

function parseExternalReference(ref: unknown): {
  userId: string;
  appSlug: string;
  days: number;
  planType: "mensual" | "pago_unico";
} | null {
  if (typeof ref !== "string") return null;
  const parts = ref.includes("|") ? ref.split("|") : ref.split("-");
  const [rawUserId, appSlug, daysRaw, planRaw] = parts;
  if (!rawUserId) return null;
  const userId = normalizeUuid(rawUserId);
  if (!userId) return null;
  if (!appSlug || !/^[a-z0-9_]{2,64}$/.test(appSlug)) return null;
  const days = Number(daysRaw);
  if (!Number.isInteger(days) || days < 1 || days > 3650) return null;
  const planType = planRaw === "u" || planRaw === "pago_unico" ? "pago_unico" : "mensual";
  return { userId, appSlug, days, planType };
}

export const Route = createFileRoute("/api/mp/webhook")({
  server: {
    handlers: {
      GET: async () => Response.json({ ok: true, service: "mp-webhook" }),
      POST: async ({ request }) => {
        const url = new URL(request.url);
        let body: Record<string, unknown> = {};
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          body = {};
        }

        const action = String(body["action"] ?? "");
        const eventType = String(
          body["type"] ??
            body["topic"] ??
            url.searchParams.get("type") ??
            url.searchParams.get("topic") ??
            "",
        );
        const bodyData = body["data"] as Record<string, unknown> | undefined;
        const dataId = String(
          bodyData?.["id"] ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "",
        ).trim();

        const isOrderEvent =
          action.startsWith("order.") || eventType === "order" || dataId.startsWith("ORD");
        const isPaymentEvent = eventType === "payment" && !isOrderEvent;

        if (!dataId || (!isOrderEvent && !isPaymentEvent && eventType !== "")) {
          return Response.json({ ok: true, ignored: true });
        }

        const signatureDataId = (url.searchParams.get("data.id") ?? dataId).trim();
        const webhookSecret = (process.env["MP_WEBHOOK_SECRET"] ?? "").trim();
        if (webhookSecret) {
          const okSig = verifyMpSignature({
            secret: webhookSecret,
            xSignature: request.headers.get("x-signature"),
            xRequestId: request.headers.get("x-request-id"),
            dataId: signatureDataId,
          });
          if (!okSig) {
            return Response.json(
              { ok: false, error: "Firma de webhook inválida." },
              { status: 401 },
            );
          }
        }

        const mpAccessToken = (process.env["MP_ACCESS_TOKEN"] ?? "").trim();
        if (!mpAccessToken) {
          return Response.json({ ok: false, error: "MP_ACCESS_TOKEN faltante." }, { status: 500 });
        }

        let recordId = dataId;
        let amount = 0;
        let currency = "ARS";
        let externalReference: unknown;
        let status = "";
        let rawPayload: unknown;

        if (isOrderEvent) {
          const mpRes = await fetch(
            `https://api.mercadopago.com/v1/orders/${encodeURIComponent(dataId)}`,
            { headers: { Authorization: `Bearer ${mpAccessToken}` } },
          );
          if (!mpRes.ok) {
            console.error("[MP Webhook Orders] Error consultando orden:", dataId, mpRes.status);
            return Response.json(
              { ok: false, error: "No se pudo consultar la orden en Mercado Pago." },
              { status: 502 },
            );
          }
          const order = (await mpRes.json()) as {
            id?: string;
            status?: string;
            total_amount?: string | number;
            currency_id?: string;
            external_reference?: string;
          };
          rawPayload = order;
          status = order.status ?? "";
          if (status !== "processed") {
            return Response.json({ ok: true, status: status || "unknown" });
          }
          recordId = String(order.id ?? dataId);
          amount = Number(order.total_amount ?? 0);
          currency = order.currency_id || "ARS";
          externalReference = order.external_reference;
        } else {
          const mpRes = await fetch(
            `https://api.mercadopago.com/v1/payments/${encodeURIComponent(dataId)}`,
            { headers: { Authorization: `Bearer ${mpAccessToken}` } },
          );
          if (!mpRes.ok) {
            console.error("[MP Webhook] Error consultando pago:", dataId, mpRes.status);
            return Response.json(
              { ok: false, error: "No se pudo consultar el pago en Mercado Pago." },
              { status: 502 },
            );
          }
          const payment = (await mpRes.json()) as {
            id?: string | number;
            status?: string;
            transaction_amount?: number;
            currency_id?: string;
            external_reference?: string;
          };
          rawPayload = payment;
          status = payment.status ?? "";
          if (status !== "approved") {
            return Response.json({ ok: true, status: status || "unknown" });
          }
          recordId = String(payment.id ?? dataId);
          amount = Number(payment.transaction_amount ?? 0);
          currency = payment.currency_id || "ARS";
          externalReference = payment.external_reference;
        }

        const supabaseAdmin = getSupabaseAdmin();

        // Caso A: Pago directo sin inicio de sesión previo (`g-<claim_uuid>`)
        const guestClaimId = parseGuestExternalReference(externalReference);
        if (guestClaimId) {
          const { data: intentRow } = await supabaseAdmin
            .from("guest_payment_intents")
            .select("*")
            .eq("id", guestClaimId)
            .maybeSingle();

          if (!intentRow) {
            console.error("[MP Webhook Guest] Claim inexistente:", guestClaimId);
            return Response.json({ ok: false, error: "Claim inexistente." }, { status: 404 });
          }

          const intent = intentRow as GuestPaymentIntentRow;
          if (intent.status === "claimed" || intent.claimed_by) {
            return Response.json({ ok: true, duplicate: true });
          }

          const payerEmail = extractMpPayerEmail(rawPayload);
          const existingProfile = await findExistingProfileByEmail(supabaseAdmin, payerEmail);

          if (existingProfile) {
            const creditRes = await creditUserForGuestIntent({
              supabaseAdmin,
              intent,
              userId: existingProfile.id,
              userEmail: existingProfile.email,
              userName: existingProfile.nombre,
              mpPaymentId: recordId,
              amountOverride: amount,
              currencyOverride: currency,
              rawPayload,
            });
            if (!creditRes.ok) {
              return Response.json(
                { ok: false, error: creditRes.error || "Error acreditando pago directo." },
                { status: 500 },
              );
            }
            return Response.json({ ok: true, credited: true, autoMatchedByEmail: true });
          }

          await supabaseAdmin
            .from("guest_payment_intents")
            .update({
              status: "approved",
              mp_payment_id: recordId,
              ...(payerEmail ? { payer_email: payerEmail } : {}),
              ...(amount > 0 ? { amount } : {}),
              currency,
              raw_payload: rawPayload,
            })
            .eq("id", intent.id)
            .is("claimed_by", null);

          await notifyOwnerEvent({
            kind: "suscripcion",
            appSlug: intent.app_slug,
            userEmail: payerEmail || `Pago directo (${intent.id.slice(0, 8)})`,
            detail: `Pago directo aprobado $${amount || intent.amount} ${currency} · +${intent.days} días (listo para vincular al iniciar sesión)`,
          });

          return Response.json({ ok: true, approvedPendingClaim: true });
        }

        // Caso B: Pago con sesión iniciada
        const ref = parseExternalReference(externalReference);
        if (!ref) {
          console.error("[MP Webhook] external_reference inválida:", externalReference);
          return Response.json(
            { ok: false, error: "Referencia externa inválida." },
            { status: 400 },
          );
        }

        const { error: insertErr } = await supabaseAdmin.from("payments").insert({
          user_id: ref.userId,
          app_slug: ref.appSlug,
          mp_payment_id: recordId,
          amount,
          currency,
          status: "approved",
          days_granted: ref.days,
          raw_payload: rawPayload,
        });

        if (insertErr) {
          if (insertErr.code === "23505") {
            return Response.json({ ok: true, duplicate: true });
          }
          console.error("[MP Webhook] Error guardando pago:", insertErr);
          return Response.json(
            { ok: false, error: "No se pudo registrar el pago." },
            { status: 500 },
          );
        }

        const { error: grantErr } = await supabaseAdmin.rpc("grant_license_days", {
          p_user_id: ref.userId,
          p_app_slug: ref.appSlug,
          p_days: ref.days,
          p_plan_type: ref.planType,
        });

        if (grantErr) {
          console.error("[MP Webhook] Error acreditando licencia:", grantErr);
          return Response.json(
            { ok: false, error: "No se pudo acreditar la licencia." },
            { status: 500 },
          );
        }

        const { data: userRes } = await supabaseAdmin.auth.admin.getUserById(ref.userId);
        const u = userRes?.user;
        const meta = (u?.user_metadata ?? {}) as Record<string, unknown>;
        const userName =
          typeof meta["full_name"] === "string"
            ? meta["full_name"]
            : typeof meta["name"] === "string"
              ? meta["name"]
              : undefined;
        await notifyOwnerEvent({
          kind: "suscripcion",
          appSlug: ref.appSlug,
          userEmail: u?.email ?? ref.userId,
          ...(userName ? { userName } : {}),
          detail: `Pago aprobado $${amount} ${currency} · +${ref.days} días (${ref.planType})`,
        });

        return Response.json({ ok: true, credited: true });
      },
    },
  },
});
