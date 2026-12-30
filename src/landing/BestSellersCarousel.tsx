import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Code2,
  CreditCard,
  LayoutGrid,
  Monitor,
  Quote,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
} from "lucide-react";
import { AppPreviewGallery } from "@/components/AppPreviewGallery";
import { MercadoPagoBadge, MercadoPagoButton } from "@/components/MercadoPagoButton";
import { APPS_CATALOG, fetchAppsCatalog, formatArs, type AppProduct } from "@/lib/apps-catalog";
import { startDirectMpCheckout } from "@/lib/mp-direct-checkout";
import { STORE_SHOWCASE, type StoreCategory } from "@/lib/store-showcase";
import { getPortalSupabase } from "@/lib/supabase-client";

const WHATSAPP_WAITLIST = (appName: string) =>
  `https://wa.me/5492664484918?text=${encodeURIComponent(
    `Hola Impulsa Tu Negocio, quiero que me avisen cuando esté disponible ${appName}.`,
  )}`;

const WHATSAPP_APP_MEDIDA =
  "https://wa.me/5492664484918?text=Hola%20Impulsa%20Tu%20Negocio%2C%20quiero%20sugerir%20una%20app%20o%20cotizar%20un%20sistema%20a%20medida%20para%20mi%20rubro.";

type FilterKey = "all" | StoreCategory | "coming_soon";

const STORE_REVIEWS = [
  {
    quote:
      "Con ObraPro dejé de pasar presupuestos en notas de voz. Cargo las medidas en la obra, reviso la lista para el corralón y mando el PDF con mi logo en 1 minuto.",
    author: "Alexis R.",
    role: "Maestro Mayor de Obra · La Pampa",
    product: "ObraPro",
  },
  {
    quote:
      "Los esquemas unifilares me llevan 5 minutos en vez de abrir CAD. Se ven súper prolijos impresos y los exporto directo desde la compu o el celular.",
    author: "Martín G.",
    role: "Electricista Instalador · San Luis",
    product: "Unifilares AEA",
  },
  {
    quote:
      "Me encantó que puedo probar gratis sin poner tarjeta y si tengo una duda me responden directo por WhatsApp. Una sola cuenta para todo es comodísimo.",
    author: "Diego L.",
    role: "Contratista General · Córdoba",
    product: "ObraPro + Unifilares",
  },
];

