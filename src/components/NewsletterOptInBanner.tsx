import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BellRing, Mail, Sparkles, X } from "lucide-react";

const DISMISSED_KEY_PREFIX = "impulsa:newsletter_prompt_done:v1:";

export function NewsletterOptInBanner({
  accessToken,
  userId,
  appSlug,
}: {
  accessToken: string;
  userId: string;
  appSlug?: string | undefined;
}) {
  const [visible, setVisible] = useState(false);
  const [wantsUpdates, setWantsUpdates] = useState(true);
  const [wantsPromos, setWantsPromos] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!accessToken || !userId || typeof window === "undefined") return;
    try {
      if (window.localStorage.getItem(`${DISMISSED_KEY_PREFIX}${userId}`)) return;
    } catch {
      /* ignorar */
    }

    let cancelled = false;
    void fetch("/api/newsletter/subscribe", {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
      .then((r) => r.json())
      .then((data: { ok?: boolean; answered?: boolean }) => {
        if (cancelled) return;
        if (data?.ok && data.answered) {
          try {
            window.localStorage.setItem(`${DISMISSED_KEY_PREFIX}${userId}`, "1");
          } catch {
            /* ignorar */
          }
        } else {
          setVisible(true);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [accessToken, userId]);

  if (!visible) return null;

  const guardarPreferencia = async (accept: boolean) => {
    setSaving(true);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          ...(appSlug ? { appSlug } : {}),
          wantsUpdates: accept ? wantsUpdates : false,
          wantsPromos: accept ? wantsPromos : false,
          source: "mis_apps_prompt",
        }),
      });
      if (res.ok) {
        try {
          window.localStorage.setItem(`${DISMISSED_KEY_PREFIX}${userId}`, "1");
        } catch {
          /* ignorar */
        }
        setVisible(false);
        if (accept && (wantsUpdates || wantsPromos)) {
          toast.success("¡Listo! Te avisaremos por mail ante nuevas versiones o descuentos.");
        }
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-label="Suscripción a avisos y promociones"
      className="relative rounded-2xl border border-[#d7fe3b]/35 bg-gradient-to-r from-[#141e11] via-[#111710] to-[#0f171c] p-4 shadow-lg sm:p-5"
    >
      <button
        type="button"
        onClick={() => void guardarPreferencia(false)}
        className="absolute right-3 top-3 rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white"
        aria-label="Cerrar aviso"
      >
        <X size={16} />
      </button>

      <div className="flex flex-col gap-4 pr-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#d7fe3b]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#d7fe3b]">
            <BellRing size={12} /> Avisos por correo
          </div>
          <h3 className="text-sm font-bold text-white sm:text-base">
            ¿Querés recibir avisos de nuevas versiones, funciones y descuentos por mail?
          </h3>
          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs text-white/80">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={wantsUpdates}
                onChange={(e) => setWantsUpdates(e.target.checked)}
                className="h-4 w-4 accent-[#d7fe3b]"
              />
              <span>Avisos de nuevas versiones y funciones</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={wantsPromos}
                onChange={(e) => setWantsPromos(e.target.checked)}
                className="h-4 w-4 accent-[#d7fe3b]"
              />
              <span>Promociones y descuentos exclusivos</span>
            </label>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void guardarPreferencia(false)}
            className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white/80 hover:bg-white/10 disabled:opacity-50"
          >
            Ahora no
          </button>
          <button
            type="button"
            disabled={saving || (!wantsUpdates && !wantsPromos)}
            onClick={() => void guardarPreferencia(true)}
            className="neon-lime-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold !text-[#070d02] disabled:opacity-50"
          >
            <Mail size={14} />
            <span>{saving ? "Guardando…" : "Sí, avisarme por mail"}</span>
            <Sparkles size={13} />
          </button>
        </div>
      </div>
    </section>
  );
}
