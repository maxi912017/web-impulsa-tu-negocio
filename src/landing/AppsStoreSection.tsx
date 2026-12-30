import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  LayoutGrid,
  Sparkles,
} from "lucide-react";
import {
  APP_DETAILED_FEATURES,
  APP_PREVIEWS,
  APP_TAGLINE_OVERRIDES,
  AppPreviewGallery,
} from "@/components/AppPreviewGallery";
import { MercadoPagoBadge, MercadoPagoButton } from "@/components/MercadoPagoButton";
import { APPS_CATALOG, fetchAppsCatalog, formatArs, type AppProduct } from "@/lib/apps-catalog";
import { startDirectMpCheckout } from "@/lib/mp-direct-checkout";
import { getPortalSupabase } from "@/lib/supabase-client";

const WHATSAPP_PREGUNTA =
  "https://wa.me/5492664484918?text=Hola%20Impulsa%20Tu%20Negocio%2C%20quiero%20que%20me%20avisen%20cuando%20est%C3%A9%20disponible%20esta%20nueva%20app.";

const WHATSAPP_APP_MEDIDA =
  "https://wa.me/5492664484918?text=Hola%20Impulsa%20Tu%20Negocio%2C%20quiero%20consultar%20por%20una%20App%20o%20Sistema%20a%20medida%20para%20mi%20negocio.";