export function BestSellersCarousel() {
  const [catalog, setCatalog] = useState<AppProduct[]>(APPS_CATALOG);
  const [filter, setFilter] = useState<FilterKey>("all");
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");
  const [payingSlug, setPayingSlug] = useState<string | null>(null);
  const settleTimerRef = useRef<number | null>(null);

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

  useEffect(() => {
    void fetchAppsCatalog(getPortalSupabase()).then(setCatalog);
  }, []);

  const filtered = useMemo(() => {
    if (filter === "all") return catalog;
    if (filter === "coming_soon") return catalog.filter((a) => a.status === "coming_soon");
    return catalog.filter((a) => STORE_SHOWCASE[a.slug]?.category === filter);
  }, [catalog, filter]);

  const computeNearestSlide = useCallback(() => {
    const track = trackRef.current;
    if (!track) return 0;
    const children = Array.from(track.children) as HTMLElement[];
    if (children.length === 0) return 0;
    const trackLeft = track.getBoundingClientRect().left;
    let bestIdx = 0;
    let bestDist = Infinity;
    children.forEach((el, idx) => {
      const dist = Math.abs(el.getBoundingClientRect().left - trackLeft);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, []);

  const scrollToSlide = useCallback(
    (targetIdx: number) => {
      const track = trackRef.current;
      if (!track) return;
      const children = Array.from(track.children) as HTMLElement[];
      const clamped = Math.max(0, Math.min(children.length - 1, targetIdx));
      const el = children[clamped];
      if (!el) return;
      const delta = el.getBoundingClientRect().left - track.getBoundingClientRect().left;
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      track.scrollBy({ left: delta, behavior: prefersReduced ? "auto" : "smooth" });
      setActiveIndex(clamped);
      setStatusMsg(`Mostrando producto ${clamped + 1} de ${children.length}`);
    },
    [],
  );

  const handleScroll = () => {
    if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(() => {
      const idx = computeNearestSlide();
      setActiveIndex(idx);
      setStatusMsg(`Producto ${idx + 1} de ${filtered.length}`);
    }, 120);
  };

  useEffect(() => {
    setActiveIndex(0);
    if (trackRef.current) trackRef.current.scrollTo({ left: 0, behavior: "auto" });
  }, [filter]);

  const filterButtons: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: "Todas las apps", count: catalog.length },
    {
      key: "construccion",
      label: "Construcción",
      count: catalog.filter((a) => STORE_SHOWCASE[a.slug]?.category === "construccion").length,
    },
    {
      key: "electricidad",
      label: "Electricidad",
      count: catalog.filter((a) => STORE_SHOWCASE[a.slug]?.category === "electricidad").length,
    },
    {
      key: "coming_soon",
      label: "Próximos lanzamientos",
      count: catalog.filter((a) => a.status === "coming_soon").length,
    },
  ];

  return (
    <div className="neon-container py-16 sm:py-20">
      <div className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="max-w-3xl space-y-3">
          <span className="neon-mono-label neon-accent-label">
            TIENDA ONLINE · MÁS VENDIDOS Y ECOSISTEMA EN EXPANSIÓN
          </span>
          <h2 className="neon-section-title">
            Elegí tu herramienta y <span>probalá gratis hoy mismo.</span>
          </h2>
          <p className="neon-portfolio-intro">
            Todas nuestras apps funcionan en <b>PC, Android y iPhone</b> con una sola cuenta. Hoy
            podés activar <b>ObraPro</b>, <b>ElectroPro (Cálculos AEA + IA)</b> y{" "}
            <b>Esquemas Unifilares</b> al instante, y estamos sumando nuevas herramientas cada mes.
          </p>
        </div>

        <Link
          to="/mis-apps"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#d7fe3b]/45 bg-[#d7fe3b]/10 px-5 py-3 text-sm font-bold !text-[#d7fe3b] transition hover:bg-[#d7fe3b]/20"
        >
          <LayoutGrid size={17} />
          Abrir panel Mis Apps
          <ArrowUpRight size={16} />
        </Link>
      </div>

      {/* Filtros por rubro + controles de carrusel */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar apps por rubro">
          {filterButtons.map((btn) => (
            <button
              key={btn.key}
              type="button"
              onClick={() => setFilter(btn.key)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === btn.key
                  ? "border-[#d7fe3b] bg-[#d7fe3b] text-[#070d02]"
                  : "border-white/15 bg-white/5 text-white/80 hover:border-white/35 hover:text-white"
              }`}
            >
              {btn.label} <span className="opacity-70">({btn.count})</span>
            </button>
          ))}
        </div>

        {filtered.length > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Producto anterior"
              onClick={() => scrollToSlide(activeIndex === 0 ? filtered.length - 1 : activeIndex - 1)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#111710] text-white transition hover:border-[#d7fe3b] hover:text-[#d7fe3b] focus-visible:outline-2 focus-visible:outline-[#d7fe3b]"
              style={{ touchAction: "manipulation" }}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              aria-label="Siguiente producto"
              onClick={() => scrollToSlide((activeIndex + 1) % filtered.length)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#111710] text-white transition hover:border-[#d7fe3b] hover:text-[#d7fe3b] focus-visible:outline-2 focus-visible:outline-[#d7fe3b]"
              style={{ touchAction: "manipulation" }}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Carrusel nativo accesible con scroll snap */}
      <section
        aria-roledescription="carousel"
        aria-label="Catálogo de apps más vendidas"
        className="relative"
      >
        <div
          ref={trackRef}
          onScroll={handleScroll}
          tabIndex={0}
          role="group"
          aria-label="Productos de la tienda"
          className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 outline-none"
          style={{ overscrollBehaviorX: "contain", touchAction: "manipulation" }}
        >
          {filtered.map((app, idx) => {
            const meta = STORE_SHOWCASE[app.slug];
            const disponible = app.status === "available";
            const planPrincipal = app.plans[0];
            const planSecundario = app.plans[1];
            const slides = meta?.slides ?? [];
            const isStar = Boolean(meta?.isStar);

            return (
              <article
                key={app.slug}
                role="group"
                aria-roledescription="slide"
                aria-label={`${idx + 1} de ${filtered.length}: ${app.shortName}`}
                className={`flex w-[90%] max-w-[90vw] min-w-0 shrink-0 snap-start flex-col justify-between rounded-2xl border p-4 shadow-xl transition sm:w-[70%] sm:p-5 lg:w-[46%] ${
                  isStar
                    ? "border-[#d7fe3b]/55 bg-gradient-to-b from-[#172112] to-[#0f140d]"
                    : disponible
                      ? "border-white/15 bg-[#111710] hover:border-[#d7fe3b]/40"
                      : "border-white/10 bg-[#0d110c]/90"
                }`}
              >
                <div className="space-y-4">
                  {/* Cinta superior + calificación */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold tracking-wide ${
                        isStar
                          ? "bg-[#d7fe3b] text-[#070d02]"
                          : disponible
                            ? "border border-[#d7fe3b]/40 bg-[#d7fe3b]/15 text-[#d7fe3b]"
                            : "border border-white/15 bg-white/5 text-white/65"
                      }`}
                    >
                      {meta?.badge ?? (disponible ? `${app.trialDays} días gratis` : "Próximamente")}
                    </span>

                    {disponible && meta && (
                      <div className="flex items-center gap-1.5 text-xs text-white/85">
                        <span className="inline-flex items-center gap-0.5 text-[#d7fe3b]">
                          <Star size={13} fill="#d7fe3b" />
                          <b>{meta.rating.toFixed(1)}</b>
                        </span>
                        <span className="text-white/50">· {meta.socialCount}</span>
                      </div>
                    )}
                  </div>

                  {/* Fotos reales */}
                  {slides.length > 0 ? (
                    <AppPreviewGallery slides={slides.slice(0, 4)} appName={app.shortName} />
                  ) : (
                    <div className="flex aspect-[16/10] w-full flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-black/40 p-6 text-center">
                      <span className="mb-2 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#d7fe3b]/30 bg-[#d7fe3b]/10 text-[#d7fe3b]">
                        <Sparkles size={22} />
                      </span>
                      <p className="text-sm font-bold text-white">{meta?.categoryLabel ?? "Nuevo lanzamiento"}</p>
                      <p className="mt-1 max-w-xs text-xs text-white/60">
                        Sumate a la lista de espera para recibir acceso anticipado y precio fundador.
                      </p>
                    </div>
                  )}

                  {/* Título y promesa */}
                  <div>
                    <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] text-white/55">
                      <span className="inline-flex items-center gap-1">
                        <Monitor size={12} /> PC
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Smartphone size={12} /> Android / iPhone (PWA)
                      </span>
                      {disponible && (
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-white/80">
                          {app.trialDays} días gratis
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl font-extrabold text-white">{app.name}</h3>
                    <p className="mt-1 text-sm leading-snug text-white/75">
                      {meta?.taglineOverride ?? app.tagline}
                    </p>
                  </div>

                  {/* Prueba social integrada */}
                  {meta?.testimonial && (
                    <div className="rounded-xl border border-white/10 bg-black/35 p-3.5 text-xs">
                      <div className="flex items-start gap-2">
                        <Quote size={14} className="mt-0.5 shrink-0 text-[#d7fe3b]" />
                        <div className="space-y-1">
                          <p className="italic leading-relaxed text-white/85">
                            “{meta.testimonial.quote}”
                          </p>
                          <p className="font-semibold text-white/60">
                            — {meta.testimonial.author}, {meta.testimonial.role}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Precio y CTAs */}
                <div className="mt-5 space-y-3 border-t border-white/10 pt-4">
                  {disponible && planPrincipal ? (
                    <>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <span className="block text-[11px] uppercase tracking-wider text-white/50">
                            {planPrincipal.label}
                          </span>
                          <span className="text-2xl font-extrabold text-white">
                            {formatArs(planPrincipal.priceArs)}{" "}
                            <span className="text-xs font-normal text-white/60">
                              / {planPrincipal.days} días
                            </span>
                          </span>
                        </div>
                        {planSecundario && (
                          <div className="rounded-lg border border-[#d7fe3b]/25 bg-[#d7fe3b]/10 px-2.5 py-1 text-right text-[11px]">
                            <span className="block font-bold text-[#d7fe3b]">
                              {planSecundario.badge ?? "Pack ahorro"}
                            </span>
                            <span className="text-white/85">
                              {planSecundario.label}: <b>{formatArs(planSecundario.priceArs)}</b>
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <Link
                          to="/apps/$slug"
                          params={{ slug: app.slug }}
                          className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-bold text-white transition hover:border-[#d7fe3b]/60 hover:text-[#d7fe3b]"
                        >
                          <span>Ver fotos y detalles</span>
                          <ArrowUpRight size={15} />
                        </Link>
                        <Link
                          to="/mis-apps"
                          search={{ app: app.slug, action: "trial" }}
                          className="neon-lime-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-extrabold !text-[#070d02] transition hover:-translate-y-0.5"
                        >
                          <CreditCard size={15} />
                          <span>Probar gratis</span>
                        </Link>
                      </div>
                      <MercadoPagoButton
                        loading={payingSlug === app.slug}
                        onClick={() => void handleDirectMpPay(app.slug, planPrincipal.id)}
                        label="Pagar con Mercado Pago"
                        amountLabel={formatArs(planPrincipal.priceArs)}
                      />
                      <MercadoPagoBadge className="w-full justify-center" text="Pago seguro con Mercado Pago · Sin débitos sorpresa" />
                    </>
                  ) : (
                    <a
                      href={WHATSAPP_WAITLIST(app.shortName)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:border-[#d7fe3b]/50 hover:text-[#d7fe3b]"
                    >
                      <span>Avisarme cuando salga</span>
                      <ArrowUpRight size={15} />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Marcadores inferiores accesibles */}
        {filtered.length > 1 && (
          <nav className="mt-2 flex items-center justify-center gap-2" aria-label="Elegir producto">
            {filtered.map((app, i) => (
              <button
                key={app.slug}
                type="button"
                aria-label={`Ir a ${app.shortName}`}
                aria-current={i === activeIndex ? "true" : undefined}
                onClick={() => scrollToSlide(i)}
                className={`h-2.5 rounded-full border transition-all ${
                  i === activeIndex
                    ? "w-8 border-[#d7fe3b] bg-[#d7fe3b]"
                    : "w-2.5 border-white/40 bg-white/20 hover:bg-white/50"
                }`}
              />
            ))}
          </nav>
        )}
        <p className="sr-only" role="status" aria-live="polite">
          {statusMsg}
        </p>
      </section>

      {/* Pruebas sociales enfocadas en las apps */}
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {STORE_REVIEWS.map((rev) => (
          <div
            key={rev.author}
            className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#10150f]/90 p-5"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-0.5 text-[#d7fe3b]" aria-label="5 de 5 estrellas">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={13} fill="#d7fe3b" />
                  ))}
                </div>
                <span className="rounded-full border border-[#d7fe3b]/30 bg-[#d7fe3b]/10 px-2 py-0.5 text-[10px] font-bold text-[#d7fe3b]">
                  {rev.product}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-white/85">“{rev.quote}”</p>
            </div>
            <div className="mt-3 border-t border-white/10 pt-2.5 text-xs">
              <strong className="text-white">{rev.author}</strong>
              <span className="block text-[11px] text-white/55">{rev.role}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Garantías + CTA Apps a Medida */}
      <div className="mt-8 grid gap-4 lg:grid-cols-12">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/35 px-5 py-4 text-xs text-white/80 lg:col-span-7">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck size={16} className="text-[#d7fe3b]" /> Prueba gratis sin tarjeta
          </span>
          <span className="inline-flex items-center gap-2">
            <ShieldCheck size={16} className="text-[#d7fe3b]" /> Mercado Pago sin débitos sorpresa
          </span>
          <span className="inline-flex items-center gap-2">
            <ShieldCheck size={16} className="text-[#d7fe3b]" /> Soporte directo WhatsApp
          </span>
        </div>

        <a
          href={WHATSAPP_APP_MEDIDA}
          target="_blank"
          rel="noreferrer"
          className="group flex items-center justify-between gap-3 rounded-2xl border border-[#d7fe3b]/30 bg-[#121a0f] px-5 py-4 text-sm transition hover:border-[#d7fe3b] lg:col-span-5"
        >
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#d7fe3b]/15 text-[#d7fe3b]">
              <Code2 size={18} />
            </span>
            <div>
              <strong className="block text-sm text-white">¿Falta una app para tu rubro?</strong>
              <span className="text-xs text-white/65">
                Sugerila o cotizá tu sistema propio a medida.
              </span>
            </div>
          </div>
          <ArrowUpRight size={18} className="shrink-0 text-[#d7fe3b] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </a>
      </div>
    </div>
  );
}
