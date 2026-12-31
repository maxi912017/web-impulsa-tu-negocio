import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import {
  calcDiscountedPrice,
  fetchAppsCatalog,
  formatArs,
  type AppPlan,
  type AppProduct,
} from "@/lib/apps-catalog";
import { getPortalSupabase, isPortalSupabaseConfigured } from "@/lib/supabase-client";
import { SITE_URL } from "@/lib/seo-schema";

interface AdminLicenseRow {
  user_id: string;
  app_slug: string;
  status: string;
  plan_type: string;
  expires_at: string | null;
  created_at: string;
}

interface AdminPaymentRow {
  id: string;
  user_id: string;
  app_slug: string;
  mp_payment_id: string;
  amount: number;
  currency: string;
  status: string;
  days_granted: number;
  created_at: string;
}

interface AdminProfileRow {
  id: string;
  email: string;
  nombre: string;
  rol: string;
}

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Panel Superusuario | Impulsa Tu Negocio" },
      { name: "robots", content: "noindex, nofollow" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/admin` }],
  }),
  component: AdminPage,
});

function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [apps, setApps] = useState<AppProduct[]>([]);
  const [licenses, setLicenses] = useState<AdminLicenseRow[]>([]);
  const [payments, setPayments] = useState<AdminPaymentRow[]>([]);
  const [profiles, setProfiles] = useState<AdminProfileRow[]>([]);
  const [savingSlug, setSavingSlug] = useState<string | null>(null);
  const [webhookStatus, setWebhookStatus] = useState<string | null>(null);
  const [checkingWebhook, setCheckingWebhook] = useState(false);
  const [mailAudience, setMailAudience] = useState<"updates" | "promos" | "both">("updates");
  const [mailSubject, setMailSubject] = useState("");
  const [mailBullets, setMailBullets] = useState("");
  const [sendingMail, setSendingMail] = useState(false);

  const loadAdminData = useCallback(async (activeSession: Session | null) => {
    const sb = getPortalSupabase();
    if (!sb || !activeSession?.user) {
      setIsAdmin(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data: me } = await sb
        .from("profiles")
        .select("rol")
        .eq("id", activeSession.user.id)
        .maybeSingle();
      const adminOk = (me as { rol?: string } | null)?.rol === "admin";
      setIsAdmin(adminOk);
      if (!adminOk) return;

      const [catalog, licRes, payRes, profRes] = await Promise.all([
        fetchAppsCatalog(sb),
        sb
          .from("user_licenses")
          .select("user_id, app_slug, status, plan_type, expires_at, created_at")
          .order("created_at", { ascending: false })
          .limit(30),
        sb
          .from("payments")
          .select(
            "id, user_id, app_slug, mp_payment_id, amount, currency, status, days_granted, created_at",
          )
          .order("created_at", { ascending: false })
          .limit(30),
        sb.from("profiles").select("id, email, nombre, rol").limit(50),
      ]);
      setApps(catalog);
      setLicenses((licRes.data as AdminLicenseRow[] | null) ?? []);
      setPayments((payRes.data as AdminPaymentRow[] | null) ?? []);
      setProfiles((profRes.data as AdminProfileRow[] | null) ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const sb = getPortalSupabase();
    if (!sb) {
      setLoading(false);
      return;
    }
    void sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      void loadAdminData(data.session);
    });
    const { data: listener } = sb.auth.onAuthStateChange((_ev, nextSession) => {
      setSession(nextSession);
      void loadAdminData(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, [loadAdminData]);

  const updateAppField = <K extends keyof AppProduct>(
    slug: string,
    field: K,
    value: AppProduct[K],
  ) => {
    setApps((prev) => prev.map((a) => (a.slug === slug ? { ...a, [field]: value } : a)));
  };

  const updatePlanField = <K extends keyof AppPlan>(
    slug: string,
    index: number,
    field: K,
    value: AppPlan[K],
  ) => {
    setApps((prev) =>
      prev.map((a) => {
        if (a.slug !== slug) return a;
        const plans = a.plans.map((p, i) => (i === index ? { ...p, [field]: value } : p));
        const base = plans[0];
        if (!base || base.priceArs <= 0 || base.days <= 0) return { ...a, plans };

        // Si cambió el plan base, recalcular automáticamente los planes con % de descuento.
        if (index === 0 && (field === "priceArs" || field === "days")) {
          const recalculated = plans.map((p, i) => {
            if (i === 0 || !p.discountPercent || p.discountPercent <= 0) return p;
            const { regularPriceArs, finalPriceArs } = calcDiscountedPrice(
              base.priceArs,
              base.days,
              p.days,
              p.discountPercent,
            );
            return {
              ...p,
              regularPriceArs,
              priceArs: finalPriceArs,
              badge: `Ahorrás ${p.discountPercent}%`,
            };
          });
          return { ...a, plans: recalculated };
        }

        // Si cambió % de descuento o días en un plan secundario, recalcular su precio automáticamente.
        if (index > 0 && (field === "discountPercent" || field === "days")) {
          const target = plans[index];
          if (target && target.discountPercent && target.discountPercent > 0) {
            const { regularPriceArs, finalPriceArs } = calcDiscountedPrice(
              base.priceArs,
              base.days,
              target.days,
              target.discountPercent,
            );
            plans[index] = {
              ...target,
              regularPriceArs,
              priceArs: finalPriceArs,
              badge: `Ahorrás ${target.discountPercent}%`,
            };
          } else if (target && field === "discountPercent") {
            const { regularPriceArs } = calcDiscountedPrice(
              base.priceArs,
              base.days,
              target.days,
              0,
            );
            plans[index] = {
              ...target,
              discountPercent: undefined,
              regularPriceArs: undefined,
              priceArs: regularPriceArs,
            };
          }
        }
        return { ...a, plans };
      }),
    );
  };

  const addPlan = (slug: string) => {
    setApps((prev) =>
      prev.map((a) => {
        if (a.slug !== slug) return a;
        const next: AppPlan = {
          id: `plan_${Date.now().toString().slice(-4)}`,
          label: "Nuevo plan",
          priceArs: 25000,
          days: 30,
          planType: "mensual",
        };
        return { ...a, plans: [...a.plans, next] };
      }),
    );
  };

  const removePlan = (slug: string, index: number) => {
    setApps((prev) =>
      prev.map((a) =>
        a.slug === slug ? { ...a, plans: a.plans.filter((_, i) => i !== index) } : a,
      ),
    );
  };

  const saveApp = async (app: AppProduct) => {
    const sb = getPortalSupabase();
    if (!sb) return;
    setSavingSlug(app.slug);
    try {
      const cleanPlans = app.plans
        .map((p) => ({
          id: p.id.trim(),
          label: p.label.trim(),
          priceArs: Math.round(Number(p.priceArs)),
          days: Math.round(Number(p.days)),
          planType: p.planType === "pago_unico" ? "pago_unico" : "mensual",
          ...(p.badge?.trim() ? { badge: p.badge.trim() } : {}),
          ...(p.discountPercent && p.discountPercent > 0
            ? { discountPercent: Math.round(p.discountPercent) }
            : {}),
          ...(p.regularPriceArs && p.regularPriceArs > p.priceArs
            ? { regularPriceArs: Math.round(p.regularPriceArs) }
            : {}),
        }))
        .filter((p) => p.id && p.label && p.priceArs > 0 && p.days > 0);

      const { error } = await sb
        .from("apps_catalog")
        .update({
          name: app.name.trim(),
          short_name: app.shortName.trim(),
          tagline: app.tagline.trim(),
          app_url: app.appUrl.trim(),
          trial_days: Math.max(0, Math.min(365, Math.round(Number(app.trialDays) || 0))),
          status: app.status,
          plans: cleanPlans,
          updated_at: new Date().toISOString(),
        })
        .eq("slug", app.slug);

      if (error) throw error;
      toast.success(
        `${app.shortName} actualizado. Los precios ya impactaron en la landing, /mis-apps, ObraPro y Mercado Pago.`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar.");
    } finally {
      setSavingSlug(null);
    }
  };

  const checkWebhookHealth = async () => {
    setCheckingWebhook(true);
    setWebhookStatus(null);
    try {
      const res = await fetch("/api/mp/webhook");
      const json = (await res.json()) as { ok?: boolean; service?: string };
      if (res.ok && json.ok) {
        setWebhookStatus("OK · Endpoint /api/mp/webhook respondiendo (200).");
      } else {
        setWebhookStatus(`Error HTTP ${res.status}`);
      }
    } catch {
      setWebhookStatus("No se pudo conectar con /api/mp/webhook.");
    } finally {
      setCheckingWebhook(false);
    }
  };

  const emailById = (uid: string) => profiles.find((p) => p.id === uid)?.email ?? uid.slice(0, 8);

  return (
    <div className="min-h-screen bg-[#0b0f0a] px-4 py-8 text-[#f1f5f0] sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-3 text-xs text-white/60">
              <Link to="/mis-apps" className="inline-flex items-center gap-1 hover:text-[#d7fe3b]">
                <ArrowLeft size={14} /> Volver a Mis Apps
              </Link>
              <span>·</span>
              <Link to="/" className="hover:text-[#d7fe3b]">
                Ir a la Landing
              </Link>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Panel Superusuario · Precios y Apps
            </h1>
          </div>
          {session && isAdmin && (
            <button
              type="button"
              onClick={() => void loadAdminData(session)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Actualizar
            </button>
          )}
        </header>

        {!isPortalSupabaseConfigured ? (
          <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-6 text-sm text-amber-100">
            Faltan las variables de Supabase en Vercel.
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center py-20 text-sm text-white/70">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#d7fe3b]" /> Cargando panel…
          </div>
        ) : !session ? (
          <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-white/10 bg-[#111710] p-6 text-center">
            <ShieldAlert className="mx-auto h-10 w-10 text-amber-300" />
            <h2 className="text-lg font-bold text-white">Iniciá sesión primero</h2>
            <p className="text-xs text-white/70">
              Ingresá con tu cuenta de desarrollador desde{" "}
              <Link to="/mis-apps" className="text-[#d7fe3b] underline">
                /mis-apps
              </Link>{" "}
              y volvé a este panel.
            </p>
          </div>
        ) : !isAdmin ? (
          <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-red-400/30 bg-red-500/10 p-6 text-center">
            <ShieldAlert className="mx-auto h-10 w-10 text-red-300" />
            <h2 className="text-lg font-bold text-white">Acceso restringido</h2>
            <p className="text-xs text-white/75">
              La cuenta <b>{session.user.email}</b> no tiene rol de superusuario (`admin`).
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            <section className="rounded-2xl border border-white/10 bg-[#111710] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="flex items-center gap-2 text-base font-bold text-white">
                    <Activity size={16} className="text-[#d7fe3b]" /> Estado de Mercado Pago y
                    Webhook
                  </h2>
                  <p className="text-xs text-white/65">
                    Los precios que guardes abajo se cobran automáticamente en cada orden de{" "}
                    <code>/api/mp/checkout</code> (Orders API) — Mercado Pago no guarda precios
                    fijos aparte.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={checkingWebhook}
                  onClick={() => void checkWebhookHealth()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
                >
                  {checkingWebhook && <Loader2 size={13} className="animate-spin" />}
                  Probar endpoint webhook
                </button>
              </div>
              {webhookStatus && (
                <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-200">
                  <CheckCircle2 size={14} /> {webhookStatus}
                </div>
              )}
              <p className="mt-3 text-[11px] text-white/55">
                Para probar pagos reales o sandbox desde <code>/mis-apps</code>, verificá tener
                cargados en Vercel (<code>impulsa-tu-negocio.dev</code>):{" "}
                <code>MP_ACCESS_TOKEN</code>, <code>MP_WEBHOOK_SECRET</code> y{" "}
                <code>SUPABASE_SERVICE_ROLE_KEY</code>.
              </p>
            </section>

            {apps.map((app) => (
              <section
                key={app.slug}
                className="space-y-5 rounded-2xl border border-white/10 bg-[#111710] p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <span className="font-mono text-xs text-[#d7fe3b]">{app.slug}</span>
                    <h2 className="text-xl font-bold text-white">{app.shortName}</h2>
                  </div>
                  <button
                    type="button"
                    disabled={savingSlug === app.slug}
                    onClick={() => void saveApp(app)}
                    className="neon-lime-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold !text-[#070d02] disabled:opacity-50"
                  >
                    {savingSlug === app.slug ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Save size={14} />
                    )}
                    Guardar cambios
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="space-y-1 text-xs sm:col-span-2">
                    <span className="text-white/65">Nombre completo</span>
                    <input
                      className="h-9 w-full rounded-lg border border-white/15 bg-black/40 px-3 text-xs text-white"
                      value={app.name}
                      onChange={(e) => updateAppField(app.slug, "name", e.target.value)}
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-white/65">Días de demo gratis</span>
                    <input
                      type="number"
                      min={0}
                      max={365}
                      className="h-9 w-full rounded-lg border border-white/15 bg-black/40 px-3 text-xs text-white"
                      value={app.trialDays}
                      onChange={(e) =>
                        updateAppField(app.slug, "trialDays", Number(e.target.value) || 0)
                      }
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-white/65">Estado</span>
                    <select
                      className="h-9 w-full rounded-lg border border-white/15 bg-black/40 px-3 text-xs text-white"
                      value={app.status}
                      onChange={(e) =>
                        updateAppField(
                          app.slug,
                          "status",
                          e.target.value === "available" ? "available" : "coming_soon",
                        )
                      }
                    >
                      <option value="available">Disponible</option>
                      <option value="coming_soon">Próximamente</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs sm:col-span-2">
                    <span className="text-white/65">Tagline</span>
                    <input
                      className="h-9 w-full rounded-lg border border-white/15 bg-black/40 px-3 text-xs text-white"
                      value={app.tagline}
                      onChange={(e) => updateAppField(app.slug, "tagline", e.target.value)}
                    />
                  </label>
                  <label className="space-y-1 text-xs sm:col-span-2">
                    <span className="text-white/65">URL de la app</span>
                    <input
                      className="h-9 w-full rounded-lg border border-white/15 bg-black/40 px-3 text-xs text-white"
                      value={app.appUrl}
                      onChange={(e) => updateAppField(app.slug, "appUrl", e.target.value)}
                    />
                  </label>
                </div>

                <div className="space-y-3 border-t border-white/10 pt-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">Planes y precios (ARS)</h3>
                    <button
                      type="button"
                      onClick={() => addPlan(app.slug)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/10"
                    >
                      <Plus size={13} /> Agregar plan
                    </button>
                  </div>

                  {app.plans.length === 0 ? (
                    <p className="text-xs text-white/50">Sin planes configurados todavía.</p>
                  ) : (
                    <div className="space-y-2">
                      {app.plans.map((p, idx) => (
                        <div
                          key={`${app.slug}-${idx}`}
                          className="space-y-1.5 rounded-xl border border-white/10 bg-black/30 p-3"
                        >
                          <div className="grid gap-2 sm:grid-cols-12 sm:items-end">
                            <label className="space-y-1 text-[11px] sm:col-span-2">
                              <span className="text-white/55">ID</span>
                              <input
                                className="h-8 w-full rounded-md border border-white/15 bg-black/50 px-2 font-mono text-xs text-white"
                                value={p.id}
                                onChange={(e) =>
                                  updatePlanField(app.slug, idx, "id", e.target.value)
                                }
                              />
                            </label>
                            <label className="space-y-1 text-[11px] sm:col-span-2">
                              <span className="text-white/55">Nombre visible</span>
                              <input
                                className="h-8 w-full rounded-md border border-white/15 bg-black/50 px-2 text-xs text-white"
                                value={p.label}
                                onChange={(e) =>
                                  updatePlanField(app.slug, idx, "label", e.target.value)
                                }
                              />
                            </label>
                            <label className="space-y-1 text-[11px] sm:col-span-2">
                              <span className="text-white/55">
                                {idx === 0 ? "Precio base ARS" : "Precio final ARS"}
                              </span>
                              <input
                                type="number"
                                min={1}
                                className="h-8 w-full rounded-md border border-white/15 bg-black/50 px-2 text-xs font-bold text-[#d7fe3b]"
                                value={p.priceArs}
                                onChange={(e) =>
                                  updatePlanField(
                                    app.slug,
                                    idx,
                                    "priceArs",
                                    Number(e.target.value) || 0,
                                  )
                                }
                              />
                            </label>
                            <label className="space-y-1 text-[11px] sm:col-span-1">
                              <span className="text-white/55">Días</span>
                              <input
                                type="number"
                                min={1}
                                className="h-8 w-full rounded-md border border-white/15 bg-black/50 px-2 text-xs text-white"
                                value={p.days}
                                onChange={(e) =>
                                  updatePlanField(
                                    app.slug,
                                    idx,
                                    "days",
                                    Number(e.target.value) || 0,
                                  )
                                }
                              />
                            </label>
                            <label className="space-y-1 text-[11px] sm:col-span-1">
                              <span className="text-white/55">% Dto.</span>
                              <input
                                type="number"
                                min={0}
                                max={95}
                                disabled={idx === 0}
                                placeholder={idx === 0 ? "—" : "20"}
                                className="h-8 w-full rounded-md border border-white/15 bg-black/50 px-2 text-xs text-emerald-300 disabled:opacity-40"
                                value={p.discountPercent ?? ""}
                                onChange={(e) =>
                                  updatePlanField(
                                    app.slug,
                                    idx,
                                    "discountPercent",
                                    e.target.value === "" ? undefined : Number(e.target.value),
                                  )
                                }
                              />
                            </label>
                            <label className="space-y-1 text-[11px] sm:col-span-3">
                              <span className="text-white/55">Etiqueta (opcional)</span>
                              <input
                                className="h-8 w-full rounded-md border border-white/15 bg-black/50 px-2 text-xs text-white"
                                placeholder="Ej. Ahorrás 20%"
                                value={p.badge ?? ""}
                                onChange={(e) =>
                                  updatePlanField(app.slug, idx, "badge", e.target.value)
                                }
                              />
                            </label>
                            <div className="flex justify-end sm:col-span-1">
                              <button
                                type="button"
                                onClick={() => removePlan(app.slug, idx)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-400/20 text-red-300 hover:bg-red-500/15"
                                title="Eliminar plan"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                          {idx > 0 && p.regularPriceArs && p.regularPriceArs > p.priceArs && (
                            <p className="text-[11px] text-white/60">
                              Precio sin descuento:{" "}
                              <span className="line-through">{formatArs(p.regularPriceArs)}</span> →
                              Con <b>{p.discountPercent}% OFF</b>:{" "}
                              <b className="text-[#d7fe3b]">{formatArs(p.priceArs)}</b> (ahorro:{" "}
                              {formatArs(p.regularPriceArs - p.priceArs)})
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            ))}

            <section className="rounded-2xl border border-white/10 bg-[#111710] p-5">
              <div className="space-y-3">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-bold text-white">
                    <Mail size={16} className="text-[#d7fe3b]" /> Enviar aviso de actualización o
                    descuento por correo
                  </h3>
                  <p className="mt-1 text-xs text-white/65">
                    Envía un correo automático únicamente a los usuarios que aceptaron recibir
                    novedades o promociones.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="space-y-1 text-xs text-white/75">
                    <span>Audiencia</span>
                    <select
                      value={mailAudience}
                      onChange={(e) =>
                        setMailAudience(e.target.value as "updates" | "promos" | "both")
                      }
                      className="h-9 w-full rounded-lg border border-white/15 bg-black/40 px-2.5 text-white outline-none focus:border-[#d7fe3b]"
                    >
                      <option value="updates">Avisos de nuevas versiones</option>
                      <option value="promos">Promociones y descuentos</option>
                      <option value="both">Todos los suscriptos</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs text-white/75 sm:col-span-2">
                    <span>Asunto del correo</span>
                    <input
                      value={mailSubject}
                      onChange={(e) => setMailSubject(e.target.value)}
                      placeholder="Ej. Nueva versión ObraPro: módulo Presupuestos + Cómputo automático"
                      className="h-9 w-full rounded-lg border border-white/15 bg-black/40 px-3 text-white outline-none focus:border-[#d7fe3b]"
                    />
                  </label>
                </div>
                <label className="block space-y-1 text-xs text-white/75">
                  <span>Novedades incluidas (una por línea)</span>
                  <textarea
                    rows={3}
                    value={mailBullets}
                    onChange={(e) => setMailBullets(e.target.value)}
                    placeholder={"• Nuevo módulo independiente de Presupuestos\n• Cómputo automático de materiales\n• Tutoriales paso a paso en todos los módulos"}
                    className="w-full rounded-lg border border-white/15 bg-black/40 p-2.5 text-white outline-none focus:border-[#d7fe3b]"
                  />
                </label>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={sendingMail || !mailSubject.trim() || !mailBullets.trim()}
                    onClick={async () => {
                      if (!session?.access_token) return;
                      const highlights = mailBullets
                        .split(/\r?\n/)
                        .map((l) => l.replace(/^[•\-*]\s*/, "").trim())
                        .filter(Boolean);
                      if (highlights.length === 0) return;
                      setSendingMail(true);
                      try {
                        const res = await fetch("/api/admin/broadcast-update", {
                          method: "POST",
                          headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${session.access_token}`,
                          },
                          body: JSON.stringify({
                            audience: mailAudience,
                            subject: mailSubject.trim(),
                            highlights,
                          }),
                        });
                        const json = (await res.json()) as {
                          ok?: boolean;
                          sentCount?: number;
                          error?: string;
                        };
                        if (!res.ok || !json.ok) {
                          throw new Error(json.error || "No se pudo enviar.");
                        }
                        toast.success(`Correo enviado a ${json.sentCount ?? 0} suscriptores.`);
                        setMailSubject("");
                        setMailBullets("");
                      } catch (err) {
                        toast.error(err instanceof Error ? err.message : "Error enviando correos.");
                      } finally {
                        setSendingMail(false);
                      }
                    }}
                    className="neon-lime-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold !text-[#070d02] disabled:opacity-50"
                  >
                    {sendingMail ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                    <span>Enviar por mail</span>
                  </button>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#111710] p-5">
              <h3 className="mb-3 text-base font-bold text-white">
                Licencias registradas ({licenses.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-white/50">
                    <tr>
                      <th className="py-2 pr-4">Usuario</th>
                      <th className="py-2 pr-4">App</th>
                      <th className="py-2 pr-4">Plan</th>
                      <th className="py-2 pr-4">Estado</th>
                      <th className="py-2">Vence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-white/85">
                    {licenses.map((lic) => (
                      <tr key={`${lic.user_id}-${lic.app_slug}`}>
                        <td className="py-2 pr-4">{emailById(lic.user_id)}</td>
                        <td className="py-2 pr-4 font-mono">{lic.app_slug}</td>
                        <td className="py-2 pr-4">{lic.plan_type}</td>
                        <td className="py-2 pr-4">{lic.status}</td>
                        <td className="py-2">
                          {lic.expires_at
                            ? new Date(lic.expires_at).toLocaleDateString("es-AR")
                            : "Vitalicio"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#111710] p-5">
              <h3 className="mb-3 text-base font-bold text-white">
                Pagos registrados ({payments.length})
              </h3>
              {payments.length === 0 ? (
                <p className="text-xs text-white/55">Todavía no hay pagos acreditados.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/10 text-white/50">
                      <tr>
                        <th className="py-2 pr-4">Fecha</th>
                        <th className="py-2 pr-4">Usuario</th>
                        <th className="py-2 pr-4">App</th>
                        <th className="py-2 pr-4">Orden MP</th>
                        <th className="py-2 pr-4">Monto</th>
                        <th className="py-2">Días</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 text-white/85">
                      {payments.map((pay) => (
                        <tr key={pay.id}>
                          <td className="py-2 pr-4">
                            {new Date(pay.created_at).toLocaleDateString("es-AR")}
                          </td>
                          <td className="py-2 pr-4">{emailById(pay.user_id)}</td>
                          <td className="py-2 pr-4 font-mono">{pay.app_slug}</td>
                          <td className="py-2 pr-4 font-mono">{pay.mp_payment_id}</td>
                          <td className="py-2 pr-4">{formatArs(pay.amount)}</td>
                          <td className="py-2">+{pay.days_granted} días</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
