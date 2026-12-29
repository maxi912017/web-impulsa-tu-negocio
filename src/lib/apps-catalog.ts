import type { SupabaseClient } from "@supabase/supabase-js";

export type AppPlanType = "mensual" | "pago_unico";

export interface AppPlan {
  id: string;
  label: string;
  priceArs: number;
  days: number;
  planType: AppPlanType;
  badge?: string;
  discountPercent?: number;
  regularPriceArs?: number;
}

export function calcDiscountedPrice(
  basePriceArs: number,
  baseDays: number,
  targetDays: number,
  discountPercent: number,
): { regularPriceArs: number; finalPriceArs: number } {
  const safeBaseDays = baseDays > 0 ? baseDays : 30;
  const regularPriceArs = Math.round(basePriceArs * (targetDays / safeBaseDays));
  const pct = Math.max(0, Math.min(95, discountPercent));
  const finalPriceArs = Math.round(regularPriceArs * (1 - pct / 100));
  return { regularPriceArs, finalPriceArs };
}

export interface AppProduct {
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  appUrl: string;
  trialDays: number;
  status: "available" | "coming_soon";
  features: string[];
  plans: AppPlan[];
}

export const APPS_CATALOG: AppProduct[] = [
  {
    slug: "calculadora_obras",
    name: "ObraPro · Gestión de Obras y Cómputo de Materiales",
    shortName: "ObraPro",
    tagline:
      "Calculadora rápida de materiales para el corralón, presupuestos editables en PDF con tu logo y Asistente por voz con IA.",
    description:
      "App integral de gestión de obras pensada para albañiles, Maestros Mayores de Obra y empresas constructoras. Dictale medidas por voz o cargalas desde tu celular, obtené la lista exacta redondeada para el corralón, armá presupuestos editables con escala UOCRA y mandá el PDF con tu logo por WhatsApp.",
    appUrl: "https://obras.impulsatunegocio.digital",
    trialDays: 3,
    status: "available",
    features: [
      "Calculadora rápida de materiales listos para el corralón (por medidas o voz con IA) para mandar por WhatsApp o PDF",
      "Presupuestos reales editables ítem por ítem: Trabajo completo o Solo Mano de obra, márgenes e impuestos + PDF con tu logo",
      "Gestión integral de obras: avance, finanzas, caja, recordatorios y nube privada por obra para planos y comprobantes",
      "Escalas UOCRA actualizadas + control de empleados, jornales y pagos",
      "Demo completa y sin marca de agua durante tus días de prueba gratis",
    ],
    plans: [
      {
        id: "mensual_30",
        label: "Pase 30 días",
        priceArs: 40000,
        days: 30,
        planType: "mensual",
        badge: "Más elegido",
      },
      {
        id: "trimestral_90",
        label: "Pack 90 días",
        priceArs: 96000,
        regularPriceArs: 120000,
        discountPercent: 20,
        days: 90,
        planType: "mensual",
        badge: "Ahorrás 20%",
      },
    ],
  },
  {
    slug: "esquemas_unifilares",
    name: "Esquemas Unifilares Rápidos · AEA",
    shortName: "Unifilares",
    tagline:
      "Creá esquemas unifilares claros y prolijos en minutos, sin las complicaciones de aprender programas complejos.",
    description:
      "Diseñá diagramas unifilares domiciliarios y comerciales listos para entregar en alta resolución (PNG 300 DPI y SVG vectorial) desde tu PC o celular.",
    appUrl: "https://unifilares.impulsatunegocio.digital",
    trialDays: 3,
    status: "available",
    features: [
      "Armá diagramas unifilares en minutos sin aprender programas CAD complejos",
      "Acometida, medidor, térmicas, diferenciales y circuitos listos para conectar",
      "Exportación limpia en PNG 300 DPI y SVG vectorial en Plan Premium",
      "Soporte técnico directo por WhatsApp e instalable en PC y móvil (PWA)",
    ],
    plans: [
      {
        id: "mensual_30",
        label: "Pase 30 días",
        priceArs: 18000,
        days: 30,
        planType: "mensual",
        badge: "Acceso inmediato",
      },
      {
        id: "trimestral_90",
        label: "Pack 90 días",
        priceArs: 43200,
        regularPriceArs: 54000,
        discountPercent: 20,
        days: 90,
        planType: "mensual",
        badge: "Ahorrás 20%",
      },
    ],
  },
  {
    slug: "gestion_electrica",
    name: "Instalaciones Eléctricas · Cálculos AEA + IA",
    shortName: "ElectroPro",
    tagline: "Cálculos eléctricos AEA 90364, listados con IA y presupuestos PDF con tu logo.",
    description:
      "Suite completa para electricistas e instaladores: dimensionamiento de conductores (Iz según método de instalación), ITM, diferenciales y caída de tensión bajo guía AEA 90364, presupuestos y listas de materiales con IA, PDFs con tu logo y gestión de obras desde PC o celular (PWA).",
    appUrl: "https://electricistas.impulsatunegocio.digital",
    trialDays: 7,
    status: "available",
    features: [
      "Cálculo de proyectos eléctricos bajo Reglamentación AEA 90364 (DPMS, cables Iz, ITM, ID y ΔU ≤ 3%)",
      "Presupuestos y listas de materiales inteligentes con IA (pegando notas o textos) en ARS/USD",
      "Informes técnicos y presupuestos PDF limpios con tu propio logo y datos profesionales",
      "Gestión de obras, trabajos, caja, agenda, archivos en la nube y uso en PC y celular (PWA)",
    ],
    plans: [
      {
        id: "mensual_30",
        label: "Pase 30 días",
        priceArs: 40000,
        days: 30,
        planType: "mensual",
        badge: "Más elegido",
      },
      {
        id: "trimestral_90",
        label: "Pack 90 días",
        priceArs: 96000,
        regularPriceArs: 120000,
        discountPercent: 20,
        days: 90,
        planType: "mensual",
        badge: "Ahorrás 20%",
      },
    ],
  },
  {
    slug: "turnos_oficios",
    name: "TurnoPro · Agenda, Señas y Clientes",
    shortName: "TurnoPro",
    tagline: "Turnos online con recordatorio automático por WhatsApp y cobro de señas",
    description:
      "Próximamente disponible: sistema simple para estudios, estética, talleres y servicios técnicos que necesitan organizar turnos, confirmar por WhatsApp y reducir ausencias con señas previas.",
    appUrl: "https://www.impulsatunegocio.digital/mis-apps",
    trialDays: 3,
    status: "coming_soon",
    features: [
      "Link propio para que tus clientes reserven turno en segundos desde Instagram",
      "Recordatorios automáticos para evitar ausencias y huecos en la agenda",
      "Cobro de señas con Mercado Pago e historial por cliente",
      "Instalable en celular y PC con 1 sola cuenta del ecosistema",
    ],
    plans: [],
  },
];

