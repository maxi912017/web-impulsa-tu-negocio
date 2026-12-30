import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  creditUserForGuestIntent,
  normalizeUuid,
  parseGuestExternalReference,
  type GuestPaymentIntentRow,
} from "../../../lib/mp-guest-claim";
import { getSupabaseAdmin } from "../../../lib/supabase-client";

const claimSchema = z.object({
  claimId: z.string().trim().max(80).optional(),
  paymentId: z.string().trim().max(80).optional(),
});

interface MpPaymentRecord {
  id?: string | number;
  status?: string;
  transaction_amount?: number;
  currency_id?: string;
  external_reference?: string;
}

async function verifyApprovedMpPaymentForClaim({
  mpAccessToken,
  claimId,
  paymentIdHint,
}: {
  mpAccessToken: string;
  claimId: string;
  paymentIdHint?: string | undefined;
}): Promise<{ mpPaymentId: string; amount: number; currency: string; rawPayload: unknown } | null> {
  if (!mpAccessToken) return null;

  if (paymentIdHint && /^[a-zA-Z0-9_-]{3,64}$/.test(paymentIdHint)) {
    const res = await fetch(
      `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentIdHint)}`,
      { headers: { Authorization: `Bearer ${mpAccessToken}` } },
    );
    if (res.ok) {
      const payment = (await res.json()) as MpPaymentRecord;
      if (
        payment.status === "approved" &&
        parseGuestExternalReference(payment.external_reference) === claimId &&
        payment.id
      ) {
        return {
          mpPaymentId: String(payment.id),
          amount: Number(payment.transaction_amount ?? 0),
          currency: payment.currency_id || "ARS",
          rawPayload: payment,
        };
      }
    }
  }

  const externalRef = `g-${claimId.replace(/-/g, "")}`;
  const searchRes = await fetch(
    `https://api.mercadopago.com/v1/payments/search?external_reference=${encodeURIComponent(externalRef)}&sort=date_created&criteria=desc`,
    { headers: { Authorization: `Bearer ${mpAccessToken}` } },
  );
  if (!searchRes.ok) return null;

  const searchJson = (await searchRes.json().catch(() => ({}))) as {
    results?: MpPaymentRecord[];
  };
  const approved = searchJson.results?.find(
    (p) => p.status === "approved" && parseGuestExternalReference(p.external_reference) === claimId,
  );
  if (!approved?.id) return null;

  return {
    mpPaymentId: String(approved.id),
    amount: Number(approved.transaction_amount ?? 0),
    currency: approved.currency_id || "ARS",
    rawPayload: approved,
  };
}

export const Route = createFileRoute("/api/mp/claim")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get("authorization") ?? "";
        const token = authHeader.toLowerCase().startsWith("bearer ")
          ? authHeader.slice(7).trim()
          : "";
        if (!token) {
          return Response.json(
            { ok: false, error: "Iniciá sesión para activar tu suscripción." },
            { status: 401 },
          );
        }

        let body: unknown = {};
        try {
          body = await request.json();
        } catch {
          body = {};
        }

        const parsed = claimSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json({ ok: false, error: "Parámetros inválidos." }, { status: 400 });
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

        const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
        if (userErr || !userData?.user) {
          return Response.json(
            { ok: false, error: "Sesión inválida o expirada." },
            { status: 401 },
          );
        }

        const user = userData.user;
        const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
        const userName =
          typeof meta["nombre"] === "string"
            ? meta["nombre"]
            : typeof meta["full_name"] === "string"
              ? meta["full_name"]
              : typeof meta["name"] === "string"
                ? meta["name"]
                : null;

        const mpAccessToken = (process.env["MP_ACCESS_TOKEN"] ?? "").trim();
        const claimed: Array<{ appSlug: string; days: number }> = [];
        let pendingVerification = false;

        // 1) Reclamo directo por claimId (URL de retorno o localStorage del comprador)
        const normalizedClaimId = parsed.data.claimId ? normalizeUuid(parsed.data.claimId) : null;
        if (normalizedClaimId) {
          const { data: intentRow } = await supabaseAdmin
            .from("guest_payment_intents")
            .select("*")
            .eq("id", normalizedClaimId)
            .maybeSingle();

          const intent = intentRow as GuestPaymentIntentRow | null;
          if (intent && !intent.claimed_by) {
            if (intent.status === "approved" && intent.mp_payment_id) {
              const res = await creditUserForGuestIntent({
                supabaseAdmin,
                intent,
                userId: user.id,
                userEmail: user.email,
                userName,
                mpPaymentId: intent.mp_payment_id,
              });
              if (res.ok && !res.alreadyClaimed) {
                claimed.push({ appSlug: intent.app_slug, days: intent.days });
              }
            } else if (intent.status === "pending") {
              const verified = await verifyApprovedMpPaymentForClaim({
                mpAccessToken,
                claimId: intent.id,
                paymentIdHint: parsed.data.paymentId,
              });
              if (verified) {
                const res = await creditUserForGuestIntent({
                  supabaseAdmin,
                  intent,
                  userId: user.id,
                  userEmail: user.email,
                  userName,
                  mpPaymentId: verified.mpPaymentId,
                  amountOverride: verified.amount,
                  currencyOverride: verified.currency,
                  rawPayload: verified.rawPayload,
                });
                if (res.ok && !res.alreadyClaimed) {
                  claimed.push({ appSlug: intent.app_slug, days: intent.days });
                }
              } else {
                pendingVerification = true;
              }
            }
          }
        }

        // 2) Reclamo automático por coincidencia de correo del comprador en pagos aprobados sin vincular
        if (user.email) {
          const cleanEmail = user.email.trim().toLowerCase();
          const escaped = cleanEmail.replace(/[%_\\]/g, "\\$&");
          const { data: matchingRows } = await supabaseAdmin
            .from("guest_payment_intents")
            .select("*")
            .eq("status", "approved")
            .is("claimed_by", null)
            .ilike("payer_email", escaped)
            .limit(10);

          const rows = (matchingRows as GuestPaymentIntentRow[] | null) ?? [];
          for (const row of rows) {
            if (row.payer_email?.trim().toLowerCase() !== cleanEmail || !row.mp_payment_id) {
              continue;
            }
            const res = await creditUserForGuestIntent({
              supabaseAdmin,
              intent: row,
              userId: user.id,
              userEmail: user.email,
              userName,
              mpPaymentId: row.mp_payment_id,
            });
            if (res.ok && !res.alreadyClaimed) {
              claimed.push({ appSlug: row.app_slug, days: row.days });
            }
          }
        }

        return Response.json({
          ok: true,
          claimed,
          claimedCount: claimed.length,
          pendingVerification,
        });
      },
    },
  },
});
