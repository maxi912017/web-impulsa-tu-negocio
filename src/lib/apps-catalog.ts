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
    tagline: "Presupuestá más rápido, comprá exacto y controlá cada obra desde tu celular",
    description:
      "Dejá atrás las planillas sueltas y los cálculos a mano. ObraPro reúne cómputo de materiales, presupuestos en PDF con tu logo propio, pagos de personal y proveedores, y toda la documentación de obra en un solo lugar.",
    appUrl: "https://obras.impulsatunegocio.digital",
    trialDays: 7,
    status: "available",
    features: [
      "Calculá materiales exactos en minutos y armá tu lista de compra lista para el corralón",
      "Cargá medidas directo de tus planos o ambiente por ambiente con descuento de aberturas",
      "Generá presupuestos en PDF con el logo y los colores de tu empresa listos para enviar",
      "Controlá el avance de cada obra, pagos a empleados y proveedores, y tu saldo de caja",
      "Guardá comprobantes, fotos y planos en la nube privada de cada proyecto",
      "Usala desde la PC o en el celular, instalable en Android y iPhone como una app nativa",
    ],
    plans: [
      {
        id: "mensual_30",
        label: "Pase 30 días",
        priceArs: 25000,
        days: 30,
        planType: "mensual",
        badge: "Más elegido",
      },
      {
        id: "trimestral_90",
        label: "Pack 90 días",
        priceArs: 65000,
        days: 90,
        planType: "mensual",
        badge: "Ahorrás 13%",
      },
    ],
  },
  {
    slug: "gestion_electrica",
    name: "Instalaciones Eléctricas · Cálculos AEA + IA",
    shortName: "ElectroPro",
    tagline: "Cálculos eléctricos AEA, listados con IA y presupuestos PDF",
    description:
      "Próximamente disponible para suscripción directa desde tu portal: cálculos bajo guía AEA, interpretación de listados con IA, cálculo de movilidad en mapa y presupuestos con membrete propio.",
    appUrl: "https://electricistas.impulsatunegocio.digital",
    trialDays: 7,
    status: "coming_soon",
    features: [
      "Dimensionamiento de conductores, caídas de tensión y protecciones AEA",
      "Armado de listas de materiales pegando notas de WhatsApp con IA",
      "Presupuestos profesionales en PDF con logo propio e índice IPC",
      "Control de obras eléctricas, viáticos y cobros pendientes",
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
  return (data as DbAppCatalogRow[]).map(mapDbCatalogRow);
}