export function findAppProduct(slug: string): AppProduct | undefined {
  return APPS_CATALOG.find((a) => a.slug === slug);
}

export function findAppPlan(
  slug: string,
  planId: string,
): { app: AppProduct; plan: AppPlan } | undefined {
  const app = findAppProduct(slug);
  if (!app || app.status !== "available") return undefined;
  const plan = app.plans.find((p) => p.id === planId);
  if (!plan) return undefined;
  return { app, plan };
}

export function formatArs(amount: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface DbAppCatalogRow {
  slug: string;
  name: string;
  short_name: string;
  tagline: string;
  description: string;
  app_url: string;
  trial_days: number;
  status: string;
  features: unknown;
  plans: unknown;
  sort_order?: number;
}

export function mapDbCatalogRow(row: DbAppCatalogRow): AppProduct {
  const features = Array.isArray(row.features)
    ? row.features.filter((f): f is string => typeof f === "string")
    : [];
  const plans: AppPlan[] = Array.isArray(row.plans)
    ? row.plans
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === "object"))
        .map((p) => ({
          id: String(p["id"] ?? ""),
          label: String(p["label"] ?? ""),
          priceArs: Number(p["priceArs"] ?? 0),
          days: Number(p["days"] ?? 30),
          planType: p["planType"] === "pago_unico" ? "pago_unico" : "mensual",
          ...(typeof p["badge"] === "string" && p["badge"].trim()
            ? { badge: p["badge"].trim() }
            : {}),
          ...(Number.isFinite(Number(p["discountPercent"])) && Number(p["discountPercent"]) > 0
            ? { discountPercent: Number(p["discountPercent"]) }
            : {}),
          ...(Number.isFinite(Number(p["regularPriceArs"])) && Number(p["regularPriceArs"]) > 0
            ? { regularPriceArs: Number(p["regularPriceArs"]) }
            : {}),
        }))
        .filter((p) => p.id && p.label && Number.isFinite(p.priceArs) && p.priceArs > 0)
    : [];

  return {
    slug: row.slug,
    name: row.name,
    shortName: row.short_name,
    tagline: row.tagline,
    description: row.description,
    appUrl: row.app_url,
    trialDays: Math.max(0, Number(row.trial_days ?? 7)),
    status: row.status === "available" ? "available" : "coming_soon",
    features,
    plans,
  };
}

export async function fetchAppsCatalog(sb: SupabaseClient | null): Promise<AppProduct[]> {
  if (!sb) return APPS_CATALOG;
  const { data, error } = await sb
    .from("apps_catalog")
    .select(
      "slug, name, short_name, tagline, description, app_url, trial_days, status, features, plans, sort_order",
    )
    .order("sort_order", { ascending: true });
  if (error || !data || data.length === 0) return APPS_CATALOG;

  const dbProducts = (data as DbAppCatalogRow[]).map(mapDbCatalogRow);
  const existingSlugs = new Set(dbProducts.map((p) => p.slug));
  const extras = APPS_CATALOG.filter((p) => !existingSlugs.has(p.slug));
  return [...dbProducts, ...extras];
}
