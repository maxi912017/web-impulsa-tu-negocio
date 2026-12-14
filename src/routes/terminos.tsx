import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { SITE_EMAIL, SITE_URL } from "@/lib/seo-schema";

export const Route = createFileRoute("/terminos")({
  head: () => ({
    meta: [
      { title: "Condiciones del Servicio | Impulsa Tu Negocio" },
      {
        name: "description",
        content:
          "Condiciones de uso del sitio web, servicios de desarrollo a medida y suscripciones de aplicaciones SaaS de Impulsa Tu Negocio.",
      },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/terminos` }],
  }),
  component: TerminosPage,
});

function TerminosPage() {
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
            Condiciones del Servicio
          </h1>
          <p className="text-xs text-white/55">
            Última actualización: diciembre de 2026 · Impulsa Tu Negocio ({SITE_URL})
          </p>
        </header>

        <article className="space-y-6 text-sm leading-relaxed text-white/80">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">1. Aceptación de los términos</h2>
            <p>
              Al navegar en <strong className="text-white">impulsatunegocio.digital</strong>,
              contratar servicios de desarrollo web o crear una cuenta en nuestras aplicaciones SaaS
              (como <strong className="text-white">ObraPro</strong>), aceptás estas condiciones del
              servicio y nuestra{" "}
              <Link
                to="/privacidad"
                className="font-semibold text-[#d7fe3b] underline underline-offset-4"
              >
                Política de Privacidad
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">2. Aplicaciones SaaS y licencias</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-white">Período de prueba:</strong> cada cuenta nueva recibe
                un período de prueba gratuito de 7 días para evaluar la aplicación antes de
                contratar un plan pago.
              </li>
              <li>
                <strong className="text-white">Planes prepagos:</strong> el acceso se habilita
                mediante pases por tiempo determinado (por ejemplo, 30 o 90 días) abonados a través
                de <strong className="text-white">Mercado Pago</strong>. Al vencer el período, podés
                renovar desde{" "}
                <Link to="/mis-apps" className="text-[#d7fe3b] underline">
                  /mis-apps
                </Link>{" "}
                cuando lo necesites.
              </li>
              <li>
                <strong className="text-white">Uso de la cuenta:</strong> cada licencia es personal
                o para la organización titular de la cuenta. El usuario es responsable de mantener
                la confidencialidad de sus credenciales y de su clave privada de cifrado (si la app
                la utiliza).
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">
              3. Servicios de diseño y desarrollo a medida
            </h2>
            <p>
              Los proyectos personalizados (landing pages, sitios web corporativos, tiendas o
              sistemas a medida) se rigen por el presupuesto, alcance, plazos y forma de pago
              acordados por escrito con cada cliente antes de iniciar el desarrollo.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">4. Exactitud de cálculos y uso</h2>
            <p>
              Las herramientas de cálculo de materiales, costos y presupuestos (como ObraPro)
              funcionan como apoyo técnico basado en coeficientes de referencia configurables. La
              verificación final de cantidades, cómputos de obra y precios antes de comprar o
              presupuestar corresponde siempre al usuario o profesional responsable.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">5. Propiedad intelectual y soporte</h2>
            <p>
              El código, diseño e identidad de la plataforma y de las aplicaciones SaaS pertenecen a{" "}
              <strong className="text-white">Impulsa Tu Negocio</strong>, mientras que los datos que
              cargás en tu cuenta siguen siendo tuyos. Para soporte técnico, consultas comerciales o
              solicitudes sobre tu cuenta, escribinos a{" "}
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
            <Link to="/privacidad" className="hover:text-[#d7fe3b]">
              Política de Privacidad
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
