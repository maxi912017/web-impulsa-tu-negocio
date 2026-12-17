import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PreviewSlide {
  src: string;
  label: string;
}

export const APP_PREVIEWS: Record<string, PreviewSlide[]> = {
  calculadora_obras: [
    { src: "/apps/obrapro-inicio.jpg", label: "Inicio, Agenda y Asistente por Voz" },
    { src: "/apps/obrapro-obras.png", label: "Control de Obras y Avance" },
    { src: "/apps/obrapro-caja.jpg", label: "Pagos, Jornales UOCRA y Caja" },
  ],
  esquemas_unifilares: [
    { src: "/apps/unifilares-1.jpg", label: "Vista vertical · Esquema domiciliario" },
    { src: "/apps/unifilares-2.jpg", label: "Vista horizontal · Tablero seccional" },
  ],
};

export const APP_TAGLINE_OVERRIDES: Record<string, string> = {
  calculadora_obras: "Presupuestá más rápido, comprá exacto y controlá cada obra desde tu celular.",
  esquemas_unifilares:
    "Creá esquemas unifilares claros y prolijos en minutos, sin las complicaciones de aprender programas complejos.",
};

export const APP_DETAILED_FEATURES: Record<string, string[]> = {
  calculadora_obras: [
    "Asistente Inteligente por voz continua y texto desde la pantalla principal: pedí cálculos, presupuestos en pesos, vencimientos de hoy, pagos a empleados o cómo preparar mezclas, con IA Google Gemini incluida.",
    "Calculá materiales exactos en minutos y armá tu lista de compra redondeada para el corralón, lista para compartir por WhatsApp.",
    "Cargá medidas directo de tus planos o ambiente por ambiente: la app descuenta aberturas y suma todo automáticamente.",
    "Generá presupuestos profesionales en PDF con el logo recortado a medida y los colores de tu empresa (sin marca de agua en Plan Premium).",
    "Llevá el control real de cada obra: avance por etapa, dinero por cobrar, pagos pendientes, jornales y saldo de caja al día.",
    "Valores de referencia UOCRA por día y por hora actualizables automáticamente para calcular jornales y mano de obra al instante.",
    "Centralizá comprobantes, recibos, fotos de avance y planos PDF en la nube privada de cada proyecto + backups completos.",
    "Usala en la oficina desde la PC o en la obra desde el celular, instalable en Android y iPhone como una app nativa (PWA).",
    "Soporte técnico directo por WhatsApp y nuevas funciones incluidas gratis en tu suscripción.",
  ],
  esquemas_unifilares: [
    "Armá diagramas unifilares domiciliarios y comerciales en minutos desde una interfaz simple y directa, sin aprender CAD complejo.",
    "Conectá acometida, medidor, térmicas, diferenciales y circuitos con simbología profesional lista para presentar.",
    "Exportá tus planos limpios en alta resolución (PNG 300 DPI) o formato vectorial (SVG) listos para imprimir o adjuntar.",
    "Funciona en PC y también instalable en tu celular o tablet (PWA) con una sola cuenta unificada.",
    "Soporte técnico directo por WhatsApp y sugerencias de mejoras sin intermediarios.",
  ],
};

export function AppPreviewGallery({
  slides,
  appName,
}: {
  slides: PreviewSlide[];
  appName: string;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [slides.length, paused]);

  if (slides.length === 0) return null;
  const activeSlide = slides[index] ?? slides[0];
  if (!activeSlide) return null;

  const goPrev = () => setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setIndex((prev) => (prev + 1) % slides.length);

  return (
    <div
      className="group relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#0b0f0a]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <img
        key={activeSlide.src}
        src={activeSlide.src}
        alt={`${appName} — ${activeSlide.label}`}
        loading="lazy"
        className="app-preview-kenburns h-full w-full object-cover object-top transition-transform duration-700 ease-out"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3 pt-8">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-md border border-white/15 bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-sm">
            {activeSlide.label}
          </span>
          {slides.length > 1 && (
            <div className="pointer-events-auto flex items-center gap-1.5">
              {slides.map((s, i) => (
                <button
                  key={s.src}
                  type="button"
                  aria-label={`Ver ${s.label}`}
                  onClick={() => setIndex(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === index ? "w-5 bg-[#d7fe3b]" : "w-1.5 bg-white/45 hover:bg-white/80"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Imagen anterior"
            onClick={goPrev}
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full border border-white/15 bg-black/60 p-1.5 text-white/90 opacity-85 backdrop-blur-sm transition hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            aria-label="Imagen siguiente"
            onClick={goNext}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full border border-white/15 bg-black/60 p-1.5 text-white/90 opacity-85 backdrop-blur-sm transition hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100"
          >
            <ChevronRight size={15} />
          </button>
        </>
      )}
    </div>
  );
}
