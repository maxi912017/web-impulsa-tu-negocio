import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  LogOut,
  RefreshCw,
  Settings2,
  ShieldAlert,
} from "lucide-react";
import {
  APP_DETAILED_FEATURES,
  APP_PREVIEWS,
  APP_TAGLINE_OVERRIDES,
  AppPreviewGallery,
} from "@/components/AppPreviewGallery";
import { MercadoPagoBadge, MercadoPagoButton } from "@/components/MercadoPagoButton";
import { NewsletterOptInBanner } from "@/components/NewsletterOptInBanner";
import { APPS_CATALOG, fetchAppsCatalog, formatArs, type AppProduct } from "@/lib/apps-catalog";
import {
  clearStoredMpClaimId,
  getStoredMpClaimId,
  setStoredMpClaimId,
  startDirectMpCheckout,
} from "@/lib/mp-direct-checkout";
import { getPortalSupabase, isPortalSupabaseConfigured } from "@/lib/supabase-client";
import { SITE_URL } from "@/lib/seo-schema";

interface SearchParams {
  app?: string;
  plan?: string;
  mode?: string;
  action?: "trial" | "buy";
  renew?: string;
  payment?: string;
  claim?: string;
  payment_id?: string;
  collection_id?: string;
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
    ...(s["action"] === "trial" || s["action"] === "buy" ? { action: s["action"] } : {}),
    ...(typeof s["renew"] === "string" && s["renew"] ? { renew: s["renew"] } : {}),
    ...(typeof s["payment"] === "string" && s["payment"] ? { payment: s["payment"] } : {}),
    ...(typeof s["claim"] === "string" && s["claim"] ? { claim: s["claim"] } : {}),
    ...(typeof s["payment_id"] === "string" && s["payment_id"]
      ? { payment_id: s["payment_id"] }
      : {}),
    ...(typeof s["collection_id"] === "string" && s["collection_id"]
      ? { collection_id: s["collection_id"] }
      : {}),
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

const DEVELOPER_SUPERUSER_EMAILS = new Set(["maxi.91.2017@gmail.com"]);

function isDeveloperEmail(email?: string | null): boolean {
  return Boolean(email && DEVELOPER_SUPERUSER_EMAILS.has(email.trim().toLowerCase()));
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
  const [claimingPayment, setClaimingPayment] = useState(false);
  const claimedUserKeyRef = useRef<string | null>(null);
  const autoBuyTriggeredRef = useRef(false);

  useEffect(() => {
    if (search.claim) {
      setStoredMpClaimId(search.claim);
    }
  }, [search.claim]);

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

  const claimPendingGuestPayments = useCallback(
    async (activeSession: Session | null) => {
      if (!activeSession?.access_token) return;
      const claimId = search.claim || getStoredMpClaimId() || undefined;
      const paymentId = search.payment_id || search.collection_id || undefined;
      const runKey = `${activeSession.user.id}:${claimId ?? "email"}:${paymentId ?? ""}`;
      if (claimedUserKeyRef.current === runKey) return;
      claimedUserKeyRef.current = runKey;

      setClaimingPayment(true);
      try {
        const res = await fetch("/api/mp/claim", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${activeSession.access_token}`,
          },
          body: JSON.stringify({
            ...(claimId ? { claimId } : {}),
            ...(paymentId ? { paymentId } : {}),
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          claimedCount?: number;
          pendingVerification?: boolean;
        };
        if (res.ok && data.ok && (data.claimedCount ?? 0) > 0) {
          clearStoredMpClaimId();
          toast.success("¡Pago acreditado! Tu suscripción ya está activa en tu cuenta.");
          await loadAccountData(activeSession);
        } else if (data.pendingVerification) {
          // Permitir reintentar manualmente con el botón "Verificar licencia ahora"
          claimedUserKeyRef.current = null;
        }
      } catch {
        claimedUserKeyRef.current = null;
      } finally {
        setClaimingPayment(false);
      }
    },
    [search.claim, search.payment_id, search.collection_id, loadAccountData],
  );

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
      if (data.session) {
        void claimPendingGuestPayments(data.session);
      }
    });
    const { data: listener } = sb.auth.onAuthStateChange((_ev, nextSession) => {
      setSession(nextSession);
      setLoadingAuth(false);
      if (nextSession) {
        setAuthModalOpen(false);
        setAuthReasonApp(null);
        void claimPendingGuestPayments(nextSession);
      }
      void loadAccountData(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, [loadAccountData, claimPendingGuestPayments]);

  useEffect(() => {
    if (!authModalOpen) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        setAuthModalOpen(false);
        setAuthReasonApp(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [authModalOpen]);

  // El modal de inicio de sesión se abre SOLO para activar prueba gratis (`action === "trial"`), NUNCA para pagar
  useEffect(() => {
    if (!loadingAuth && !session && search.app && search.action === "trial") {
      const target = catalog.find((a) => a.slug === search.app);
      setAuthReasonApp(target?.shortName ?? null);
      setModoAuth("signup");
      setAuthModalOpen(true);
    }
  }, [loadingAuth, session, search.app, search.action, catalog]);

  const getPostAuthRedirectUrl = () => {
    if (typeof window === "undefined") return "/mis-apps";
    if (search.payment === "success" || search.claim) {
      return window.location.href;
    }
    return `${window.location.origin}/mis-apps`;
  };

  const handleGoogle = async () => {
    const sb = getPortalSupabase();
    if (!sb) return;
    setSubmittingAuth(true);
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: getPostAuthRedirectUrl(),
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
            emailRedirectTo: getPostAuthRedirectUrl(),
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

  const handleCheckout = useCallback(
    async (appSlug: string, planId: string) => {
      setPayingSlug(appSlug);
      try {
        await startDirectMpCheckout({
          appSlug,
          planId,
          accessToken: session?.access_token,
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Error al conectar con Mercado Pago.");
        setPayingSlug(null);
      }
    },
    [session?.access_token],
  );

  // Si alguien navega a /mis-apps?app=X&plan=Y&action=buy, redirigir directo a Mercado Pago sin abrir login
  useEffect(() => {
    if (!loadingAuth && search.action === "buy" && search.app && !autoBuyTriggeredRef.current) {
      const target = catalog.find((a) => a.slug === search.app);
      const planId = search.plan ?? target?.plans[0]?.id;
      if (target && planId) {
        autoBuyTriggeredRef.current = true;
        void handleCheckout(target.slug, planId);
      }
    }
  }, [loadingAuth, search.action, search.app, search.plan, catalog, handleCheckout]);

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
              <span className="max-w-[200px] truncate rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/80">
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
                className="neon-lime-btn inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold !text-[#070d02]"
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
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#d7fe3b]/45 bg-gradient-to-r from-[#162111] to-[#10160e] p-4 sm:p-5">
              <div className="space-y-1">
                <span className="inline-block rounded-full bg-[#d7fe3b] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#070d02]">
                  🔥 Oferta Principal · Producto Estrella
                </span>
                <h2 className="text-base font-extrabold text-white sm:text-lg">
                  ObraPro · Pack 90 días con 20% OFF
                </h2>
                <p className="text-xs text-white/75">
                  Calculadora rápida de materiales, Asistente IA por voz, presupuestos PDF con tu
                  logo y nube por obra.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/apps/$slug"
                  params={{ slug: "calculadora_obras" }}
                  className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-bold text-white hover:border-[#d7fe3b]/60 hover:text-[#d7fe3b]"
                >
                  Ver fotos y detalles
                </Link>
              </div>
            </div>

            {!session && search.payment !== "success" && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d7fe3b]/25 bg-[#d7fe3b]/5 p-4 text-xs text-white/85">
                <p>
                  Podés <b className="text-[#38bdf8]">pagar directo con Mercado Pago</b> sin
                  registrarte antes, o iniciar sesión{" "}
                  <b className="text-[#d7fe3b]">con una sola cuenta</b> para activar tu prueba
                  gratis y usar todas las apps.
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
            {session && (
              <NewsletterOptInBanner
                accessToken={session.access_token}
                userId={session.user.id}
                appSlug={search.app}
              />
            )}
            {search.payment === "success" && !session && (
              <div className="space-y-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-5 text-sm text-emerald-100">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <div className="space-y-1">
                    <p className="font-bold text-white">
                      ¡Pago recibido en Mercado Pago! Falta vincular tu acceso a tu cuenta
                    </p>
                    <p className="text-xs text-emerald-100/85">
                      Ingresá con Google o creá tu cuenta en segundos para acreditar los días de tu
                      suscripción automáticamente.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={submittingAuth}
                    onClick={() => void handleGoogle()}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#0b0f0a] shadow hover:bg-white/90 disabled:opacity-50"
                  >
                    <GoogleIcon />
                    <span>Activar con Google</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthFor(null, "signup")}
                    className="neon-lime-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold !text-[#070d02]"
                  >
                    <span>Crear cuenta / Iniciar sesión</span>
                  </button>
                </div>
              </div>
            )}
            {search.payment === "success" && session && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  <span>
                    {claimingPayment
                      ? "Verificando y acreditando tu pago de Mercado Pago…"
                      : "¡Pago recibido! En unos segundos se acreditan los días en tu cuenta."}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={claimingPayment}
                  onClick={() => {
                    claimedUserKeyRef.current = null;
                    void claimPendingGuestPayments(session);
                    void loadAccountData(session);
                  }}
                  className="rounded-lg bg-emerald-400/20 px-3 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-400/30 disabled:opacity-50"
                >
                  {claimingPayment ? "Verificando…" : "Verificar licencia ahora"}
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
                const isDevSuper = isDeveloperEmail(session?.user?.email) || isAdmin;
                const active = (isDevSuper && app.status === "available") || isLicenseValid(lic);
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
                    className={`flex min-w-0 flex-col justify-between rounded-2xl border p-4 sm:p-6 ${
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
                            {isDevSuper
                              ? "Desarrollador · Superusuario"
                              : lic?.plan_type === "pago_unico" && lic.expires_at === null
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

                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-xl font-bold text-white">{app.name}</h2>
                          <p className="mt-1 text-sm text-white/75">
                            {APP_TAGLINE_OVERRIDES[app.slug] ?? app.tagline}
                          </p>
                        </div>
                      </div>
                      {app.status === "available" && (
                        <Link
                          to="/apps/$slug"
                          params={{ slug: app.slug }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#d7fe3b] hover:underline"
                        >
                          Ver más fotos reales y detalles completos →
                        </Link>
                      )}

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
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#d7fe3b]/55 bg-[#d7fe3b]/15 px-4 py-2.5 text-sm font-bold text-[#d7fe3b] transition-colors hover:bg-[#d7fe3b]/25"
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
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
                          <div className="space-y-2">
                            <MercadoPagoButton
                              loading={payingSlug === app.slug}
                              onClick={() => void handleCheckout(app.slug, chosenPlan.id)}
                              label="Pagar con Mercado Pago"
                              amountLabel={formatArs(chosenPlan.priceArs)}
                            />
                            <div className="flex flex-col items-center gap-1">
                              <MercadoPagoBadge
                                text={`${active ? "Suma" : "Activa"} ${chosenPlan.days} días al instante · Sin débito automático`}
                              />
                            </div>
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
          aria-labelledby="portal-auth-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setAuthModalOpen(false);
              setAuthReasonApp(null);
            }
          }}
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
              <h2 id="portal-auth-dialog-title" className="text-xl font-bold text-white">
                {search.payment === "success"
                  ? "Vinculá tu pago a tu cuenta"
                  : authReasonApp
                    ? `Probá ${authReasonApp} gratis con tu cuenta`
                    : "Ingresá a tu cuenta"}
              </h2>
              <p className="text-xs leading-relaxed text-white/70">
                {search.payment === "success" ? (
                  <>
                    Apenas ingreses o crees tu cuenta,{" "}
                    <b className="text-[#d7fe3b]">tu suscripción pagada en Mercado Pago</b> se
                    activa automáticamente.
                  </>
                ) : (
                  <>
                    <b className="text-[#d7fe3b]">Una sola cuenta para todo:</b> iniciando sesión
                    podés activar tu prueba gratis y usar todas las apps disponibles de Impulsa Tu
                    Negocio.
                  </>
                )}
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
                className={`rounded-lg py-2 font-bold ${modoAuth === "login" ? "neon-lime-btn !text-[#070d02]" : "text-white/70"}`}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => setModoAuth("signup")}
                className={`rounded-lg py-2 font-bold ${modoAuth === "signup" ? "neon-lime-btn !text-[#070d02]" : "text-white/70"}`}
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
                className="neon-lime-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold !text-[#070d02] disabled:opacity-50"
              >
                {submittingAuth && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{modoAuth === "signup" ? "Crear cuenta gratis" : "Ingresar"}</span>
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
