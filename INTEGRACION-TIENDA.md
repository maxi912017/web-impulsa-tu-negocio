# Integración Tienda SaaS (Hub & Spoke)

Esta landing (`https://www.impulsatunegocio.digital`) actúa como **Hub** central de venta, portal de clientes (`/mis-apps`) y webhook de acreditación para todas las apps satélite (`obra-saas`, etc.).

## 1. Supabase Central
Ejecutá en tu nuevo proyecto de Supabase (en orden) las migraciones de `D:\Servicios Integrales Pampa\obra-saas\supabase\migrations\`:
1. `202612050001_init_ar_constructora.sql`
2. `202612110001_oauth_profile_name.sql`
3. `202612110002_isolated_encrypted_vault.sql`
4. `202612130001_saas_multiusuario.sql`

En **Supabase → Authentication → URL Configuration**:
- **Site URL:** `https://www.impulsatunegocio.digital`
- **Redirect URLs:**
  - `https://www.impulsatunegocio.digital/mis-apps`
  - `https://obras.impulsatunegocio.digital`
  - `http://localhost:3000/mis-apps`
  - `http://localhost:5173`
- Habilitá **Google OAuth** y **Email/Password**.

## 2. Variables en Vercel (Proyecto `impulsa-tu-negocio.dev`)
Agregá estas variables en **Project → Settings → Environment Variables** (Production & Preview):

| Variable | Uso |
|---|---|
| `VITE_SUPABASE_URL` | URL de tu proyecto Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Anon/Publishable key pública |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave secreta solo servidor (para `/api/mp/checkout` y `/api/mp/webhook`) |
| `MP_ACCESS_TOKEN` | Access Token de producción de Mercado Pago |
| `MP_WEBHOOK_SECRET` | Firma secreta del webhook de Mercado Pago (opcional al probar, recomendada en prod) |
| `PUBLIC_SITE_URL` | `https://www.impulsatunegocio.digital` |

## 3. Mercado Pago Developers (Webhook)
En tu aplicación de Mercado Pago:
- **URL de notificación (Webhooks):** `https://www.impulsatunegocio.digital/api/mp/webhook`
- **Eventos:** `Pagos` (`payment`).

## 4. Subdominio en Cloudflare + Vercel (`obra-saas`)
1. Subí `D:\Servicios Integrales Pampa\obra-saas` a un nuevo repositorio de GitHub e importalo en Vercel.
2. Configurá en ese proyecto de Vercel:
   - `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (los mismos del Supabase central).
   - `VITE_PORTAL_URL=https://www.impulsatunegocio.digital`
   - `VITE_APP_SLUG=calculadora_obras`
3. En Vercel del proyecto `obra-saas` agregá el dominio `obras.impulsatunegocio.digital`.
4. En **Cloudflare → DNS** de `impulsatunegocio.digital` agregá:
   - Tipo: `CNAME` · Nombre: `obras` · Destino: `cname.vercel-dns.com` (Proxy apagado / DNS Only hasta emitir SSL).
