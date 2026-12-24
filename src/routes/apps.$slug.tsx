import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarClock,
  Check,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Loader2,
  MessageCircle,
  Monitor,
  Quote,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  XCircle,
} from "lucide-react";
import { AppPreviewGallery } from "@/components/AppPreviewGallery";
import { APPS_CATALOG, fetchAppsCatalog, formatArs, type AppProduct } from "@/lib/apps-catalog";
import { SITE_URL } from "@/lib/seo-schema";
import { STORE_SHOWCASE, type PreviewDeviceType } from "@/lib/store-showcase";
import { getPortalSupabase } from "@/lib/supabase-client";

const PENDING_INTENT_KEY = "impulsa:pending_app_intent:v1";

export const Route = createFileRoute("/apps/$slug")({
  head: ({ params }) => {
    const app = APPS_CATALOG.find((a) => a.slug === params.slug);
    const meta = STORE_SHOWCASE[params.slug];
    const title = app
      ? `${app.shortName} | ${meta?.categoryLabel ?? "App"} — Impulsa Tu Negocio`
      : "App | Impulsa Tu Negocio";
    const desc =
      meta?.taglineOverride ??
      app?.tagline ??
      "Probá nuestras apps profesionales para PC y celular sin tarjeta.";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/apps/${params.slug}` }],
    };
  },
  component: ProductDetailPage,
});

interface LicenseRow {
  app_slug: string;
  status: "active" | "trialing" | "expired";
  plan_type: "trial" | "mensual" | "pago_unico";
  expires_at: string | null;
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.6 7.5l3.2 2.3C7.7 7.7 9.7 6.3 12 6.3c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.4 5z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.5c2.6 0 4.8-.9 6.4-2.3l-3-2.5c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.5 3.1 4.9 5.4 8.8 5.4z"
      />
      <path
        fill="#4285F4"
        d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.3-1 2.4-2.1 3.1l3 2.5c1.8-1.6 2.8-4.1 2.8-7.9z"
      />
    </svg>
  );
}

function calcDaysLeft(expiresAt: string | null): number | null {
  if (!expiresAt) return null;
  const ms = Date.parse(expiresAt);
  if (!Number.isFinite(ms)) return 0;
  return Math.max(0, Math.ceil((ms - Date.now()) / 86_400_000));
}

function isLicenseValid(lic: LicenseRow | null): boolean {
  if (!lic) return false;
  if (lic.status !== "active" && lic.status !== "trialing") return false;
  if (lic.plan_type === "pago_unico" && lic.expires_at === null) return true;
  if (!lic.expires_at) return false;
  return Date.parse(lic.expires_at) > Date.now();
}

function ProductDetailPage() {
  const { slug } = Route.useParams();
  const [catalog, setCatalog] = useState<AppProduct[]>(APPS_CATALOG);
  const [session, setSession] = useState<Session | null>(null);
  const [license, setLicense] = useState<LicenseRow | null>(null);
  const [deviceFilter, setDeviceFilter] = useState<"all" | PreviewDeviceType>("all");
  const [selectedPlanId, setSelectedPlanId] = useState<string>("");
  const [activatingTrial, setActivatingTrial] = useState(false);
  const [paying, setPaying] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<"trial" | "buy" | null>(null);
  const [modoAuth, setModoAuth] = useState<"login" | "signup">("signup");
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const app = useMemo(() => catalog.find((a) => a.slug === slug), [catalog, slug]);
  const meta = STORE_SHOWCASE[slug];
  const otrosProductos = useMemo(
    () => catalog.filter((a) => a.slug !== slug && a.status === "available"),
    [catalog, slug],
  );

  useEffect(() => {
    if (app?.plans[0] && !selectedPlanId) {
      setSelectedPlanId(app.plans[0].id);
    }
  }, [app, selectedPlanId]);

  const loadLicense = useCallback(
    async (activeSession: Session | null) => {
      const sb = getPortalSupabase();
      if (!sb || !activeSession?.user) {
        setLicense(null);
        return;
      }
      const { data } = await sb
        .from("user_licenses")
        .select("app_slug, status, plan_type, expires_at")
        .eq("user_id", activeSession.user.id)
        .eq("app_slug", slug)
        .maybeSingle();
      setLicense((data as LicenseRow | null) ?? null);
    },
    [slug],
  );

  const runActivateTrial = useCallback(
    async (activeSession: Session) => {
      setActivatingTrial(true);
      try {
        const res = await fetch("/api/trial/activate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${activeSession.access_token}`,
          },
          body: JSON.stringify({ appSlug: slug }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          trial_days?: number;
          reason?: string;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          const msgByReason: Record<string, string> = {
            already_used: "Ya utilizaste tu prueba gratuita para esta app.",
            email_already_claimed: "Este correo ya utilizó la prueba gratuita de esta app.",
            disposable_email: "No se permiten correos temporales para pruebas gratuitas.",
            ip_limit_reached: "Se alcanzó el límite de pruebas desde esta conexión.",
          };
          toast.error((data.reason && msgByReason[data.reason]) || data.error || "No se pudo activar.");
          return;
        }
        toast.success(`¡Prueba gratis activada por ${data.trial_days ?? app?.trialDays ?? 3} días!`);
        await loadLicense(activeSession);
      } catch {
        toast.error("Error al activar la prueba gratis.");
      } finally {
        setActivatingTrial(false);
      }
    },
    [slug, app?.trialDays, loadLicense],
  );

  const runCheckout = useCallback(
    async (activeSession: Session, planId: string) => {
      setPaying(true);
      try {
        const res = await fetch("/api/mp/checkout", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${activeSession.access_token}`,
          },
          body: JSON.stringify({ appSlug: slug, planId }),
        });
        const data = (await res.json()) as { ok?: boolean; initPoint?: string; error?: string };
        if (!res.ok || !data.ok || !data.initPoint) {
          throw new Error(data.error || "No se pudo iniciar el pago.");
        }
        window.location.href = data.initPoint;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Error al conectar con Mercado Pago.");
        setPaying(false);
      }
    },
    [slug],
  );

  useEffect(() => {
    const sb = getPortalSupabase();
    void fetchAppsCatalog(sb).then(setCatalog);
    if (!sb) return;
    void sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      void loadLicense(data.session);
    });
    const { data: listener } = sb.auth.onAuthStateChange((_ev, nextSession) => {
      setSession(nextSession);
      void loadLicense(nextSession);
      if (nextSession) {
        setAuthModalOpen(false);
        try {
          const raw = window.localStorage.getItem(PENDING_INTENT_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as { slug?: string; action?: "trial" | "buy"; planId?: string };
            window.localStorage.removeItem(PENDING_INTENT_KEY);
            if (parsed.slug === slug && parsed.action === "trial") {
              void runActivateTrial(nextSession);
            } else if (parsed.slug === slug && parsed.action === "buy" && parsed.planId) {
              void runCheckout(nextSession, parsed.planId);
            }
          }
        } catch {
          /* ignorar */
        }
      }
    });
    return () => listener.subscription.unsubscribe();
  }, [slug, loadLicense, runActivateTrial, runCheckout]);

  const handleTrialClick = () => {
    if (!session) {
      setPendingAction("trial");
      setModoAuth("signup");
      setAuthModalOpen(true);
      return;
    }
    void runActivateTrial(session);
  };

  const handleBuyClick = () => {
    const planId = selectedPlanId || app?.plans[0]?.id;
    if (!planId) return;
    if (!session) {
      setPendingAction("buy");
      setModoAuth("login");
      setAuthModalOpen(true);
      return;
    }
    void runCheckout(session, planId);
  };

  const handleGoogleAuth = async () => {
    const sb = getPortalSupabase();
    if (!sb) return;
    setSubmittingAuth(true);
    try {
      if (pendingAction) {
        window.localStorage.setItem(
          PENDING_INTENT_KEY,
          JSON.stringify({ slug, action: pendingAction, planId: selectedPlanId || app?.plans[0]?.id }),
        );
      }
      const { error } = await sb.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.href },
      });
      if (error) throw error;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo conectar con Google.");
      setSubmittingAuth(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getPortalSupabase();
    if (!sb || !email.trim() || password.length < 6) {
      toast.error("Ingresá tu email y una contraseña de al menos 6 caracteres.");
      return;
    }
    setSubmittingAuth(true);
    try {
      if (pendingAction) {
        window.localStorage.setItem(
          PENDING_INTENT_KEY,
          JSON.stringify({ slug, action: pendingAction, planId: selectedPlanId || app?.plans[0]?.id }),
        );
      }
      if (modoAuth === "signup") {
        const { data, error } = await sb.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            data: { nombre: nombre.trim() || email.split("@")[0] },
            emailRedirectTo: window.location.href,
          },
        });
        if (error) throw error;
        if (!data.session) {
          toast.success("Cuenta creada. Confirmá tu correo y volvé para activar tu acceso.");
          setAuthModalOpen(false);
        }
      } else {
        const { error } = await sb.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (error) throw error;
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
    } finally {
      setSubmittingAuth(false);
    }
  };

  if (!app) {
    return (
      <div className="min-h-screen bg-[#0b0f0a] px-4 py-20 text-center text-white">
        <h1 className="text-2xl font-bold">No encontramos esta app</h1>
        <p className="mt-2 text-sm text-white/65">Puede que el enlace haya cambiado o todavía no esté publicada.</p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#d7fe3b] px-5 py-3 text-sm font-bold text-[#070d02]"
        >
          <ArrowLeft size={16} /> Volver a la tienda
        </Link>
      </div>
    );
  }

  const allSlides = meta?.slides ?? [];
  const filteredSlides =
    deviceFilter === "all" ? allSlides : allSlides.filter((s) => s.device === deviceFilter);
  const active = isLicenseValid(license);
  const daysLeft = license ? calcDaysLeft(license.expires_at) : null;
  const chosenPlan = app.plans.find((p) => p.id === selectedPlanId) ?? app.plans[0];
  const ahorroPesos =
    chosenPlan?.regularPriceArs && chosenPlan.regularPriceArs > chosenPlan.priceArs
      ? chosenPlan.regularPriceArs - chosenPlan.priceArs
      : 0;
  const waConsulta = `https://wa.me/5492664484918?text=${encodeURIComponent(
    `Hola! Tengo una duda sobre ${app.shortName} antes de suscribirme.`,
  )}`;

  const hasPc = allSlides.some((s) => s.device === "pc");
  const hasMovil = allSlides.some((s) => s.device === "movil");
  const hasResultado = allSlides.some((s) => s.device === "resultado");

  return (
    <div className="min-h-screen bg-[#0b0f0a] text-[#f1f5f0]">
      {/* Barra superior */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070a06]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 text-xs">
            <Link to="/" className="inline-flex items-center gap-1.5 text-white/70 hover:text-[#d7fe3b]">
              <ArrowLeft size={14} /> Tienda
            </Link>
            <span className="text-white/25">/</span>
            <span className="truncate font-semibold text-white">{app.shortName}</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/mis-apps"
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:border-[#d7fe3b]/50 hover:text-[#d7fe3b]"
            >
              Mis Apps
            </Link>
            <a
              href={waConsulta}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-lg border border-[#d7fe3b]/40 bg-[#d7fe3b]/10 px-3 py-1.5 text-xs font-bold text-[#d7fe3b] hover:bg-[#d7fe3b]/20 sm:inline-flex"
            >
              <MessageCircle size={13} /> Consultas
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-14 px-4 py-8 sm:px-6 sm:py-10">
        {/* Bloque principal: Galería grande + Buy Box sticky */}
        <section className="grid gap-8 lg:grid-cols-12">
          {/* Izquierda: Galería real */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              {meta?.badge && (
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                    meta.isStar
                      ? "bg-[#d7fe3b] text-[#070d02]"
                      : "border border-[#d7fe3b]/40 bg-[#d7fe3b]/15 text-[#d7fe3b]"
                  }`}
                >
                  {meta.badge}
                </span>
              )}
              {meta && (
                <span className="inline-flex items-center gap-1 text-xs text-white/80">
                  <Star size={13} fill="#d7fe3b" className="text-[#d7fe3b]" />
                  <b>{meta.rating.toFixed(1)}</b> ({meta.reviewCount} opiniones) · {meta.socialCount}
                </span>
              )}
            </div>

            {allSlides.length > 0 && (
              <>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setDeviceFilter("all")}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      deviceFilter === "all"
                        ? "border-[#d7fe3b] bg-[#d7fe3b] text-[#070d02]"
                        : "border-white/15 bg-white/5 text-white/75 hover:text-white"
                    }`}
                  >
                    Todas las capturas ({allSlides.length})
                  </button>
                  {hasPc && (
                    <button
                      type="button"
                      onClick={() => setDeviceFilter("pc")}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        deviceFilter === "pc"
                          ? "border-[#d7fe3b] bg-[#d7fe3b] text-[#070d02]"
                          : "border-white/15 bg-white/5 text-white/75 hover:text-white"
                      }`}
                    >
                      <Monitor size={12} /> En PC
                    </button>
                  )}
                  {hasMovil && (
                    <button
                      type="button"
                      onClick={() => setDeviceFilter("movil")}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        deviceFilter === "movil"
                          ? "border-[#d7fe3b] bg-[#d7fe3b] text-[#070d02]"
                          : "border-white/15 bg-white/5 text-white/75 hover:text-white"
                      }`}
                    >
                      <Smartphone size={12} /> En Celular (PWA)
                    </button>
                  )}
                  {hasResultado && (
                    <button
                      type="button"
                      onClick={() => setDeviceFilter("resultado")}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        deviceFilter === "resultado"
                          ? "border-[#d7fe3b] bg-[#d7fe3b] text-[#070d02]"
                          : "border-white/15 bg-white/5 text-white/75 hover:text-white"
                      }`}
                    >
                      PDF / Planos finales
                    </button>
                  )}
                </div>

                <AppPreviewGallery
                  slides={filteredSlides}
                  appName={app.shortName}
                  priority
                  showThumbnails
                  aspectClass="aspect-[16/10]"
                />
                <p className="text-center text-xs text-white/55">
                  Capturas 100% reales de la app en funcionamiento. Tocá cualquier imagen para ampliarla en pantalla completa.
                </p>
              </>
            )}

            {/* Descripción detallada debajo de galería */}
            <div className="space-y-4 rounded-2xl border border-white/10 bg-[#111710] p-5 sm:p-6">
              <h2 className="text-lg font-bold text-white">Todo lo que podés hacer con {app.shortName}</h2>
              <p className="text-sm leading-relaxed text-white/75">{app.description}</p>
              <ul className="space-y-2.5 border-t border-white/10 pt-4 text-sm text-white/85">
                {(meta?.detailedFeatures ?? app.features).map((f) => (
                  <li key={f} className="flex items-start gap-2.5 leading-snug">
                    <Check size={16} className="mt-0.5 shrink-0 text-[#d7fe3b]" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Derecha: Buy Box simple y directa */}
          <aside className="lg:col-span-5">
            <div className="sticky top-20 space-y-5 rounded-2xl border border-[#d7fe3b]/40 bg-gradient-to-b from-[#151e12] to-[#0f140d] p-5 shadow-2xl sm:p-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#d7fe3b]">
                  {meta?.categoryLabel ?? "App Profesional"} · PC y Celular (PWA)
                </p>
                <h1 className="mt-1 text-2xl font-extrabold leading-tight text-white sm:text-3xl">
                  {app.name}
                </h1>
                <p className="mt-2 text-sm text-white/75">{meta?.taglineOverride ?? app.tagline}</p>
              </div>

              {meta?.audience && (
                <div className="flex flex-wrap gap-1.5">
                  {meta.audience.map((aud) => (
                    <span
                      key={aud}
                      className="rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-[11px] text-white/80"
                    >
                      {aud}
                    </span>
                  ))}
                </div>
              )}

              {/* Estado si ya tiene licencia */}
              {active && (
                <div className="space-y-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                    <CalendarClock size={16} />
                    {license?.plan_type === "trial"
                      ? `Tu prueba gratis está activa (${daysLeft} días restantes)`
                      : `Tu suscripción está activa (${daysLeft} días restantes)`}
                  </div>
                  <a
                    href={app.appUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white text-sm font-bold text-[#0b0f0a] transition hover:opacity-90"
                  >
                    Abrir {app.shortName} ahora <ExternalLink size={15} />
                  </a>
                </div>
              )}

              {/* Selector de plan */}
              {app.status === "available" && app.plans.length > 0 && (
                <div className="space-y-3 border-t border-white/10 pt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-white/60">
                    Elegí tu plan
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                    {app.plans.map((p) => {
                      const selected = chosenPlan?.id === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedPlanId(p.id)}
                          className={`rounded-xl border p-3.5 text-left transition ${
                            selected
                              ? "border-[#d7fe3b] bg-[#d7fe3b]/15 ring-1 ring-[#d7fe3b]/50"
                              : "border-white/15 bg-black/30 hover:border-white/35"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white">{p.label}</span>
                            {p.badge && (
                              <span className="rounded bg-[#d7fe3b] px-1.5 py-0.5 text-[10px] font-extrabold text-[#070d02]">
                                {p.badge}
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 flex items-baseline gap-2">
                            <span className="text-xl font-extrabold text-white">
                              {formatArs(p.priceArs)}
                            </span>
                            {p.regularPriceArs && p.regularPriceArs > p.priceArs && (
                              <span className="text-xs text-white/45 line-through">
                                {formatArs(p.regularPriceArs)}
                              </span>
                            )}
                          </div>
                          <span className="block text-[11px] text-white/60">
                            Acceso completo por {p.days} días
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {ahorroPesos > 0 && (
                    <div className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300">
                      🎉 Estás ahorrando {formatArs(ahorroPesos)} con este pack.
                    </div>
                  )}

                  {/* CTAs de acción directa */}
                  <div className="space-y-2.5 pt-1">
                    {!active && !license && app.trialDays > 0 && (
                      <button
                        type="button"
                        disabled={activatingTrial}
                        onClick={handleTrialClick}
                        className="neon-lime-btn inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold !text-[#070d02] shadow-lg transition hover:-translate-y-0.5 disabled:opacity-60"
                      >
                        {activatingTrial ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Sparkles size={16} />
                        )}
                        <span>Probar {app.trialDays} días GRATIS (sin tarjeta)</span>
                      </button>
                    )}

                    {chosenPlan && (
                      <button
                        type="button"
                        disabled={paying}
                        onClick={handleBuyClick}
                        className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold transition disabled:opacity-60 ${
                          active || license
                            ? "neon-lime-btn !text-[#070d02]"
                            : "border border-[#d7fe3b]/55 bg-[#d7fe3b]/10 text-[#d7fe3b] hover:bg-[#d7fe3b]/20"
                        }`}
                      >
                        {paying ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CreditCard size={16} />
                        )}
                        <span>
                          {active ? "Renovar" : "Comprar"} con Mercado Pago ·{" "}
                          {formatArs(chosenPlan.priceArs)}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Sellos de tranquilidad */}
              <div className="space-y-2 border-t border-white/10 pt-4 text-xs text-white/75">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={15} className="shrink-0 text-[#d7fe3b]" />
                  <span>Sin débitos automáticos sorpresa: vos elegís cuándo renovar.</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="shrink-0 text-[#d7fe3b]" />
                  <span>1 sola cuenta te da acceso a todas las apps de la tienda.</span>
                </div>
                <a
                  href={waConsulta}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-black/30 py-2.5 text-xs font-semibold text-white/85 transition hover:border-[#d7fe3b]/50 hover:text-[#d7fe3b]"
                >
                  <MessageCircle size={14} /> ¿Dudas antes de comprar? Escribime por WhatsApp
                </a>
              </div>
            </div>
          </aside>
        </section>

        {/* Antes vs Ahora */}
        {meta?.painVsSolution && meta.painVsSolution.length > 0 && (
          <section className="space-y-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#d7fe3b]">
                Resultados reales en tu día a día
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-white">
                Qué cambia desde el primer día con {app.shortName}
              </h2>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {meta.painVsSolution.map((item, i) => (
                <div key={i} className="space-y-3 rounded-2xl border border-white/10 bg-[#111710] p-5">
                  <div className="flex items-start gap-2 text-xs text-red-200/80">
                    <XCircle size={15} className="mt-0.5 shrink-0 text-red-400" />
                    <p>
                      <b className="text-red-300">Antes:</b> {item.antes}
                    </p>
                  </div>
                  <div className="flex items-start gap-2 border-t border-white/10 pt-3 text-xs text-emerald-100">
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#d7fe3b]" />
                    <p>
                      <b className="text-[#d7fe3b]">Ahora:</b> {item.ahora}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Prueba gratis vs Premium */}
        {meta?.freeVsPremium && meta.freeVsPremium.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-2xl font-extrabold text-white">Prueba gratis vs. Plan Premium</h2>
            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#111710]">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="border-b border-white/10 bg-black/40 text-xs uppercase tracking-wider text-white/60">
                  <tr>
                    <th className="px-4 py-3">Función</th>
                    <th className="px-4 py-3">Prueba gratis ({app.trialDays} días)</th>
                    <th className="px-4 py-3 text-[#d7fe3b]">Plan Premium</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-xs sm:text-sm">
                  {meta.freeVsPremium.map((row) => (
                    <tr key={row.feature}>
                      <td className="px-4 py-3 font-medium text-white">{row.feature}</td>
                      <td className="px-4 py-3 text-white/75">{row.trial}</td>
                      <td className="px-4 py-3 font-bold text-[#d7fe3b]">{row.premium}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Testimonio destacado */}
        {meta?.testimonial && (
          <section className="rounded-2xl border border-[#d7fe3b]/25 bg-gradient-to-r from-[#141d11] to-[#0e130c] p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#d7fe3b]/15 text-[#d7fe3b]">
                <Quote size={22} />
              </span>
              <div className="space-y-2">
                <div className="flex gap-0.5 text-[#d7fe3b]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={15} fill="#d7fe3b" />
                  ))}
                </div>
                <p className="text-base font-medium italic leading-relaxed text-white sm:text-lg">
                  “{meta.testimonial.quote}”
                </p>
                <p className="text-xs text-white/65">
                  <strong className="text-white">{meta.testimonial.author}</strong> ·{" "}
                  {meta.testimonial.role} ({meta.testimonial.location})
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Preguntas frecuentes */}
        {meta?.faqs && meta.faqs.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-2xl font-extrabold text-white">Preguntas frecuentes</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {meta.faqs.map((faq) => (
                <div key={faq.q} className="rounded-2xl border border-white/10 bg-[#111710] p-5">
                  <h3 className="text-sm font-bold text-white">{faq.q}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/75">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Otros productos */}
        {otrosProductos.length > 0 && (
          <section className="space-y-4 border-t border-white/10 pt-10">
            <h2 className="text-xl font-extrabold text-white">
              También disponible con tu misma cuenta
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {otrosProductos.map((other) => (
                <Link
                  key={other.slug}
                  to="/apps/$slug"
                  params={{ slug: other.slug }}
                  className="group flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#111710] p-5 transition hover:border-[#d7fe3b]/50"
                >
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#d7fe3b]">
                      {STORE_SHOWCASE[other.slug]?.categoryLabel ?? "App"}
                    </span>
                    <h3 className="text-base font-bold text-white">{other.name}</h3>
                    <p className="mt-1 text-xs text-white/65">
                      Desde {other.plans[0] ? formatArs(other.plans[0].priceArs) : "Consultar"} ·{" "}
                      {other.trialDays} días gratis
                    </p>
                  </div>
                  <ArrowUpRight
                    size={20}
                    className="shrink-0 text-[#d7fe3b] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Modal Auth rápido */}
      {authModalOpen && !session && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-md space-y-4 rounded-2xl border border-white/15 bg-[#111710] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              className="absolute right-4 top-4 rounded-md px-2 py-1 text-xs text-white/60 hover:bg-white/10 hover:text-white"
            >
              Cerrar
            </button>
            <div className="pr-12">
              <h2 className="text-lg font-bold text-white">
                {pendingAction === "trial"
                  ? `Activá tus ${app.trialDays} días gratis en ${app.shortName}`
                  : `Último paso para suscribirte a ${app.shortName}`}
              </h2>
              <p className="mt-1 text-xs text-white/70">
                Ingresá con Google o tu correo. <b className="text-[#d7fe3b]">Una sola cuenta</b>{" "}
                sirve para todas nuestras apps.
              </p>
            </div>

            <button
              type="button"
              disabled={submittingAuth}
              onClick={() => void handleGoogleAuth()}
              className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-white/5 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-50"
            >
              {submittingAuth ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
              Continuar con Google
            </button>

            <div className="relative flex items-center text-xs text-white/40">
              <div className="h-px flex-1 bg-white/10" />
              <span className="px-3">o con correo</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <div className="grid grid-cols-2 rounded-xl border border-white/10 bg-black/30 p-1 text-xs">
              <button
                type="button"
                onClick={() => setModoAuth("signup")}
                className={`rounded-lg py-2 font-bold ${
                  modoAuth === "signup" ? "neon-lime-btn !text-[#070d02]" : "text-white/70"
                }`}
              >
                Crear cuenta
              </button>
              <button
                type="button"
                onClick={() => setModoAuth("login")}
                className={`rounded-lg py-2 font-bold ${
                  modoAuth === "login" ? "neon-lime-btn !text-[#070d02]" : "text-white/70"
                }`}
              >
                Ya tengo cuenta
              </button>
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-3">
              {modoAuth === "signup" && (
                <input
                  className="h-10 w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white outline-none focus:border-[#d7fe3b]"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Tu nombre o empresa"
                  required
                />
              )}
              <input
                type="email"
                className="h-10 w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white outline-none focus:border-[#d7fe3b]"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                required
              />
              <input
                type="password"
                minLength={6}
                className="h-10 w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white outline-none focus:border-[#d7fe3b]"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Contraseña (mín. 6 caracteres)"
                required
              />
              <button
                type="submit"
                disabled={submittingAuth}
                className="neon-lime-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold !text-[#070d02] disabled:opacity-50"
              >
                {submittingAuth && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {modoAuth === "signup"
                    ? "Crear cuenta y continuar"
                    : "Ingresar y continuar"}
                </span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
