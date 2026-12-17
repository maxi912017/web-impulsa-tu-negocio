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
  X,
  Zap,
} from "lucide-react";
import { WhatsAppFloatingButton } from "./WhatsAppFloatingButton";
import { Button } from "@/components/ui/button";
import { AppsStoreSection } from "./AppsStoreSection";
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
          <a href="#servicios">Páginas Web</a>
          <a href="#apps-medida">Apps a Medida</a>
          <a href="#apps" className="neon-nav-highlight">
            <span>Apps Disponibles</span>
            <span className="neon-nav-badge">Demo gratis</span>
          </a>
          <a id="nav-item-portafolio" href="#portafolio">
            Portfolio
          </a>
          <a id="nav-item-preguntas" href="#preguntas">
            Preguntas
          </a>
          <Link to="/mis-apps" className="neon-nav-highlight">
            <span>Mis Apps</span>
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
          <a href="#servicios" onClick={close}>
            Páginas Web
          </a>
          <a href="#apps-medida" onClick={close}>
            Apps a Medida
          </a>
          <a href="#apps" onClick={close} className="neon-mobile-highlight">
            Apps Disponibles <span className="neon-nav-badge">Demo gratis</span>
          </a>
          <a href="#portafolio" onClick={close}>
            Portfolio y Casos
          </a>
          <a href="#preguntas" onClick={close}>
            Preguntas
          </a>
          <Link to="/mis-apps" onClick={close} className="neon-mobile-highlight">
            Panel Mis Apps
          </Link>
        </nav>
      )}
    </header>
  );
}

function Landing() {
  const heroVideoRef = useRef<HTMLVideoElement>(null);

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
          {/* Contenido principal del Hero */}
          <div className="neon-container neon-hero">
            <div className="neon-hero-copy">
              <div className="neon-hero-brand-headline">
                <span className="neon-hero-brand-badge">
                  <span className="neon-hero-brand-name">
                    impulsa tu negocio<span className="neon-brand-dot">.dev</span>
                  </span>
                  <span className="neon-hero-brand-sep">·</span>
                  <span className="neon-hero-brand-tagline">
                    Páginas Web · Apps a Medida · Software SaaS
                  </span>
                </span>
              </div>
              <div className="neon-hero-main-title">
                <span className="neon-hero-title-brand">
                  impulsa tu negocio<span className="neon-brand-dot">.dev</span>
                </span>
              </div>
              <span className="neon-mono-label neon-hero-eyebrow">
                CREACIÓN DE PÁGINAS WEB · APPS A MEDIDA · APPS LISTAS PARA USAR
              </span>
              <h1 className="neon-display">
                Tu página web o tu app,
                <br className="neon-hero-break" /> listas para <span>impulsar tu negocio.</span>
              </h1>
              <p className="neon-hero-intro">
                Creamos páginas web profesionales que convierten visitas en clientes, desarrollamos
                aplicaciones y sistemas a medida para tu empresa, o podés probar gratis hoy mismo
                nuestras apps listas para PC y celular.
              </p>
              <div id="hero-actions" className="neon-hero-actions">
                <a id="hero-primary-cta" className="neon-primary-button" href="#servicios">
                  <span>Cotizar Web o App a medida</span>
                  <ArrowUpRight size={17} />
                </a>
                <a
                  href="#apps"
                  className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl border border-[#d7fe3b]/55 bg-[#10180c]/90 px-6 text-[14.5px] font-bold !text-[#d7fe3b] shadow-lg backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-[#d7fe3b] hover:bg-[#d7fe3b]/15"
                >
                  <Sparkles size={17} />
                  <span>Ver Apps disponibles (Demo gratis)</span>
                </a>
                <Link
                  to="/mis-apps"
                  className="inline-flex min-h-[46px] items-center gap-1.5 px-2 text-xs font-semibold !text-white/85 underline-offset-4 transition hover:!text-[#d7fe3b] hover:underline"
                >
                  <LayoutGrid size={15} className="text-[#d7fe3b]" />
                  <span>Ir a mi cuenta Mis Apps</span>
                </Link>
              </div>
              <div
                className="mt-9 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3"
                role="group"
                aria-label="Elegí qué necesita tu negocio"
              >
                <a
                  href="#servicios"
                  className="group rounded-xl border border-white/15 bg-black/55 p-4 backdrop-blur-sm transition hover:border-[#d7fe3b]/60 hover:bg-black/75"
                >
                  <div className="flex items-center justify-between">
                    <strong className="font-mono text-xs font-bold text-[#d7fe3b]">
                      01 · PÁGINAS WEB
                    </strong>
                    <ArrowUpRight
                      size={15}
                      className="text-white/50 transition group-hover:text-[#d7fe3b]"
                    />
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-white">Landing pages y Sitios Web</p>
                  <span className="mt-1 block text-xs leading-snug text-white/70">
                    Con dominio propio incluido, SEO en Google y consultas directas a tu WhatsApp.
                  </span>
                </a>

                <a
                  href="#apps-medida"
                  className="group rounded-xl border border-white/15 bg-black/55 p-4 backdrop-blur-sm transition hover:border-[#d7fe3b]/60 hover:bg-black/75"
                >
                  <div className="flex items-center justify-between">
                    <strong className="font-mono text-xs font-bold text-[#d7fe3b]">
                      02 · APPS A MEDIDA
                    </strong>
                    <ArrowUpRight
                      size={15}
                      className="text-white/50 transition group-hover:text-[#d7fe3b]"
                    />
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-white">Sistemas para tu empresa</p>
                  <span className="mt-1 block text-xs leading-snug text-white/70">
                    Calculadoras, presupuestos PDF, turnos, clientes, stock e IA para PC y móvil.
                  </span>
                </a>

                <a
                  href="#apps"
                  className="group rounded-xl border border-[#d7fe3b]/35 bg-[#121a0e]/80 p-4 backdrop-blur-sm transition hover:border-[#d7fe3b] hover:bg-[#172312]"
                >
                  <div className="flex items-center justify-between">
                    <strong className="font-mono text-xs font-bold text-[#d7fe3b]">
                      03 · MIS APPS LISTAS
                    </strong>
                    <ArrowUpRight size={15} className="text-[#d7fe3b]" />
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-white">Probá gratis hoy mismo</p>
                  <span className="mt-1 block text-xs leading-snug text-white/75">
                    ObraPro, Esquemas Unifilares y más apps instalables en celular y PC con 1 cuenta.
                  </span>
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="apps" aria-label="Catálogo integrado de aplicaciones Mis Apps">
          <AppsStoreSection />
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