export function AppsStoreSection() {
  const [catalog, setCatalog] = useState<AppProduct[]>(APPS_CATALOG);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [payingSlug, setPayingSlug] = useState<string | null>(null);

  useEffect(() => {
    void fetchAppsCatalog(getPortalSupabase()).then(setCatalog);
  }, []);

  const toggleExpand = (slug: string) =>
    setExpandedCards((prev) => ({ ...prev, [slug]: !prev[slug] }));

  const handleDirectMpPay = async (appSlug: string, planId: string) => {
    setPayingSlug(appSlug);
    try {
      const sb = getPortalSupabase();
      const sessionRes = sb ? await sb.auth.getSession() : null;
      await startDirectMpCheckout({
        appSlug,
        planId,
        accessToken: sessionRes?.data.session?.access_token,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al conectar con Mercado Pago.");
      setPayingSlug(null);
    }
  };

  return (
    <div className="neon-container py-16 sm:py-20">
      <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="max-w-3xl space-y-3">
          <span className="neon-mono-label neon-accent-label">
            CATÁLOGO MIS APPS · APPS WEB PARA PC E INSTALABLES EN CELULAR (PWA)
          </span>
          <h2 className="neon-section-title">
            Apps listas para probar gratis <span>hoy mismo en PC, Android o iPhone.</span>
          </h2>
          <p className="neon-portfolio-intro">
            Con <b>una sola cuenta</b> podés probar todas nuestras aplicaciones web e instalarlas en
            tu celular como app nativa. El período de prueba gratis arranca recién cuando abrís cada
            app por primera vez.
          </p>
          <div className="flex flex-wrap gap-2 pt-1 text-xs text-white/85">
            <span className="rounded-full border border-[#d7fe3b]/30 bg-[#d7fe3b]/10 px-3 py-1">
              ✓ Prueba gratis sin tarjeta
            </span>
            <span className="rounded-full border border-[#d7fe3b]/30 bg-[#d7fe3b]/10 px-3 py-1">
              ✓ 1 sola cuenta para todas las apps
            </span>
            <span className="rounded-full border border-[#d7fe3b]/30 bg-[#d7fe3b]/10 px-3 py-1">
              ✓ Premium: sin marca de agua + tu logo propio
            </span>
            <span className="rounded-full border border-[#d7fe3b]/30 bg-[#d7fe3b]/10 px-3 py-1">
              ✓ Soporte directo por WhatsApp
            </span>
          </div>
        </div>

        <Link
          to="/mis-apps"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#d7fe3b]/45 bg-[#d7fe3b]/10 px-5 py-3 text-sm font-bold !text-[#d7fe3b] transition hover:bg-[#d7fe3b]/20"
        >
          <LayoutGrid size={17} />
          Abrir mi panel Mis Apps
          <ArrowUpRight size={16} />
        </Link>
      </div>

      <div className="grid gap-7 lg:grid-cols-2">
        {catalog.map((app) => {
          const disponible = app.status === "available";
          const planPrincipal = app.plans[0];
          const planSecundario = app.plans[1];
          const slides = APP_PREVIEWS[app.slug] ?? [];
          const tagline = APP_TAGLINE_OVERRIDES[app.slug] ?? app.tagline;
          const fullFeatures = APP_DETAILED_FEATURES[app.slug] ?? app.features;
          const expanded = Boolean(expandedCards[app.slug]);
          const visibleFeatures = expanded ? fullFeatures : fullFeatures.slice(0, 4);

          return (
            <article
              key={app.slug}
              className="flex min-w-0 flex-col justify-between rounded-2xl border border-white/10 bg-[#111710]/95 p-5 shadow-xl transition-colors hover:border-[#d7fe3b]/45 sm:p-7"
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
                    {disponible ? `${app.trialDays} días de prueba gratis` : "Próximamente"}
                  </span>
                  <span className="font-mono text-xs text-white/50">
                    {app.appUrl.replace(/^https?:\/\//, "")}
                  </span>
                </div>

                {slides.length > 0 && <AppPreviewGallery slides={slides} appName={app.shortName} />}

                <div>
                  <h3 className="text-xl font-bold text-white sm:text-2xl">{app.name}</h3>
                  <p className="mt-1 text-sm font-medium text-[#d7fe3b]">{tagline}</p>
                </div>

                <ul className="space-y-2 border-t border-white/10 pt-4 text-sm text-white/85">
                  {visibleFeatures.map((f) => (
                    <li key={f} className="flex items-start gap-2 leading-snug">
                      <Check size={16} className="mt-0.5 shrink-0 text-[#d7fe3b]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                {fullFeatures.length > 4 && (
                  <button
                    type="button"
                    onClick={() => toggleExpand(app.slug)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#d7fe3b] hover:underline"
                  >
                    {expanded ? (
                      <>
                        Ver menos <ChevronUp size={14} />
                      </>
                    ) : (
                      <>
                        Ver todas las funciones ({fullFeatures.length}) <ChevronDown size={14} />
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
                {disponible && planPrincipal ? (
                  <>
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <div>
                        <div className="text-xs uppercase tracking-wider text-white/50">
                          {planPrincipal.label} (Plan Premium)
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

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Link
                        to="/mis-apps"
                        search={{ app: app.slug, action: "trial" }}
                        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#d7fe3b]/50 bg-[#d7fe3b]/10 px-4 py-3 text-sm font-bold !text-[#d7fe3b] transition-colors hover:bg-[#d7fe3b]/20"
                      >
                        <span>Probar {app.trialDays} días gratis</span>
                        <ArrowUpRight size={16} />
                      </Link>
                      <MercadoPagoButton
                        loading={payingSlug === app.slug}
                        onClick={() => void handleDirectMpPay(app.slug, planPrincipal.id)}
                        label="Pagar con Mercado Pago"
                      />
                    </div>
                    <MercadoPagoBadge className="w-full justify-center" text="Activación instantánea · Sin débitos sorpresa" />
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

      {/* Puente directo hacia Desarrollo de Apps y Sistemas a Medida */}
      <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-2xl border border-[#d7fe3b]/35 bg-gradient-to-r from-[#131c10] via-[#10160e] to-[#162011] p-6 sm:p-8 lg:flex-row lg:items-center">
        <div className="max-w-2xl space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d7fe3b]/15 px-3 py-1 text-xs font-semibold text-[#d7fe3b]">
            <Code2 size={14} /> DESARROLLO DE APPS Y SISTEMAS A MEDIDA
          </span>
          <h3 className="text-xl font-extrabold text-white sm:text-2xl">
            ¿Necesitás una app propia o un sistema exclusivo para tu rubro?
          </h3>
          <p className="text-sm leading-relaxed text-white/75">
            Creamos aplicaciones web e instalables en celular (PWA) con la identidad de tu empresa:
            calculadoras técnicas, presupuestos en PDF con tu logo, turnos, gestión de clientes,
            stock, cobros e Inteligencia Artificial integrada.
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-3 lg:w-auto">
          <a
            href={WHATSAPP_APP_MEDIDA}
            target="_blank"
            rel="noreferrer"
            className="neon-lime-btn inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold !text-[#070d02] transition-transform hover:-translate-y-0.5 lg:flex-initial"
          >
            <span>Cotizar mi App a medida</span>
            <ArrowUpRight size={16} />
          </a>
          <a
            href="#servicios"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold !text-white transition hover:bg-white/10 lg:flex-initial"
          >
            Ver Páginas Web y Servicios
          </a>
        </div>
      </div>
    </div>
  );
}
