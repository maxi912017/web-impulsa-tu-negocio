import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CreditCard,
  ExternalLink,
  Loader2,
  LogOut,
  RefreshCw,
  Settings2,
  ShieldAlert,
} from "lucide-react";
import { APPS_CATALOG, fetchAppsCatalog, formatArs, type AppProduct } from "@/lib/apps-catalog";
import { getPortalSupabase, isPortalSupabaseConfigured } from "@/lib/supabase-client";
import { SITE_URL } from "@/lib/seo-schema";

interface SearchParams {
  app?: string;
  plan?: string;
  mode?: string;
  renew?: string;
  payment?: string;
}

interface LicenseRow {
  app_slug: string;
  status: "active" | "trialing" | "expired";
  plan_type: "trial" | "mensual" | "pago_unico";
  expires_at: string | null;
}

interface PaymentRow {
  id: string;
  app_slug: string;
  amount: number;
  currency: string;
  status: string;
  days_granted: number;
  created_at: string;
}

export const Route = createFileRoute("/mis-apps")({
  validateSearch: (s: Record<string, unknown>): SearchParams => ({
    ...(typeof s["app"] === "string" && s["app"] ? { app: s["app"] } : {}),
    ...(typeof s["plan"] === "string" && s["plan"] ? { plan: s["plan"] } : {}),
    ...(typeof s["mode"] === "string" && s["mode"] ? { mode: s["mode"] } : {}),
    ...(typeof s["renew"] === "string" && s["renew"] ? { renew: s["renew"] } : {}),
    ...(typeof s["payment"] === "string" && s["payment"] ? { payment: s["payment"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Mis Apps y Suscripciones | Impulsa Tu Negocio" },
      {
        name: "description",
        content:
          "Gestioná tus licencias, activá tu prueba gratis o renová tus apps con Mercado Pago.",
      },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/mis-apps` }],
  }),
  component: MisAppsPage,
});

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

interface PreviewSlide {
  src: string;
  label: string;
}

const APP_PREVIEWS: Record<string, PreviewSlide[]> = {
  calculadora_obras: [
    { src: "/apps/obrapro-inicio.jpg", label: "Inicio y Agenda" },
    { src: "/apps/obrapro-obras.png", label: "Obras activas" },
    { src: "/apps/obrapro-caja.jpg", label: "Pagos y Caja" },
  ],
  esquemas_unifilares: [
    { src: "/apps/unifilares-1.jpg", label: "Vista vertical · Esquema domiciliario" },
    { src: "/apps/unifilares-2.jpg", label: "Vista horizontal · Tablero seccional" },
  ],
};

const APP_TAGLINE_OVERRIDES: Record<string, string> = {
  calculadora_obras: "Presupuestá más rápido, comprá exacto y controlá cada obra desde tu celular.",
  esquemas_unifilares:
    "Creá esquemas unifilares claros y prolijos en minutos, sin las complicaciones de aprender programas complejos.",
};

const APP_DETAILED_FEATURES: Record<string, string[]> = {
  calculadora_obras: [
    "Asistente de obra por texto y audio desde la pantalla principal: dictá o escribí qué vas a construir y obtené materiales, receta en baldes y lista lista para compartir por WhatsApp.",
    "Calculá materiales exactos en minutos y armá tu lista de compra lista para el corralón, sin errores ni desperdicios.",
    "Cargá medidas directo de tus planos o ambiente por ambiente: la app descuenta aberturas y suma todo automáticamente.",
    "Generá presupuestos profesionales en PDF con el logo y los colores de tu empresa, listos para enviar al cliente por WhatsApp.",
    "Llevá el control real de cada obra: avance por etapa, dinero por cobrar, pagos pendientes, jornales y saldo de caja al día.",
    "Valores de referencia UOCRA por día y por hora actualizables automáticamente para calcular jornales y mano de obra al instante.",
    "Centralizá comprobantes, recibos, fotos de avance y planos en la nube privada de cada proyecto para encontrarlos al instante.",
    "Agendá visitas, vencimientos y citas con recordatorios automáticos para no olvidarte de ningún pago ni entrega.",
    "Usala en la oficina desde la PC o en la obra desde el celular, instalable en Android y iPhone como una app nativa.",
    "Soporte técnico directo por WhatsApp y sugerencias de mejoras sin intermediarios.",
  ],
  esquemas_unifilares: [
    "Armá diagramas unifilares domiciliarios y comerciales en minutos desde una interfaz simple y directa.",
    "Conectá acometida, medidor, térmicas, diferenciales y circuitos con simbología profesional lista para usar.",
    "Exportá tus planos en alta resolución (PNG 300 DPI) o formato vectorial (SVG), listos para imprimir o presentar.",
    "Soporte técnico directo por WhatsApp y sugerencias de mejoras sin intermediarios.",
  ],
};

function AppPreviewGallery({ slides, appName }: { slides: PreviewSlide[]; appName: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [slides.length, paused]);

  if (slides.length === 0) return null;
  const activeSlide = slides[index] ?? slides[0];
  if (!activeSlide) return null;

  const goPrev = () => setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setIndex((prev) => (prev + 1) % slides.length);

  return (
    <div
      className="group relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#0b0f0a]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <img
        key={activeSlide.src}
        src={activeSlide.src}
        alt={`${appName} — ${activeSlide.label}`}
        loading="lazy"
        className="app-preview-kenburns h-full w-full object-cover object-top transition-transform duration-700 ease-out"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3 pt-8">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-md border border-white/15 bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-sm">
            {activeSlide.label}
          </span>
          {slides.length > 1 && (
            <div className="pointer-events-auto flex items-center gap-1.5">
              {slides.map((s, i) => (
                <button
                  key={s.src}
                  type="button"
                  aria-label={`Ver ${s.label}`}
                  onClick={() => setIndex(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === index ? "w-5 bg-[#d7fe3b]" : "w-1.5 bg-white/45 hover:bg-white/80"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Imagen anterior"
            onClick={goPrev}
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full border border-white/15 bg-black/60 p-1.5 text-white/90 opacity-85 backdrop-blur-sm transition hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            aria-label="Imagen siguiente"
            onClick={goNext}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full border border-white/15 bg-black/60 p-1.5 text-white/90 opacity-85 backdrop-blur-sm transition hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100"
          >
            <ChevronRight size={15} />
          </button>
        </>
      )}
    </div>
  );
}

function calcDaysLeft(expiresAt: string | null): number | null {
  if (!expiresAt) return null;
  const ms = Date.parse(expiresAt);
  if (!Number.isFinite(ms)) return 0;
  return Math.max(0, Math.ceil((ms - Date.now()) / 86_400_000));
}

function isLicenseValid(lic: LicenseRow | undefined): boolean {
  if (!lic) return false;
  if (lic.status !== "active" && lic.status !== "trialing") return false;
  if (lic.plan_type === "pago_unico" && lic.expires_at === null) return true;
  if (!lic.expires_at) return false;
  return Date.parse(lic.expires_at) > Date.now();
}

function MisAppsPage() {
  const search = Route.useSearch();
  const [session, setSession] = useState<Session | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(isPortalSupabaseConfigured);
  const [loadingData, setLoadingData] = useState(false);
  const [licenses, setLicenses] = useState<LicenseRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [catalog, setCatalog] = useState<AppProduct[]>(APPS_CATALOG);
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedPlans, setSelectedPlans] = useState<Record<string, string>>(() =>
    search.app && search.plan ? { [search.app]: search.plan } : {},
  );
  const [payingSlug, setPayingSlug] = useState<string | null>(null);
  const [activatingTrialSlug, setActivatingTrialSlug] = useState<string | null>(null);
  const [expandedFeatures, setExpandedFeatures] = useState<Record<string, boolean>>({});
  const [authModalOpen, setAuthModalOpen] = useState(search.mode === "signup");
  const [authReasonApp, setAuthReasonApp] = useState<string | null>(null);

  const [modoAuth, setModoAuth] = useState<"login" | "signup">(
    search.mode === "signup" ? "signup" : "login",
  );
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const loadAccountData = useCallback(async (activeSession: Session | null) => {
    const sb = getPortalSupabase();
    if (!sb) return;
    void fetchAppsCatalog(sb).then(setCatalog);
    if (!activeSession?.user) {
      setLicenses([]);
      setPayments([]);
      setIsAdmin(false);
      return;
    }
    setLoadingData(true);
    try {
      const [{ data: lics }, { data: pays }, { data: prof }] = await Promise.all([
        sb
          .from("user_licenses")
          .select("app_slug, status, plan_type, expires_at")
          .eq("user_id", activeSession.user.id),
        sb
          .from("payments")
          .select("id, app_slug, amount, currency, status, days_granted, created_at")
          .eq("user_id", activeSession.user.id)
          .order("created_at", { ascending: false })
          .limit(10),
        sb.from("profiles").select("rol").eq("id", activeSession.user.id).maybeSingle(),
      ]);
      setLicenses((lics as LicenseRow[] | null) ?? []);
      setPayments((pays as PaymentRow[] | null) ?? []);
      setIsAdmin((prof as { rol?: string } | null)?.rol === "admin");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const sb = getPortalSupabase();
    if (!sb) {
      setLoadingAuth(false);
      return;
    }
    void fetchAppsCatalog(sb).then(setCatalog);
    void sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoadingAuth(false);
      void loadAccountData(data.session);
    });
    const { data: listener } = sb.auth.onAuthStateChange((_ev, nextSession) => {
      setSession(nextSession);
      setLoadingAuth(false);
      if (nextSession) {
        setAuthModalOpen(false);
        setAuthReasonApp(null);
      }
      void loadAccountData(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, [loadAccountData]);

  const handleGoogle = async () => {
    const sb = getPortalSupabase();
    if (!sb) return;
    setSubmittingAuth(true);
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/mis-apps`,
      },
    });
    if (error) {
      toast.error(error.message);
      setSubmittingAuth(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getPortalSupabase();
    if (!sb) return;
    if (!email.trim() || password.length < 6) {
      toast.error("Ingresá tu email y una contraseña de al menos 6 caracteres.");
      return;
    }
    setSubmittingAuth(true);
    try {
      if (modoAuth === "signup") {
        const { data, error } = await sb.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            data: { nombre: nombre.trim() || email.split("@")[0] },
            emailRedirectTo: `${window.location.origin}/mis-apps`,
          },
        });
        if (error) throw error;
        toast.success(
          data.session
            ? "¡Cuenta creada! Ya podés activar tu prueba gratis en la app que elijas."
            : "Cuenta creada. Revisá tu correo para confirmar y activar tu prueba gratis.",
        );
      } else {
        const { error } = await sb.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (error) throw error;
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo autenticar.");
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleResetPassword = async () => {
    const sb = getPortalSupabase();
    if (!sb || !email.trim()) {
      toast.error("Escribí tu correo arriba para enviarte el enlace.");
      return;
    }
    setSubmittingAuth(true);
    const { error } = await sb.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/mis-apps`,
    });
    setSubmittingAuth(false);
    if (error) toast.error(error.message);
    else toast.success("Te enviamos el enlace de recuperación a tu correo.");
  };

  const openAuthFor = (appName: string | null, defaultMode: "login" | "signup" = "login") => {
    setModoAuth(defaultMode);
    setAuthReasonApp(appName);
    setAuthModalOpen(true);
  };

  const handleCheckout = async (appSlug: string, planId: string) => {
    if (!session?.access_token) {
      const appObj = catalog.find((a) => a.slug === appSlug);
      openAuthFor(appObj?.shortName ?? null, "login");
      return;
    }
    setPayingSlug(appSlug);
    try {
      const res = await fetch("/api/mp/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ appSlug, planId }),
      });
      const rawText = await res.text();
      let json: { ok?: boolean; initPoint?: string; error?: string } = {};
      try {
        json = JSON.parse(rawText) as { ok?: boolean; initPoint?: string; error?: string };
      } catch {
        throw new Error(`El servidor respondió un error inesperado (HTTP ${res.status}).`);
      }
      if (!res.ok || !json.ok || !json.initPoint) {
        throw new Error(json.error || "No se pudo iniciar el pago.");
      }
      window.location.href = json.initPoint;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al conectar con Mercado Pago.");
      setPayingSlug(null);
    }
  };

  const handleActivateTrial = async (appSlug: string) => {
    if (!session?.access_token) {
      const appObj = catalog.find((a) => a.slug === appSlug);
      openAuthFor(appObj?.shortName ?? null, "signup");
      return;
    }
    setActivatingTrialSlug(appSlug);
    try {
      const response = await fetch("/api/trial/activate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ appSlug }),
      });
      const res = (await response.json()) as {
        ok?: boolean;
        trial_days?: number;
        reason?: string;
        error?: string;
      };
      if (!response.ok || !res.ok) {
        const msgByReason: Record<string, string> = {
          already_used: "Ya utilizaste tu prueba gratuita para esta app.",
          email_already_claimed: "Este correo (o alias) ya utilizó la prueba gratuita de esta app.",
          disposable_email: "No se permiten correos temporales para activar pruebas gratuitas.",
          ip_limit_reached:
            "Se alcanzó el límite de pruebas gratuitas desde esta conexión. Adquirí un plan para continuar.",
        };
        toast.error(
          (res.reason && msgByReason[res.reason]) ||
            res.error ||
            "No se pudo activar la prueba gratuita.",
        );
        return;
      }
      toast.success(`¡Prueba gratis activada por ${res.trial_days ?? 7} días!`);
      await loadAccountData(session);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al activar la prueba.");
    } finally {
      setActivatingTrialSlug(null);
    }
  };

  const handleSignOut = async () => {
    const sb = getPortalSupabase();
    if (sb) await sb.auth.signOut();
  };

  return (
    <div className="min-h-screen bg-[#0b0f0a] px-4 py-8 text-[#f1f5f0] sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="space-y-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-white/60 hover:text-[#d7fe3b]"
            >
              <ArrowLeft size={14} /> Volver a impulsatunegocio.digital
            </Link>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Mis Apps y Suscripciones
            </h1>
          </div>
          {session ? (
            <div className="flex flex-wrap items-center gap-2">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d7fe3b]/50 bg-[#d7fe3b]/15 px-3 py-1.5 text-xs font-semibold text-[#d7fe3b] hover:bg-[#d7fe3b]/25"
                >
                  <Settings2 size={13} /> Panel Admin
                </Link>
              )}
              <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/80">
                {session.user.email}
              </span>
              <button
                type="button"
                onClick={() => void loadAccountData(session)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
              >
                <RefreshCw size={13} className={loadingData ? "animate-spin" : ""} /> Actualizar
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-white/80 hover:bg-white/10"
              >
                <LogOut size={13} /> Salir
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openAuthFor(null, "login")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10"
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => openAuthFor(null, "signup")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#d7fe3b] px-3.5 py-2 text-xs font-bold text-[#0b0f0a] hover:opacity-90"
              >
                Crear cuenta
              </button>
            </div>
          )}
        </header>

        {!isPortalSupabaseConfigured ? (
          <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-6 text-sm text-amber-100">
            <div className="flex items-center gap-2 font-bold text-amber-300">
              <ShieldAlert size={18} /> Portal en espera de configuración
            </div>
            <p className="mt-2 text-white/80">
              Faltan las variables <code>VITE_SUPABASE_URL</code> y{" "}
              <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> en el entorno de Vercel para habilitar el
              inicio de sesión y la consulta de licencias. Revisá <code>INTEGRACION-TIENDA.md</code>
              .
            </p>
          </div>
        ) : loadingAuth ? (
          <div className="flex items-center justify-center py-20 text-sm text-white/70">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#d7fe3b]" /> Cargando apps…
          </div>
        ) : (
          <div className="space-y-8">
            {!session && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d7fe3b]/25 bg-[#d7fe3b]/5 p-4 text-xs text-white/85">
                <p>
                  Explorá todas las apps disponibles sin registrarte. Cuando elijas probar o
                  contratar una, vas a iniciar sesión{" "}
                  <b className="text-[#d7fe3b]">con una sola cuenta para todo el ecosistema</b>.
                </p>
                <button
                  type="button"
                  onClick={() => openAuthFor(null, "login")}
                  className="shrink-0 rounded-lg border border-[#d7fe3b]/40 px-3 py-1.5 font-semibold text-[#d7fe3b] hover:bg-[#d7fe3b]/15"
                >
                  Ya tengo cuenta
                </button>
              </div>
            )}
            {search.payment === "success" && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  <span>¡Pago recibido! En unos segundos se acreditan los días en tu cuenta.</span>
                </div>
                <button
                  type="button"
                  onClick={() => void loadAccountData(session)}
                  className="rounded-lg bg-emerald-400/20 px-3 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-400/30"
                >
                  Verificar licencia ahora
                </button>
              </div>
            )}
            {search.payment === "pending" && (
              <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                Tu pago quedó pendiente de acreditación. Apenas Mercado Pago lo apruebe, se suman
                tus días automáticamente.
              </div>
            )}
            {search.payment === "failure" && (
              <div className="rounded-2xl border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-200">
                El pago no se completó o fue rechazado. Podés reintentar cuando quieras.
              </div>
            )}

            <div className="grid gap-6 md:grid-cols-2">
              {catalog.map((app) => {
                const lic = licenses.find((l) => l.app_slug === app.slug);
                const active = isLicenseValid(lic);
                const daysLeft = lic ? calcDaysLeft(lic.expires_at) : null;
                const defaultPlan = app.plans[0]?.id ?? "";
                const chosenPlanId = selectedPlans[app.slug] ?? defaultPlan;
                const chosenPlan = app.plans.find((p) => p.id === chosenPlanId) ?? app.plans[0];
                const previewSlides = APP_PREVIEWS[app.slug] ?? [];
                const detailedFeatures = APP_DETAILED_FEATURES[app.slug];
                const featuresList =
                  detailedFeatures && detailedFeatures.length > 0 ? detailedFeatures : app.features;
                const isExpanded = Boolean(expandedFeatures[app.slug]);
                const visibleFeatures = isExpanded ? featuresList : featuresList.slice(0, 4);

                return (
                  <article
                    key={app.slug}
                    className={`flex flex-col justify-between rounded-2xl border p-5 sm:p-6 ${
                      search.app === app.slug
                        ? "border-[#d7fe3b]/60 bg-[#131a11]"
                        : "border-white/10 bg-[#111710]"
                    }`}
                  >
                    <div className="space-y-3.5">
                      {previewSlides.length > 0 && (
                        <AppPreviewGallery slides={previewSlides} appName={app.shortName} />
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs text-white/50">{app.slug}</span>
                        {app.status === "coming_soon" ? (
                          <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-xs text-white/60">
                            Próximamente
                          </span>
                        ) : active ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                            <CalendarClock size={13} />
                            {lic?.plan_type === "pago_unico" && lic.expires_at === null
                              ? "Acceso vitalicio"
                              : `${lic?.plan_type === "trial" ? "Prueba gratis" : "Suscripción"} · ${daysLeft} días`}
                          </span>
                        ) : !session ? (
                          <span className="rounded-full bg-[#d7fe3b]/15 px-3 py-1 text-xs font-semibold text-[#d7fe3b]">
                            {app.trialDays > 0 ? `${app.trialDays} días gratis` : "Disponible"}
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
                            {lic ? "Licencia vencida" : "Sin licencia activa"}
                          </span>
                        )}
                      </div>

                      <h2 className="text-xl font-bold text-white">{app.name}</h2>
                      <p className="text-sm text-white/75">
                        {APP_TAGLINE_OVERRIDES[app.slug] ?? app.tagline}
                      </p>

                      {featuresList.length > 0 && (
                        <div className="rounded-xl border border-white/10 bg-black/25 p-3.5">
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#d7fe3b]">
                            Funciones principales
                          </p>
                          <ul className="space-y-2">
                            {visibleFeatures.map((feat) => (
                              <li
                                key={feat}
                                className="flex items-start gap-2 text-xs leading-relaxed text-white/80"
                              >
                                <Check size={14} className="mt-0.5 shrink-0 text-[#d7fe3b]" />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                          {featuresList.length > 4 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedFeatures((prev) => ({
                                  ...prev,
                                  [app.slug]: !prev[app.slug],
                                }))
                              }
                              className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#d7fe3b] hover:underline"
                            >
                              {isExpanded ? (
                                <>
                                  Ver menos <ChevronUp size={13} />
                                </>
                              ) : (
                                <>
                                  Ver todas las funciones ({featuresList.length}){" "}
                                  <ChevronDown size={13} />
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}

                      {app.status === "available" && (
                        <p className="text-[11px] text-white/55">
                          Premium incluye: PDFs sin marca de agua · logo propio de tu empresa ·
                          funciones nuevas gratis · uso en PC y móvil (PWA).
                        </p>
                      )}

                      {active && (
                        <a
                          href={app.appUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0b0f0a] transition-opacity hover:opacity-90"
                        >
                          Abrir {app.shortName} <ExternalLink size={15} />
                        </a>
                      )}
                      {app.status === "available" && !lic && app.trialDays > 0 && (
                        <button
                          type="button"
                          disabled={activatingTrialSlug === app.slug}
                          onClick={() => void handleActivateTrial(app.slug)}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#d7fe3b]/50 bg-[#d7fe3b]/15 px-4 py-2.5 text-sm font-bold text-[#d7fe3b] transition-colors hover:bg-[#d7fe3b]/25 disabled:opacity-50"
                        >
                          {activatingTrialSlug === app.slug && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                          Activar prueba gratis ({app.trialDays} días)
                        </button>
                      )}
                    </div>

                    {app.status === "available" && app.plans.length > 0 && (
                      <div className="mt-5 space-y-3 border-t border-white/10 pt-4">
                        <div className="grid grid-cols-2 gap-2">
                          {app.plans.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() =>
                                setSelectedPlans((prev) => ({ ...prev, [app.slug]: p.id }))
                              }
                              className={`rounded-xl border p-2.5 text-left transition-colors ${
                                chosenPlan?.id === p.id
                                  ? "border-[#d7fe3b] bg-[#d7fe3b]/10"
                                  : "border-white/10 bg-black/25 hover:border-white/25"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 text-xs font-semibold text-white">
                                <span>{p.label}</span>
                                {p.badge && (
                                  <span className="rounded bg-[#d7fe3b]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#d7fe3b]">
                                    {p.badge}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-sm font-bold text-[#d7fe3b]">
                                  {formatArs(p.priceArs)}
                                </span>
                                {p.regularPriceArs && p.regularPriceArs > p.priceArs && (
                                  <span className="text-[11px] text-white/45 line-through">
                                    {formatArs(p.regularPriceArs)}
                                  </span>
                                )}
                              </div>
                            </button>
                          ))}
                        </div>

                        {chosenPlan && (
                          <div className="space-y-1.5">
                            <button
                              type="button"
                              disabled={payingSlug === app.slug}
                              onClick={() => void handleCheckout(app.slug, chosenPlan.id)}
                              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#d7fe3b] text-sm font-bold text-[#0b0f0a] transition-opacity hover:opacity-90 disabled:opacity-50"
                            >
                              {payingSlug === app.slug ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <CreditCard size={16} />
                              )}
                              Pagar con Mercado Pago · {formatArs(chosenPlan.priceArs)}
                            </button>
                            <p className="text-center text-[11px] text-white/50">
                              {active ? "Suma" : "Activa"} <b>{chosenPlan.days} días</b> en tu
                              cuenta con Mercado Pago.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {payments.length > 0 && (
              <section className="rounded-2xl border border-white/10 bg-[#111710] p-5">
                <h3 className="mb-3 text-base font-bold text-white">Historial de pagos</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/10 text-white/50">
                      <tr>
                        <th className="py-2 pr-4">Fecha</th>
                        <th className="py-2 pr-4">App</th>
                        <th className="py-2 pr-4">Días</th>
                        <th className="py-2 pr-4">Monto</th>
                        <th className="py-2">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 text-white/85">
                      {payments.map((pay) => (
                        <tr key={pay.id}>
                          <td className="py-2 pr-4">
                            {new Date(pay.created_at).toLocaleDateString("es-AR")}
                          </td>
                          <td className="py-2 pr-4">{pay.app_slug}</td>
                          <td className="py-2 pr-4">+{pay.days_granted} días</td>
                          <td className="py-2 pr-4">{formatArs(pay.amount)}</td>
                          <td className="py-2 text-emerald-300">{pay.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      {authModalOpen && !session && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-md space-y-5 rounded-2xl border border-white/15 bg-[#111710] p-6 shadow-2xl sm:p-7">
            <button
              type="button"
              onClick={() => {
                setAuthModalOpen(false);
                setAuthReasonApp(null);
              }}
              className="absolute right-4 top-4 rounded-md px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
            >
              Cerrar
            </button>
            <div className="space-y-1.5 pr-12">
              <h2 className="text-xl font-bold text-white">
                {authReasonApp ? `Probá ${authReasonApp} con tu cuenta` : "Ingresá a tu cuenta"}
              </h2>
              <p className="text-xs leading-relaxed text-white/70">
                <b className="text-[#d7fe3b]">Una sola cuenta para todo:</b> iniciando sesión podés
                probar y usar todas las apps disponibles de Impulsa Tu Negocio sin volver a
                registrarte.
              </p>
            </div>

            <button
              type="button"
              disabled={submittingAuth}
              onClick={() => void handleGoogle()}
              className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-white/5 text-sm font-semibold text-white transition-colors hover:bg-white/10 disabled:opacity-50"
            >
              {submittingAuth ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
              Continuar con Google
            </button>

            <div className="relative flex items-center text-xs text-white/40">
              <div className="h-px flex-1 bg-white/10" />
              <span className="px-3">o con tu correo</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <div className="grid grid-cols-2 rounded-xl border border-white/10 bg-black/30 p-1 text-xs">
              <button
                type="button"
                onClick={() => setModoAuth("login")}
                className={`rounded-lg py-2 font-semibold ${modoAuth === "login" ? "bg-[#d7fe3b] text-[#0b0f0a]" : "text-white/70"}`}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => setModoAuth("signup")}
                className={`rounded-lg py-2 font-semibold ${modoAuth === "signup" ? "bg-[#d7fe3b] text-[#0b0f0a]" : "text-white/70"}`}
              >
                Crear cuenta
              </button>
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-3">
              {modoAuth === "signup" && (
                <div className="space-y-1">
                  <label className="text-xs text-white/75" htmlFor="p-nombre">
                    Nombre o empresa
                  </label>
                  <input
                    id="p-nombre"
                    className="h-10 w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white outline-none focus:border-[#d7fe3b]"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Constructora Sur"
                    required
                  />
                </div>
              )}
              <div className="space-y-1">
                <label className="text-xs text-white/75" htmlFor="p-email">
                  Correo electrónico
                </label>
                <input
                  id="p-email"
                  type="email"
                  className="h-10 w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white outline-none focus:border-[#d7fe3b]"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-white/75" htmlFor="p-pass">
                  Contraseña (mín. 6 caracteres)
                </label>
                <input
                  id="p-pass"
                  type="password"
                  minLength={6}
                  className="h-10 w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white outline-none focus:border-[#d7fe3b]"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                disabled={submittingAuth}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#d7fe3b] text-sm font-bold text-[#0b0f0a] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {submittingAuth && <Loader2 className="h-4 w-4 animate-spin" />}
                {modoAuth === "signup" ? "Crear cuenta gratis" : "Ingresar"}
              </button>
            </form>

            {modoAuth === "login" && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => void handleResetPassword()}
                  className="text-xs text-white/60 underline underline-offset-4 hover:text-white"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
