import { Loader2, ShieldCheck } from "lucide-react";

/** Vector nítido de Mercado Pago optimizado para botones en tema oscuro (sin trazos subpíxel) */
export function MercadoPagoMark({
  className = "h-5 w-7",
  color = "#FFFFFF",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      role="img"
      viewBox="0 0 40 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="20" cy="13" rx="18.2" ry="11.2" stroke={color} strokeWidth="2.1" />
      <path
        d="M4.2 10.6L11.6 13.8L16.4 9.8C18.2 8.3 20.8 8.3 22.6 9.8L27.4 13.8L35.8 10.6"
        stroke={color}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.6 13.8L17.4 18.4C18.3 19.1 19.6 19 20.4 18.2L21.3 17.3M16.5 15.2L19.6 17.6M20.2 13.4L23.7 16.3C24.5 17 25.7 16.9 26.4 16.1L27.4 13.8"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Botón oficial de pago de Mercado Pago adaptado a tema oscuro (celeste/azul oficial, sin blanco) */
export function MercadoPagoButton({
  label,
  amountLabel,
  loading = false,
  disabled = false,
  onClick,
  className = "",
  variant = "primary",
}: {
  label: string;
  amountLabel?: string;
  loading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  variant?: "primary" | "outline";
}) {
  const isOutline = variant === "outline";
  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={onClick}
      className={`group relative inline-flex min-h-[50px] w-full items-center justify-center gap-2 overflow-hidden rounded-xl px-3 py-2.5 text-[13px] font-extrabold tracking-[-0.015em] transition-all duration-200 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-60 sm:gap-2.5 sm:px-4 sm:text-sm ${
        isOutline ? "mp-official-btn-outline" : "mp-official-btn"
      } ${className}`}
    >
      <span
        className="inline-flex h-7 shrink-0 items-center justify-center rounded-md bg-[#003857]/40 px-1.5 ring-1 ring-white/25 transition-transform duration-200 group-hover:scale-105 sm:h-8 sm:rounded-lg sm:px-2"
        aria-hidden="true"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin text-white" />
        ) : (
          <MercadoPagoMark className="h-4 w-6 sm:h-5 sm:w-7" color="#FFFFFF" />
        )}
      </span>
      <span className="whitespace-nowrap">{label}</span>
      {amountLabel && (
        <span className="shrink-0 whitespace-nowrap rounded-md bg-[#02263b]/60 px-2 py-0.5 text-[11px] font-extrabold text-white ring-1 ring-white/25 sm:px-2.5 sm:text-xs">
          {amountLabel}
        </span>
      )}
    </button>
  );
}

/** Sello compacto de confianza de Mercado Pago en tema oscuro (celeste oficial, sin círculos blancos) */
export function MercadoPagoBadge({
  text = "Pago seguro con Mercado Pago · Sin débitos sorpresa",
  className = "",
}: {
  text?: string;
  className?: string;
}) {
  return (
    <div
      className={`flex max-w-full items-center gap-2.5 rounded-lg border border-[#009EE3]/40 bg-[#041e2e]/90 px-3 py-2 text-left text-[11px] font-medium text-[#e0f4ff] ${className}`}
    >
      <span className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#009EE3] px-1.5 py-0.5 shadow-sm">
        <MercadoPagoMark className="h-3.5 w-5" color="#FFFFFF" />
      </span>
      <span className="min-w-0 flex-1 leading-snug">
        <strong className="font-bold text-[#7dd3fc]">Mercado Pago</strong>
        <span className="mx-1 text-white/35">·</span>
        <span className="text-white/85">
          {text.replace(/^Pago seguro con Mercado Pago\s*·\s*/i, "")}
        </span>
      </span>
      <ShieldCheck size={14} className="shrink-0 text-[#38bdf8]" aria-hidden="true" />
    </div>
  );
}
