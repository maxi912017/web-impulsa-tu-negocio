import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SSO_STORAGE_KEY, ssoCookieStorage } from "./sso-storage";

const supabaseUrl = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)?.trim() ?? "";
const supabasePublishableKey =
  (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined)?.trim() ?? "";

export const isPortalSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

let browserClient: SupabaseClient | null = null;

/** Cliente Supabase singleton para navegador (portal /mis-apps con SSO entre subdominios). */
export function getPortalSupabase(): SupabaseClient | null {
  if (!isPortalSupabaseConfigured || typeof window === "undefined") return null;
  if (!browserClient) {
    browserClient = createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: SSO_STORAGE_KEY,
        storage: ssoCookieStorage,
      },
    });
  }
  return browserClient;
}

/** Cliente administrador de servidor para endpoints /api/mp/*. Nunca importar en componentes cliente. */
export function getSupabaseAdmin(): SupabaseClient {
  const url = (process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "").trim();
  const serviceRoleKey = (process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "").trim();
  if (!url || !serviceRoleKey) {
    throw new Error(
      "Faltan SUPABASE_URL / VITE_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en el servidor.",
    );
  }
  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
