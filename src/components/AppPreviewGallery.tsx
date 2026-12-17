import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PreviewSlide {
  src: string;
  label: string;
}

export const APP_PREVIEWS: Record<string, PreviewSlide[]> = {
  calculadora_obras: [
    { src: "/apps/obrapro-pdf.svg", label: "PDF automático listo para WhatsApp" },
    { src: "/apps/obrapro-inicio.jpg", label: "Inicio, Agenda y Asistente por Voz e IA" },
    { src: "/apps/obrapro-obras.png", label: "Control de Obras y Avance" },
    { src: "/apps/obrapro-caja.jpg", label: "Pagos, Jornales UOCRA y Caja" },
  ],
  esquemas_unifilares: [
    { src: "/apps/unifilares-1.jpg", label: "Vista vertical · Esquema domiciliario" },
    { src: "/apps/unifilares-2.jpg", label: "Vista horizontal · Tablero seccional" },
  ],
};

export const APP_TAGLINE_OVERRIDES: Record<string, string> = {
  calculadora_obras:
    "Cómputo automático de materiales, Asistente con IA por voz y PDF profesional listo para enviar por WhatsApp.",
  esquemas_unifilares:
    "Creá esquemas unifilares claros y prolijos en minutos, sin las complicaciones de aprender programas complejos.",
};

export const APP_DETAILED_FEATURES: Record<string, string[]> = {
  calculadora_obras: [
    "Cómputo automático de materiales y presupuesto PDF en un clic: cargás las medidas y la app calcula bolsas, bolsones, hierros y mano de obra, generando un documento PDF profesional con tu logo listo para enviar al cliente por WhatsApp.",
    "Asistente Inteligente con IA Google Gemini por voz continua y texto: hablale o escribile para pedir cálculos de m², presupuestos completos o solo mano de obra, crear listados y PDFs automáticos, consultar vencimientos de hoy, pagos a empleados, saldo de caja, recetas en baldes y dudas técnicas de obra.",
    "Lista de compra redondeada para el corralón (bolsas, bolsones de 500/1.000 kg, barras de 12 m) con descuento automático de puertas y ventanas.",
    "Llevá el control real de cada obra: avance por etapa, dinero por cobrar, pagos pendientes, jornales y saldo de caja al día.",
    "Valores de referencia UOCRA por día y por hora actualizables automáticamente para calcular jornales y mano de obra al instante.",
    "Centralizá comprobantes, recibos, fotos de avance y planos PDF en la nube privada de cada proyecto + backups completos.",
    "Probá todas las funciones completas durante tu demo gratis: sin marcas de agua ni bloqueos hasta que finalice tu período de prueba.",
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
        className="app-preview-kenburns h-full w-full bg-[#0b0f0a] object-contain transition-transform duration-700 ease-out"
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
