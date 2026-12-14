import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Check, CreditCard, ShieldCheck, Sparkles } from "lucide-react";
import { APPS_CATALOG, fetchAppsCatalog, formatArs, type AppProduct } from "@/lib/apps-catalog";
import { getPortalSupabase } from "@/lib/supabase-client";

const WHATSAPP_PREGUNTA =
  "https://wa.me/5492664484918?text=Hola%20Maxi%2C%20quiero%20que%20me%20avisen%20cuando%20est%C3%A9%20disponible%20la%20app%20de%20Instalaciones%20El%C3%A9ctricas.";

export function AppsStoreSection() {
  const [catalog, setCatalog] = useState<AppProduct[]>(APPS_CATALOG);

  useEffect(() => {
    void fetchAppsCatalog(getPortalSupabase()).then(setCatalog);
  }, []);

  return (
    <div className="neon-container py-16 sm:py-20">
      <div className="mb-10 max-w-3xl space-y-3">
        <span className="neon-mono-label neon-accent-label">
          APPS WEB PARA PC E INSTALABLES EN MÓVILES (PWA)
        </span>
        <h2 className="neon-section-title">
          Sistemas listos para usar <span>desde tu PC, Android o iPhone.</span>
        </h2>
        <p className="neon-portfolio-intro">
          Apps web rápidas que usás en el navegador o instalás como app nativa en tu celular. Probá
          gratis cada app cuando elijas usarla y administrá tus suscripciones desde{" "}
          <Link to="/mis-apps" className="text-[#d7fe3b] underline underline-offset-4">
            Mis Apps
          </Link>
          .
        </p>
        <div className="flex flex-wrap gap-2 pt-1 text-xs text-white/80">
          <span className="rounded-full border border-[#d7fe3b]/30 bg-[#d7fe3b]/10 px-3 py-1">
            ✓ PDFs sin marca de agua
          </span>
          <span className="rounded-full border border-[#d7fe3b]/30 bg-[#d7fe3b]/10 px-3 py-1">
            ✓ Logo propio de tu empresa
          </span>
          <span className="rounded-full border border-[#d7fe3b]/30 bg-[#d7fe3b]/10 px-3 py-1">
            ✓ Funciones nuevas gratis
          </span>
          <span className="rounded-full border border-[#d7fe3b]/30 bg-[#d7fe3b]/10 px-3 py-1">
            ✓ Instalable en celular (PWA)
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {catalog.map((app) => {
          const disponible = app.status === "available";
          const planPrincipal = app.plans[0];
          const planSecundario = app.plans[1];

          return (
            <article
              key={app.slug}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#111710] p-6 shadow-xl transition-colors hover:border-[#d7fe3b]/40 sm:p-7"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={
                      disponible
                        ? "inline-flex items-center gap-1.5 rounded-full bg-[#d7fe3b]/15 px-3 py-1 text-xs font-semibold text-[#d7fe3b]"
                        : "inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/70"
                    }
                  >
                    <Sparkles size={13} />
                    {disponible ? `${app.trialDays} días gratis al registrarte` : "Próximamente"}
                  </span>
                  <span className="font-mono text-xs text-white/50">
                    {app.appUrl.replace(/^https?:\/\//, "")}
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-white sm:text-2xl">{app.name}</h3>
                  <p className="mt-1 text-sm font-medium text-[#d7fe3b]">{app.tagline}</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/75">{app.description}</p>
                </div>

                <ul className="space-y-2 border-t border-white/10 pt-4 text-sm text-white/85">
                  {app.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check size={16} className="mt-0.5 shrink-0 text-[#d7fe3b]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
                {disponible && planPrincipal ? (
                  <>
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <div>
                        <div className="text-xs uppercase tracking-wider text-white/50">
                          {planPrincipal.label}
                        </div>
                        <div className="text-2xl font-extrabold text-white">
                          {formatArs(planPrincipal.priceArs)}{" "}
                          <span className="text-xs font-normal text-white/60">
                            / {planPrincipal.days} días
                          </span>
                        </div>
                      </div>
                      {planSecundario && (
                        <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-right">
                          <div className="text-[11px] font-semibold text-[#d7fe3b]">
                            {planSecundario.badge}
                          </div>
                          <div className="text-xs text-white/80">
                            {planSecundario.label}:{" "}
                            {planSecundario.regularPriceArs &&
                              planSecundario.regularPriceArs > planSecundario.priceArs && (
                                <span className="mr-1 text-white/45 line-through">
                                  {formatArs(planSecundario.regularPriceArs)}
                                </span>
                              )}
                            <b>{formatArs(planSecundario.priceArs)}</b>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <Link
                        to="/mis-apps"
                        search={{ app: app.slug, mode: "signup" }}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#d7fe3b]/50 bg-[#d7fe3b]/10 px-4 py-3 text-sm font-semibold text-[#d7fe3b] transition-colors hover:bg-[#d7fe3b]/20"
                      >
                        Probar {app.trialDays} días gratis
                        <ArrowUpRight size={16} />
                      </Link>
                      <Link
                        to="/mis-apps"
                        search={{ app: app.slug, plan: planPrincipal.id }}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#d7fe3b] px-4 py-3 text-sm font-bold text-[#0b0f0a] transition-opacity hover:opacity-90"
                      >
                        <CreditCard size={16} />
                        Suscribirme ahora
                      </Link>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-white/50">
                      <ShieldCheck size={13} className="text-[#d7fe3b]" />
                      Activación automática al pagar con Mercado Pago · Cancela cuando quieras
                    </div>
                  </>
                ) : (
                  <a
                    href={WHATSAPP_PREGUNTA}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                  >
                    Avisarme cuando esté disponible
                    <ArrowUpRight size={16} />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
