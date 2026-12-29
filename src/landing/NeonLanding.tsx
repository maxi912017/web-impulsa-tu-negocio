import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Check,
  Code2,
  LayoutGrid,
  LayoutTemplate,
  Mail,
  Rocket,
  Sparkles,
  Star,
  X,
  Zap,
} from "lucide-react";
import { AppPreviewGallery } from "@/components/AppPreviewGallery";
import { MercadoPagoMark } from "@/components/MercadoPagoButton";
import { APPS_CATALOG, fetchAppsCatalog, formatArs, type AppProduct } from "@/lib/apps-catalog";
import { STAR_PRODUCT_SLUG, STORE_SHOWCASE } from "@/lib/store-showcase";
import { getPortalSupabase } from "@/lib/supabase-client";
import { WhatsAppFloatingButton } from "./WhatsAppFloatingButton";
import { Button } from "@/components/ui/button";
import { BestSellersCarousel } from "./BestSellersCarousel";
import { PortfolioSection } from "./PortfolioSection";
import { TestimonialsSection } from "./TestimonialsSection";
import { ContactForm, FAQ } from "./ContactSection";
import { trackQuoteRequest, trackWhatsAppClick } from "../lib/analytics";
import "./neon-critical.css";
import "./neon-landing.css";

const WHATSAPP_NUMBER = "5492664484918";
const CONTACT_EMAIL = "contacto@impulsatunegocio.digital";

const WHATSAPP_LINK =
  "https://wa.me/5492664484918?text=Hola%20Impulsa%20Tu%20Negocio%2C%20quiero%20contarles%20mi%20idea";
const INSTAGRAM_LINK =
  "https://www.instagram.com/impulsatunegocio.dev?stkn=MTFyczcxbGM2cGY0Mg%3D%3D";

