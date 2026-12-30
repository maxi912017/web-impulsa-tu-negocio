export const MP_GUEST_CLAIM_STORAGE_KEY = "impulsa:mp_claim_id:v1";

export function getStoredMpClaimId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(MP_GUEST_CLAIM_STORAGE_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

export function setStoredMpClaimId(claimId: string): void {
  if (typeof window === "undefined" || !claimId.trim()) return;
  try {
    window.localStorage.setItem(MP_GUEST_CLAIM_STORAGE_KEY, claimId.trim());
  } catch {
    /* ignorar */
  }
}

export function clearStoredMpClaimId(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(MP_GUEST_CLAIM_STORAGE_KEY);
  } catch {
    /* ignorar */
  }
}

/**
 * Inicia el cobro directo en Mercado Pago sin abrir modales de inicio de sesión.
 * Si el usuario ya tiene sesión activa envía el Bearer token para acreditar directo;
 * si no tiene sesión, crea una orden directa de Mercado Pago y guarda el claimId
 * para vincular la licencia apenas ingrese o cree su cuenta luego del pago.
 */
export async function startDirectMpCheckout({
  appSlug,
  planId,
  accessToken,
}: {
  appSlug: string;
  planId: string;
  accessToken?: string | null | undefined;
}): Promise<void> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (accessToken && accessToken.trim()) {
    headers["Authorization"] = `Bearer ${accessToken.trim()}`;
  }

  const res = await fetch("/api/mp/checkout", {
    method: "POST",
    headers,
    body: JSON.stringify({ appSlug, planId }),
  });

  const rawText = await res.text();
  let data: { ok?: boolean; initPoint?: string; claimId?: string; error?: string } = {};
  try {
    data = JSON.parse(rawText) as {
      ok?: boolean;
      initPoint?: string;
      claimId?: string;
      error?: string;
    };
  } catch {
    throw new Error(`El servidor respondió un error inesperado (HTTP ${res.status}).`);
  }

  if (!res.ok || !data.ok || !data.initPoint) {
    throw new Error(data.error || "No se pudo iniciar el pago en Mercado Pago.");
  }

  if (data.claimId) {
    setStoredMpClaimId(data.claimId);
  }

  window.location.href = data.initPoint;
}
