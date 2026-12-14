import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { SITE_EMAIL, SITE_URL } from "@/lib/seo-schema";

export const Route = createFileRoute("/privacidad")({
  head: () => ({
    meta: [
      { title: "Política de Privacidad | Impulsa Tu Negocio" },
      {
        name: "description",
        content:
          "Política de privacidad de Impulsa Tu Negocio y sus aplicaciones SaaS (incluyendo ObraPro). Conocé cómo protegemos tus datos y el uso de Google Sign-In.",
      },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/privacidad` }],
  }),
  component: PrivacidadPage,
});

function PrivacidadPage() {
  return (
    <div className="min-h-screen bg-[#0b0f0a] px-4 py-10 text-[#f1f5f0] sm:px-6">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3 border-b border-white/10 pb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/60 transition-colors hover:text-[#d7fe3b]"
          >
            <ArrowLeft size={14} /> Volver a impulsatunegocio.digital
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            Política de Privacidad
          </h1>
          <p className="text-xs text-white/55">
            Última actualización: diciembre de 2026 · Impulsa Tu Negocio ({SITE_URL})
          </p>
        </header>

        <article className="space-y-6 text-sm leading-relaxed text-white/80">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">1. Responsable y alcance</h2>
            <p>
              Esta política aplica al sitio web{" "}
              <strong className="text-white">impulsatunegocio.digital</strong>, al portal de
              clientes <strong className="text-white">/mis-apps</strong>, a los servicios de diseño
              y desarrollo de sitios web y aplicaciones a medida, y a las aplicaciones SaaS
              ofrecidas por <strong className="text-white">Impulsa Tu Negocio</strong> (incluyendo{" "}
              <strong className="text-white">ObraPro</strong> en{" "}
              <code>obras.impulsatunegocio.digital</code>).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">2. Datos que recopilamos</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-white">Datos de cuenta:</strong> correo electrónico y nombre
                o alias proporcionados al registrarte con email/contraseña o mediante Google
                Sign-In.
              </li>
              <li>
                <strong className="text-white">Datos de facturación y licencias:</strong> historial
                de órdenes, monto, moneda, estado del pago y vencimiento de tu licencia. Los datos
                de tarjeta o medios de pago son procesados exclusivamente por{" "}
                <strong className="text-white">Mercado Pago</strong>; no almacenamos números de
                tarjeta ni códigos de seguridad.
              </li>
              <li>
                <strong className="text-white">Datos de uso en nuestras apps SaaS:</strong> los
                proyectos, cómputos, registros, notas y documentos que cada usuario carga dentro de
                su cuenta se almacenan aislados por usuario y protegidos mediante políticas de
                seguridad a nivel de fila (RLS) y cifrado en el cliente.
              </li>
              <li>
                <strong className="text-white">Formularios de contacto:</strong> nombre, teléfono,
                correo electrónico y mensaje enviados para cotizar webs o sistemas a medida.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">3. Uso de datos de Google (OAuth)</h2>
            <p>
              Al elegir <strong className="text-white">Continuar con Google</strong>, únicamente
              solicitamos los permisos básicos de identidad (correo electrónico y perfil público)
              para crear tu cuenta e iniciar sesión de forma segura en el portal y en las
              aplicaciones habilitadas. No accedemos a tu Gmail, Google Drive, Google Calendar ni a
              tus contactos de Google. No vendemos, alquilamos ni compartimos datos de Google con
              terceros con fines publicitarios o de perfilado.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">4. Proveedores e infraestructura</h2>
            <p>
              Para operar nuestros servicios utilizamos proveedores de infraestructura de primera
              línea: <strong className="text-white">Supabase</strong> (autenticación, base de datos
              y almacenamiento con aislamiento por cuenta),{" "}
              <strong className="text-white">Vercel</strong> (alojamiento y entrega de las
              aplicaciones web) y <strong className="text-white">Mercado Pago</strong>{" "}
              (procesamiento de pagos).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">5. Conservación y derechos</h2>
            <p>
              Conservamos tus datos mientras tu cuenta permanezca activa o sea necesario para
              prestar el servicio y cumplir obligaciones legales. Podés solicitar acceso,
              rectificación o eliminación definitiva de tu cuenta y datos escribiendo a{" "}
              <a
                href={`mailto:${SITE_EMAIL}`}
                className="font-semibold text-[#d7fe3b] underline underline-offset-4"
              >
                {SITE_EMAIL}
              </a>
              .
            </p>
          </section>
        </article>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-white/50">
          <span>© {new Date().getFullYear()} Impulsa Tu Negocio</span>
          <div className="flex items-center gap-4">
            <Link to="/terminos" className="hover:text-[#d7fe3b]">
              Condiciones del Servicio
            </Link>
            <Link to="/mis-apps" className="hover:text-[#d7fe3b]">
              Mis Apps
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