function whatsappHref(message: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

function emailHref(subject: string, body: string) {
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function ServiceOffer({
  price,
  priceCaption,
  includes,
  optional,
  note,
  ctaLabel,
  projectType,
  withEmail = true,
}: {
  price?: string;
  priceCaption?: string;
  includes?: string[];
  optional?: string;
  note?: string;
  ctaLabel: string;
  projectType: string;
  withEmail?: boolean;
}) {
  const message = price
    ? `Hola Impulsa Tu Negocio, me interesa ${projectType} (${price}, ${priceCaption}). Mi negocio es:`
    : `Hola Impulsa Tu Negocio, quiero consultar por ${projectType.toLowerCase()}. Lo que necesito es:`;

  return (
    <div className="neon-service-offer">
      {price && (
        <div className="neon-service-price">
          <span className="neon-service-price-amount">{price}</span>
          <span className="neon-service-price-caption">{priceCaption}</span>
        </div>
      )}
      {(includes || optional) && (
        <ul className="neon-service-includes">
          {includes?.map((item) => (
            <li key={item}>
              <Check size={15} />
              {item}
            </li>
          ))}
          {optional && (
            <li className="neon-service-optional">
              <Check size={15} />
              {optional}
            </li>
          )}
        </ul>
      )}
      {note && <div className="neon-service-note">{note}</div>}
      <div className="neon-service-actions">
        <a
          className="neon-service-cta"
          href={whatsappHref(message)}
          target="_blank"
          rel="noreferrer"
          onClick={() => {
            trackWhatsAppClick(`service_${projectType}`, ctaLabel);
            trackQuoteRequest(projectType, "whatsapp", "service_card");
          }}
        >
          <span>{ctaLabel}</span>
          <ArrowUpRight size={16} />
        </a>
        {withEmail && (
          <a
            className="neon-service-cta-alt"
            href={emailHref(
              `Consulta: ${projectType}`,
              price
                ? `Hola, me interesa ${projectType} (${price}). Mi negocio es:`
                : "Hola, quiero consultar por esto. Lo que necesito es:",
            )}
            onClick={() => trackQuoteRequest(projectType, "email", "service_card")}
          >
            <Mail size={16} />
            <span>Por email</span>
          </a>
        )}
      </div>
    </div>
  );
}

function HeaderBrand() {
  return (
    <a
      id="header-brand"
      className="neon-brand"
      href="#inicio"
      aria-label="Impulsa Tu Negocio, inicio"
    >
      <span id="header-brand-mark" className="neon-brand-mark">
        <picture>
          <source srcSet="/assets/brand-isologo-dark.webp" type="image/webp" />
          <img
            src="/assets/brand-isologo-dark.png"
            alt="Isologo de Impulsa Tu Negocio - Estudio digital de desarrollo web y software a medida"
            width={44}
            height={44}
            className="neon-brand-img"
            fetchPriority="high"
            decoding="async"
          />
        </picture>
      </span>
      <span className="neon-brand-lockup">
        <span id="header-brand-name" className="neon-brand-name">
          impulsa tu negocio<span className="neon-brand-dot">.dev</span>
        </span>
        <small>páginas web · apps a medida · software</small>
      </span>
    </a>
  );
}

function FooterBrand() {
  return (
    <a
      id="footer-brand"
      className="neon-footer-brand"
      href="#inicio"
      aria-label="Impulsa Tu Negocio, volver al inicio"
    >
      <div className="neon-footer-brand-mark">
        <picture>
          <source srcSet="/assets/brand-isologo-dark.webp" type="image/webp" />
          <img
            src="/assets/brand-isologo-dark.png"
            alt="Isologo de Impulsa Tu Negocio - Webs y Apps que hacen crecer negocios en Argentina"
            width={76}
            height={76}
            className="neon-footer-brand-img"
            loading="lazy"
            decoding="async"
          />
        </picture>
      </div>
      <div className="neon-footer-brand-copy">
        <span className="neon-footer-brand-title">
          impulsa tu negocio<span className="neon-footer-brand-dot">.dev</span>
        </span>
        <div className="neon-footer-brand-tagline">
          <span className="neon-tagline-line" aria-hidden="true" />
          <span className="neon-tagline-text">PÁGINAS WEB · APPS A MEDIDA · SOFTWARE SAAS</span>
          <span className="neon-tagline-line" aria-hidden="true" />
        </div>
      </div>
    </a>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header id="site-header" className="neon-header">
      <div className="neon-container neon-header-inner">
        <HeaderBrand />
        <nav id="site-nav" className="neon-nav" aria-label="Navegación principal">
          <Link to="/apps/$slug" params={{ slug: STAR_PRODUCT_SLUG }} className="neon-nav-highlight">
            <span>🔥 ObraPro</span>
            <span className="neon-nav-badge">Estrella</span>
          </Link>
          <a href="#apps">Tienda de Apps</a>
          <a href="#servicios">Páginas Web</a>
          <a href="#apps-medida">Apps a Medida</a>
          <a id="nav-item-portafolio" href="#portafolio">
            Casos Reales
          </a>
          <Link to="/mis-apps" className="neon-nav-highlight">
            <span>Mi Cuenta / Mis Apps</span>
          </Link>
        </nav>
        <Button
          id="header-menu-btn"
          variant="ghost"
          size="icon"
          className="neon-menu-button"
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={open}
        >
          {open ? (
            <X size={20} />
          ) : (
            <span className="neon-menu-lines">
              <i />
              <i />
              <i />
            </span>
          )}
        </Button>
      </div>
      {open && (
        <nav id="site-mobile-nav" className="neon-mobile-nav" aria-label="Navegación móvil">
          <Link to="/apps/$slug" params={{ slug: STAR_PRODUCT_SLUG }} onClick={close} className="neon-mobile-highlight">
            🔥 ObraPro <span className="neon-nav-badge">Estrella</span>
          </Link>
          <a href="#apps" onClick={close}>
            Tienda de Apps
          </a>
          <a href="#servicios" onClick={close}>
            Páginas Web
          </a>
          <a href="#apps-medida" onClick={close}>
            Apps a Medida
          </a>
          <a href="#portafolio" onClick={close}>
            Casos Reales
          </a>
          <Link to="/mis-apps" onClick={close} className="neon-mobile-highlight">
            Mi Cuenta / Mis Apps
          </Link>
        </nav>
      )}
    </header>
  );
}

function Landing() {
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const [catalog, setCatalog] = useState<AppProduct[]>(APPS_CATALOG);

  useEffect(() => {
    void fetchAppsCatalog(getPortalSupabase()).then(setCatalog);
  }, []);

  const starApp = catalog.find((a) => a.slug === STAR_PRODUCT_SLUG) ?? APPS_CATALOG[0]!;
  const starMeta = STORE_SHOWCASE[STAR_PRODUCT_SLUG]!;
  const starPlanMain = starApp.plans[0];
  const starPlanPack = starApp.plans[1];

  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    const timer = setTimeout(() => {
      video.play().catch(() => {});
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="neon-landing">
      {/* Video de fondo global fijo y proporcionado para multipantalla */}
      <div className="neon-hero-bg-wrapper" aria-hidden="true">
        <video
          ref={heroVideoRef}
          muted
          loop
          playsInline
          preload="none"
          className="neon-hero-bg-video"
        >
          <source src="/hero-animation.webm" type="video/webm" />
          Tu navegador no soporta video HTML5.
        </video>

        {/* Capa de opacidad y contraste global fija */}
        <div className="neon-hero-overlay" />
      </div>

      <Header />
      <main>
        <section id="inicio" className="neon-hero-section">
          <div className="neon-container neon-hero">
            <div className="grid min-w-0 items-center gap-8 lg:grid-cols-12 lg:gap-10">
              {/* Columna Izquierda: Oferta principal clara de la marca */}
              <div className="neon-hero-copy min-w-0 space-y-5 lg:col-span-6">
                <span className="neon-mono-label neon-accent-label block">
                  TIENDA DE APPS PARA OFICIOS Y EMPRESAS · PÁGINAS WEB A MEDIDA
                </span>
                <h1 className="neon-display !text-[clamp(2.2rem,4.4vw,3.9rem)] !leading-[1.06]">
                  Apps listas para <span>presupuestar, calcular y controlar</span> tu trabajo en
                  minutos.
                </h1>
                <p className="neon-hero-intro !max-w-xl">
                  Entrá, probá gratis nuestras aplicaciones en tu celular o PC <b>sin poner tarjeta</b>,
                  y pagá con Mercado Pago solo si te hacen ganar tiempo y plata. ¿Necesitás una
                  página web o un sistema exclusivo? También lo desarrollamos a medida.
                </p>

                <div id="hero-actions" className="neon-hero-actions !mt-2 flex-col sm:flex-row">
                  <Link
                    id="hero-primary-cta"
                    to="/apps/$slug"
                    params={{ slug: starApp.slug }}
                    className="neon-primary-button w-full sm:w-auto"
                  >
                    <span>Probar {starApp.shortName} Gratis Hoy</span>
                    <ArrowUpRight size={17} />
                  </Link>
                  <a
                    href="#apps"
                    className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-[#d7fe3b]/55 bg-[#10180c]/90 px-6 text-[14.5px] font-bold !text-[#d7fe3b] shadow-lg backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-[#d7fe3b] hover:bg-[#d7fe3b]/15 sm:w-auto"
                  >
                    <LayoutGrid size={16} />
                    <span>Ver todas las Apps</span>
                  </a>
                </div>

                <a
                  href="#servicios"
                  className="inline-flex items-center gap-1.5 text-xs font-medium !text-white/75 underline-offset-4 transition hover:!text-[#d7fe3b] hover:underline"
                >
                  <span>
                    ¿Buscás una Página Web ($200.000) o una App propia a medida? Ver planes de
                    desarrollo →
                  </span>
                </a>

                <div className="flex flex-wrap gap-2 pt-2 text-xs text-white/85">
                  <span className="rounded-full border border-[#d7fe3b]/25 bg-black/55 px-3 py-1 backdrop-blur-sm">
                    ✓ Prueba gratis completa sin tarjeta
                  </span>
                  <span className="rounded-full border border-[#d7fe3b]/25 bg-black/55 px-3 py-1 backdrop-blur-sm">
                    ✓ 1 cuenta para todas las apps
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#009EE3]/50 bg-[#041e2e]/85 px-3 py-1 backdrop-blur-sm">
                    <span className="inline-flex items-center justify-center rounded bg-[#009EE3] px-1 py-0.5">
                      <MercadoPagoMark className="h-2.5 w-4" color="#FFFFFF" />
                    </span>
                    <span className="text-[#e0f4ff]">Mercado Pago sin débitos sorpresa</span>
                  </span>
                  <span className="rounded-full border border-[#d7fe3b]/25 bg-black/55 px-3 py-1 backdrop-blur-sm">
                    ✓ Soporte WhatsApp directo
                  </span>
                </div>
              </div>

              {/* Columna Derecha: Banner Vitrina del Producto Estrella (ObraPro) */}
              <div className="min-w-0 text-left lg:col-span-6">
                <article className="min-w-0 space-y-4 rounded-2xl border border-[#d7fe3b]/55 bg-gradient-to-b from-[#162012]/95 to-[#0b0f0a]/95 p-4 text-left shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-md sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d7fe3b] px-3 py-1 text-[11px] font-extrabold text-[#070d02]">
                      {starMeta.badge}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-white/90">
                      <Star size={13} fill="#d7fe3b" className="text-[#d7fe3b]" />
                      {starMeta.rating.toFixed(1)} · {starMeta.categoryLabel}
                    </span>
                  </div>

                  <AppPreviewGallery
                    slides={starMeta.slides.slice(0, 5)}
                    appName={starApp.shortName}
                    priority
                    showThumbnails
                  />

                  <div className="space-y-2">
                    <h2 className="text-lg font-extrabold text-white sm:text-xl">
                      {starApp.name}
                    </h2>
                    <ul className="space-y-1.5 text-xs text-white/85">
                      {starMeta.shortBullets.map((b) => (
                        <li key={b} className="flex items-start gap-2">
                          <Check size={14} className="mt-0.5 shrink-0 text-[#d7fe3b]" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {starPlanMain && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5">
                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-white/55">
                          {starPlanMain.label} · {starApp.trialDays} días gratis
                        </span>
                        <span className="text-xl font-extrabold text-white">
                          {formatArs(starPlanMain.priceArs)}{" "}
                          <span className="text-xs font-normal text-white/60">
                            / {starPlanMain.days} días
                          </span>
                        </span>
                      </div>
                      {starPlanPack && (
                        <div className="rounded-lg border border-[#d7fe3b]/35 bg-[#d7fe3b]/10 px-2.5 py-1 text-right text-[11px]">
                          <span className="block font-bold text-[#d7fe3b]">
                            {starPlanPack.badge ?? "Ahorrás 20%"}
                          </span>
                          <span className="text-white/90">
                            {starPlanPack.label}: <b>{formatArs(starPlanPack.priceArs)}</b>
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <Link
                      to="/apps/$slug"
                      params={{ slug: starApp.slug }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-center text-xs font-bold text-white transition hover:border-[#d7fe3b]/60 hover:text-[#d7fe3b] sm:text-sm"
                    >
                      <span>Ver fotos reales y detalles</span>
                    </Link>
                    <Link
                      to="/mis-apps"
                      search={{ app: starApp.slug, action: "trial" }}
                      className="neon-lime-btn inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-center text-xs font-extrabold !text-[#070d02] transition hover:-translate-y-0.5 sm:text-sm"
                    >
                      <Sparkles size={15} />
                      <span>Empezar prueba gratis</span>
                    </Link>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section id="apps" aria-label="Carrusel de apps más vendidas y tienda online">
          <BestSellersCarousel />
        </section>

        <section id="servicios" className="neon-services">
          <div className="neon-container">
            <div className="neon-services-heading">
              <span className="neon-mono-label neon-accent-label">
                CREACIÓN DE PÁGINAS WEB Y APPS A MEDIDA
              </span>
              <h2>
                Desarrollamos tu <span>página web o aplicación propia.</span>
              </h2>
              <p>
                Elegí entre una landing rápida para captar clientes, un sitio web corporativo
                completo o una aplicación hecha 100% a medida para automatizar tu negocio.
              </p>
            </div>
            <div className="neon-services-grid">
              <article className="neon-service" itemScope itemType="https://schema.org/Service">
                <span className="neon-service-icon" aria-hidden="true">
                  <LayoutTemplate size={23} />
                </span>
                <h3 itemProp="name">Landing pages de venta</h3>
                <strong>Una página enfocada en una sola acción: que te escriban.</strong>
                <p itemProp="description">
                  Ideal para promocionar un servicio, una campaña o un lanzamiento profesional. Todo
                  está diseñado para convertir visitas en consultas reales por WhatsApp.
                </p>
                <ul>
                  <li>
                    <Check size={17} />
                    Mensaje claro y persuasivo desde el primer vistazo
                  </li>
                  <li>
                    <Check size={17} />
                    Botón directo a WhatsApp y carga ultrarrápida
                  </li>
                  <li>
                    <Check size={17} />
                    Lista para anuncios en Instagram, Facebook y Google
                  </li>
                </ul>
                <ServiceOffer
                  projectType="Landing page"
                  price="$200.000"
                  priceCaption="pago único en pesos"
                  includes={["Dominio propio gratis por 1 año (.com, .com.ar u otro)"]}
                  optional="Mantenimiento opcional $35.000 por mes: editamos o cargamos datos nuevos (hasta 3 hs por mes)"
                  note="Empezá con tu landing y, cuando tu negocio crezca, escalala a sitio completo o app."
                  ctaLabel="Quiero mi Landing"
                />
              </article>

              <article
                className="neon-service neon-service-featured"
                itemScope
                itemType="https://schema.org/Service"
              >
                <span className="neon-service-icon" aria-hidden="true">
                  <Rocket size={23} />
                </span>
                <h3 itemProp="name">Páginas web completas</h3>
                <strong>La casa digital oficial de tu empresa o estudio.</strong>
                <p itemProp="description">
                  Múltiples secciones para mostrar tus servicios, catálogo, trabajos realizados y
                  generar autoridad para posicionarte en Google en tu ciudad o en todo el país.
                </p>
                <ul>
                  <li>
                    <Check size={17} />
                    Estructura optimizada para aparecer en Google (SEO)
                  </li>
                  <li>
                    <Check size={17} />
                    Secciones de servicios, portafolio, reseñas y contacto
                  </li>
                  <li>
                    <Check size={17} />
                    Adaptada a celulares, tablets y computadoras
                  </li>
                </ul>
                <ServiceOffer
                  projectType="Sitio web completo"
                  price="$400.000"
                  priceCaption="pago único en pesos"
                  includes={[
                    "Todo lo de la landing + dominio propio gratis por 1 año",
                    "Perfil de Google Maps optimizado para recibir reseñas",
                    "SEO local configurado para que te encuentren en tu zona",
                  ]}
                  optional="Mantenimiento opcional $35.000 por mes: hasta 3 hs de actualización de contenidos y soporte"
                  ctaLabel="Quiero mi Página Web"
                />
              </article>

              <article
                id="apps-medida"
                className="neon-service neon-service-featured"
                itemScope
                itemType="https://schema.org/Service"
              >
                <span className="neon-service-icon" aria-hidden="true">
                  <Code2 size={23} />
                </span>
                <h3 itemProp="name">Apps y sistemas a medida</h3>
                <strong>Tu propio software en PC e instalable en el celular (PWA).</strong>
                <p itemProp="description">
                  Desarrollamos aplicaciones exclusivas para tu forma de trabajar: calculadoras de
                  costos, presupuestos en PDF con tu logo, turnos, gestión de clientes, caja o IA.
                </p>
                <ul>
                  <li>
                    <Check size={17} />
                    Base de datos privada en la nube y acceso multiusuario
                  </li>
                  <li>
                    <Check size={17} />
                    Instalable en Android, iPhone y PC sin pasar por tiendas complejas
                  </li>
                  <li>
                    <Check size={17} />
                    Integración con WhatsApp, PDFs automáticos, cobros e IA
                  </li>
                </ul>
                <ServiceOffer
                  projectType="App o sistema a medida"
                  includes={[
                    "Diseño adaptado 100% al flujo real de tu negocio",
                    "Dominio o subdominio propio y capacitación de uso",
                  ]}
                  note="Contanos qué proceso querés automatizar y armamos una propuesta a medida por etapas."
                  ctaLabel="Cotizar App a medida"
                />
              </article>

              <article className="neon-service" itemScope itemType="https://schema.org/Service">
                <span className="neon-service-icon" aria-hidden="true">
                  <LayoutGrid size={23} />
                </span>
                <h3 itemProp="name">Apps listas por suscripción</h3>
                <strong>Empezá a trabajar hoy mismo sin esperar desarrollo.</strong>
                <p itemProp="description">
                  Accedé a nuestras aplicaciones ya creadas para oficios, construcción y servicios
                  técnicos. Probá gratis con una sola cuenta y activá tu plan con Mercado Pago.
                </p>
                <ul>
                  <li>
                    <Check size={17} />
                    Días de prueba gratis sin ingresar tarjeta
                  </li>
                  <li>
                    <Check size={17} />
                    Actualizaciones, mejoras continuas y nube incluida
                  </li>
                  <li>
                    <Check size={17} />
                    Soporte técnico directo por WhatsApp
                  </li>
                </ul>
                <div className="neon-service-offer">
                  <div className="neon-service-note">
                    Explorá el catálogo de arriba o ingresá a tu panel Mis Apps para probarlas ahora.
                  </div>
                  <div className="neon-service-actions">
                    <Link to="/mis-apps" className="neon-service-cta">
                      <span>Ir a Mis Apps</span>
                      <ArrowUpRight size={16} />
                    </Link>
                    <a href="#apps" className="neon-service-cta-alt">
                      <Sparkles size={16} />
                      <span>Ver catálogo</span>
                    </a>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section
          id="comparativa"
          className="neon-solutions-matrix-section"
          aria-label="Comparativa de soluciones digitales"
        >
          <div className="neon-container">
            <div className="neon-matrix-header">
              <span className="neon-mono-label neon-accent-label">
                GUÍA RÁPIDA · QUÉ TE CONVIENE
              </span>
              <h2 className="neon-section-title">
                Comparativa: <span>elegí el camino ideal para vos.</span>
              </h2>
              <p className="neon-portfolio-intro">
                Ya sea usar una de nuestras apps listas hoy mismo, lanzar tu página web o crear un
                sistema propio desde cero.
              </p>
            </div>
            <div
              className="neon-matrix-table-wrapper"
              tabIndex={0}
              role="region"
              aria-label="Tabla comparativa de servicios"
            >
              <table className="neon-matrix-table">
                <thead>
                  <tr>
                    <th scope="col">Solución</th>
                    <th scope="col">Objetivo principal</th>
                    <th scope="col">Qué incluye</th>
                    <th scope="col">Tiempo de entrega</th>
                    <th scope="col">Cómo empezar</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <strong>Apps listas (Mis Apps)</strong>
                    </td>
                    <td>Resolver cálculos, presupuestos, obras o planos técnicos hoy mismo</td>
                    <td>Prueba gratis, uso en PC y móvil PWA, nube cifrada y soporte WhatsApp</td>
                    <td>Inmediato (hoy)</td>
                    <td>
                      <Link to="/mis-apps" className="font-semibold !text-[#d7fe3b] underline">
                        Probar gratis en Mis Apps
                      </Link>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Landing Page ($200.000)</strong>
                    </td>
                    <td>Captar consultas rápidas desde redes sociales o anuncios</td>
                    <td>Dominio gratis 1 año, diseño persuasivo y botón directo a WhatsApp</td>
                    <td>3 a 5 días</td>
                    <td>WhatsApp / Formulario</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Página Web Completa ($400.000)</strong>
                    </td>
                    <td>Presencia profesional completa y posicionamiento en Google</td>
                    <td>Múltiples secciones, dominio 1 año, SEO local y perfil de Google Maps</td>
                    <td>1 a 2 semanas</td>
                    <td>Email &amp; WhatsApp</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>App o Sistema a Medida</strong>
                    </td>
                    <td>Automatizar presupuestos, turnos, clientes o procesos propios</td>
                    <td>App web + PWA móvil, base de datos propia, PDFs con tu logo e IA</td>
                    <td>2 a 4 semanas</td>
                    <td>Asesoramiento directo</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <div className="neon-marquee" role="region" aria-label="Soluciones digitales">
          <div className="neon-marquee-track">
            {Array.from({ length: 2 }).map((_, index) => (
              <span key={index}>
                PÁGINAS WEB PROFESIONALES <Zap size={13} /> APPS A MEDIDA CON IA <Zap size={13} />{" "}
                CATÁLOGO MIS APPS <Zap size={13} /> INSTALABLES EN CELULAR Y PC <Zap size={13} />
              </span>
            ))}
          </div>
        </div>

        <section id="portafolio" aria-label="Casos de éxito y portafolio">
          <PortfolioSection />
        </section>
        <section id="testimonios" aria-label="Opiniones y testimonios de clientes">
          <TestimonialsSection />
        </section>

        <div id="contacto" className="neon-contact-anchor" aria-hidden="true" />
        <section id="contacto-seccion" className="neon-contact-unified neon-container">
          <div className="neon-contact-unified-header">
            <span id="banner-mono-label" className="neon-mono-label neon-accent-label">
              EL PRÓXIMO PASO ES SIMPLE
            </span>
            <h2 id="banner-title" className="neon-contact-unified-title">
              Hablemos de lo que <span>tu negocio necesita.</span>
            </h2>
            <p className="neon-contact-unified-desc">
              ¿Querés una Web App, Landing Page o Sistema de Gestión a medida de tu negocio?
              Diseñamos soluciones potentes que integran cálculo de costos, Inteligencia Artificial,
              presupuestos en vivo y conexión directa para que automatices tu operativa y vendas
              más.
            </p>
          </div>

          <div id="preguntas" className="neon-contact-grid">
            <div className="neon-contact-left-col">
              <span className="neon-mono-label">PREGUNTAS FRECUENTES</span>
              <h3 className="neon-faq-heading">
                Antes de empezar, <span>hablemos claro.</span>
              </h3>
              <p className="neon-contact-intro-text">
                Una primera conversación también sirve para ordenar. No necesitás llegar con todo
                resuelto.
              </p>
              <FAQ />
            </div>
            <ContactForm />
          </div>
        </section>
      </main>
      <footer className="neon-footer">
        <div className="neon-container neon-footer-container">
          <div className="neon-footer-main">
            <FooterBrand />
            <nav className="neon-footer-links" aria-label="Navegación del pie de página">
              <a href="#inicio">Inicio</a>
              <a href="#servicios">Páginas Web</a>
              <a href="#apps-medida">Apps a Medida</a>
              <a href="#apps">Catálogo Apps</a>
              <Link to="/mis-apps">Mis Apps</Link>
              <a href="#portafolio">Portfolio</a>
              <a href="#preguntas">Preguntas</a>
              <Link to="/privacidad">Privacidad</Link>
              <Link to="/terminos">Términos</Link>
              <a href={INSTAGRAM_LINK} target="_blank" rel="noreferrer">
                Instagram
              </a>
              <a
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackWhatsAppClick("footer_nav")}
              >
                WhatsApp
              </a>
            </nav>
          </div>
          <div className="neon-footer-bottom">
            <span className="neon-footer-copy">
              © {new Date().getFullYear()} Impulsa Tu Negocio · Todos los derechos reservados.
            </span>
            <span className="neon-footer-subcopy">
              Desarrollo web de alto impacto & sistemas a medida
            </span>
          </div>
        </div>
      </footer>
      <WhatsAppFloatingButton />
    </div>
  );
}

export default Landing;
