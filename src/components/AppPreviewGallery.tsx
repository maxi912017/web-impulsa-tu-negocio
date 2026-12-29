import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import {
  APP_DETAILED_FEATURES,
  APP_PREVIEWS,
  APP_TAGLINE_OVERRIDES,
  type PreviewSlide,
} from "@/lib/store-showcase";

export { APP_DETAILED_FEATURES, APP_PREVIEWS, APP_TAGLINE_OVERRIDES };
export type { PreviewSlide };

export function AppPreviewGallery({
  slides,
  appName,
  priority = false,
  showThumbnails = false,
  aspectClass = "aspect-[16/10]",
}: {
  slides: PreviewSlide[];
  appName: string;
  priority?: boolean;
  showThumbnails?: boolean;
  aspectClass?: string;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (index >= slides.length) setIndex(0);
  }, [slides.length, index]);

  useEffect(() => {
    if (slides.length <= 1 || paused || lightboxOpen) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [slides.length, paused, lightboxOpen]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowLeft") setIndex((prev) => (prev - 1 + slides.length) % slides.length);
      if (e.key === "ArrowRight") setIndex((prev) => (prev + 1) % slides.length);
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxOpen, slides.length]);

  if (slides.length === 0) return null;
  const activeSlide = slides[index] ?? slides[0];
  if (!activeSlide) return null;

  const goPrev = () => setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setIndex((prev) => (prev + 1) % slides.length);

  return (
    <div className="min-w-0 max-w-full space-y-2.5">
      <div
        className={`group relative ${aspectClass} w-full max-w-full overflow-hidden rounded-xl border border-white/10 bg-[#0b0f0a]`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label={`Ampliar captura: ${activeSlide.label}`}
          className="block h-full w-full cursor-zoom-in"
        >
          <img
            key={activeSlide.src}
            src={activeSlide.src}
            alt={`${appName} — ${activeSlide.label}`}
            loading={priority && index === 0 ? "eager" : "lazy"}
            fetchPriority={priority && index === 0 ? "high" : index > 0 && priority ? "low" : undefined}
            className="app-preview-kenburns h-full w-full bg-[#0b0f0a] object-contain transition-transform duration-700 ease-out"
          />
        </button>

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Ver pantalla completa"
          className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white/90 backdrop-blur-sm transition hover:border-[#d7fe3b]/60 hover:text-[#d7fe3b]"
        >
          <Maximize2 size={14} />
        </button>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3 pt-9">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate rounded-md border border-white/15 bg-black/60 px-2.5 py-0.5 text-[11px] font-medium text-white/95 backdrop-blur-sm">
              {activeSlide.label}
            </span>
            {slides.length > 1 && (
              <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
                {slides.map((s, i) => (
                  <button
                    key={s.src}
                    type="button"
                    aria-label={`Ver ${s.label}`}
                    aria-current={i === index ? "true" : undefined}
                    onClick={() => setIndex(i)}
                    className={`h-2 rounded-full transition-all ${
                      i === index ? "w-5 bg-[#d7fe3b]" : "w-2 bg-white/45 hover:bg-white/80"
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
              className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white/90 backdrop-blur-sm transition hover:bg-black/85 hover:text-[#d7fe3b] sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              aria-label="Imagen siguiente"
              onClick={goNext}
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white/90 backdrop-blur-sm transition hover:bg-black/85 hover:text-[#d7fe3b] sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>

      {showThumbnails && slides.length > 1 && (
        <div
          className="flex w-full max-w-full min-w-0 gap-2 overflow-x-auto pb-1"
          style={{ overscrollBehaviorX: "contain" }}
          role="tablist"
          aria-label={`Miniaturas de ${appName}`}
        >
          {slides.map((s, i) => (
            <button
              key={s.src}
              type="button"
              role="tab"
              aria-selected={i === index}
              onClick={() => setIndex(i)}
              className={`group/thumb relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border transition-all ${
                i === index
                  ? "border-[#d7fe3b] ring-1 ring-[#d7fe3b]/60"
                  : "border-white/15 opacity-65 hover:opacity-100"
              }`}
              title={s.label}
            >
              <img
                src={s.src}
                alt={s.label}
                loading="lazy"
                className="h-full w-full bg-[#0b0f0a] object-cover object-top"
              />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Vista ampliada de ${activeSlide.label}`}
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 p-3 backdrop-blur-sm sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false);
          }}
        >
          <div className="relative flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0e140c] shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">{activeSlide.label}</p>
                {activeSlide.caption && (
                  <p className="truncate text-xs text-white/65">{activeSlide.caption}</p>
                )}
              </div>
              <button
                type="button"
                aria-label="Cerrar vista ampliada"
                onClick={() => setLightboxOpen(false)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/15"
              >
                <X size={18} />
              </button>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center bg-[#070a06] p-2 sm:p-4">
              <img
                src={activeSlide.src}
                alt={`${appName} — ${activeSlide.label}`}
                className="max-h-[76vh] w-auto max-w-full rounded-lg object-contain"
              />
              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Captura anterior"
                    onClick={goPrev}
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/75 text-white hover:border-[#d7fe3b] hover:text-[#d7fe3b]"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    aria-label="Captura siguiente"
                    onClick={goNext}
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/75 text-white hover:border-[#d7fe3b] hover:text-[#d7fe3b]"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 text-xs text-white/60">
              <span>
                {index + 1} de {slides.length} · {appName}
              </span>
              <span>Usá las flechas o Esc para cerrar</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
