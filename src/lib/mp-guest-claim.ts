import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyOwnerEvent } from "./owner-notify";

const UUID_DASHED_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UUID_COMPACT_RE = /^[0-9a-f]{32}$/i;

export interface GuestPaymentIntentRow {
  id: string;
  app_slug: string;
  plan_id: string;
  days: number;
  plan_type: "mensual" | "pago_unico";
  amount: number | string;
  currency: string;
  status: "pending" | "approved" | "claimed";
  mp_preference_id: string | null;
  mp_payment_id: string | null;
  payer_email: string | null;
  claimed_by: string | null;
  raw_payload: unknown;
}

export function normalizeUuid(raw: string): string | null {
  if (UUID_DASHED_RE.test(raw)) return raw.toLowerCase();
  if (UUID_COMPACT_RE.test(raw)) {
    const s = raw.toLowerCase();
    return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
  }
  return null;
}

export function parseGuestExternalReference(ref: unknown): string | null {
  if (typeof ref !== "string") return null;
  const trimmed = ref.trim();
  if (!trimmed.toLowerCase().startsWith("g-")) return null;
  return normalizeUuid(trimmed.slice(2));
}

export function extractMpPayerEmail(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  const payer = record["payer"] as Record<string, unknown> | undefined;
  const additionalInfo = record["additional_info"] as Record<string, unknown> | undefined;
  const addPayer = additionalInfo?.["payer"] as Record<string, unknown> | undefined;
  const candidate =
    typeof payer?.["email"] === "string"
      ? payer["email"]
      : typeof addPayer?.["email"] === "string"
        ? addPayer["email"]
        : "";
  const clean = candidate.trim().toLowerCase();
  if (!clean || !clean.includes("@") || clean.endsWith("@testuser.com")) {
    return clean && clean.includes("@") ? clean : null;
  }
  return clean;
}

export async function findExistingProfileByEmail(
  supabaseAdmin: SupabaseClient,
  email: string | null,
): Promise<{ id: string; email: string; nombre: string } | null> {
  if (!email) return null;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  const escaped = normalized.replace(/[%_\\]/g, "\\$&");
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("id, email, nombre")
    .ilike("email", escaped)
    .limit(5);
  const match = (data as Array<{ id: string; email: string; nombre: string }> | null)?.find(
    (row) => row.email.trim().toLowerCase() === normalized,
  );
  return match ?? null;
}

export async function creditUserForGuestIntent({
  supabaseAdmin,
  intent,
  userId,
  userEmail,
  userName,
  mpPaymentId,
  amountOverride,
  currencyOverride,
  rawPayload,
}: {
  supabaseAdmin: SupabaseClient;
  intent: GuestPaymentIntentRow;
  userId: string;
  userEmail?: string | null | undefined;
  userName?: string | null | undefined;
  mpPaymentId: string;
  amountOverride?: number | undefined;
  currencyOverride?: string | undefined;
  rawPayload?: unknown;
}): Promise<{ ok: boolean; alreadyClaimed?: boolean; error?: string }> {
  const payerEmail = extractMpPayerEmail(rawPayload) ?? intent.payer_email;

  const { data: claimedRow, error: claimErr } = await supabaseAdmin
    .from("guest_payment_intents")
    .update({
      status: "claimed",
      claimed_by: userId,
      claimed_at: new Date().toISOString(),
      mp_payment_id: mpPaymentId,
      ...(payerEmail ? { payer_email: payerEmail } : {}),
      ...(rawPayload !== undefined ? { raw_payload: rawPayload } : {}),
    })
    .eq("id", intent.id)
    .is("claimed_by", null)
    .in("status", ["pending", "approved"])
    .select("id")
    .maybeSingle();

  if (claimErr) {
    console.error("[MP Guest Claim] Error marcando claim:", claimErr);
    return { ok: false, error: "No se pudo vincular el pago a tu cuenta." };
  }

  if (!claimedRow) {
    return { ok: true, alreadyClaimed: true };
  }

  const finalAmount =
    typeof amountOverride === "number" && amountOverride > 0
      ? amountOverride
      : Number(intent.amount ?? 0);
  const finalCurrency = currencyOverride || intent.currency || "ARS";

  const { error: insertErr } = await supabaseAdmin.from("payments").insert({
    user_id: userId,
    app_slug: intent.app_slug,
    mp_payment_id: mpPaymentId,
    amount: finalAmount,
    currency: finalCurrency,
    status: "approved",
    days_granted: intent.days,
    raw_payload: rawPayload ?? intent.raw_payload,
  });

  if (insertErr && insertErr.code !== "23505") {
    console.error("[MP Guest Claim] Error insertando en payments:", insertErr);
    return { ok: false, error: "No se pudo registrar el comprobante de pago." };
  }

  const { error: grantErr } = await supabaseAdmin.rpc("grant_license_days", {
    p_user_id: userId,
    p_app_slug: intent.app_slug,
    p_days: intent.days,
    p_plan_type: intent.plan_type,
  });

  if (grantErr) {
    console.error("[MP Guest Claim] Error acreditando días:", grantErr);
    return { ok: false, error: "No se pudieron acreditar los días de licencia." };
  }

  await notifyOwnerEvent({
    kind: "suscripcion",
    appSlug: intent.app_slug,
    userEmail: userEmail || payerEmail || userId,
    ...(userName ? { userName } : {}),
    detail: `Pago directo acreditado $${finalAmount} ${finalCurrency} · +${intent.days} días (${intent.plan_type})`,
  });

  return { ok: true };
}
