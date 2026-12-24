export type StoreCategory = "construccion" | "electricidad" | "oficios";
export type PreviewDeviceType = "pc" | "movil" | "resultado";

export interface PreviewSlide {
  src: string;
  label: string;
  caption?: string;
  device?: PreviewDeviceType;
}

export interface ProductTestimonial {
  quote: string;
  author: string;
  role: string;
  location: string;
}

export interface ProductFaq {
  q: string;
  a: string;
}

export interface PainVsSolution {
  antes: string;
  ahora: string;
}

export interface StoreShowcaseMeta {
  slug: string;
  category: StoreCategory;
  categoryLabel: string;
  badge: string;
  isStar?: boolean;
  rating: number;
  reviewCount: number;
  socialCount: string;
  devices: string[];
  audience: string[];
  shortBullets: [string, string, string];
  detailedFeatures: string[];
  taglineOverride: string;
  testimonial: ProductTestimonial;
  slides: PreviewSlide[];
  painVsSolution: PainVsSolution[];
  faqs: ProductFaq[];
  freeVsPremium: { feature: string; trial: string; premium: string }[];
}

export const STAR_PRODUCT_SLUG = "calculadora_obras";

export const STORE_SHOWCASE: Record<string, StoreShowcaseMeta> = {
  calculadora_obras: {
    slug: "calculadora_obras",
    category: "construccion",
    categoryLabel: "Construcción y Obra",
    badge: "🔥 PRODUCTO ESTRELLA · #1 MÁS VENDIDO",
    isStar: true,
    rating: 4.9,
    reviewCount: 42,
    socialCount: "+180 presupuestos y cómputos generados",
    devices: ["PC / Mac", "Android (PWA)", "iPhone (PWA)"],
    audience: ["Albañiles", "Maestros Mayores de Obra", "Constructoras", "Arquitectos"],
    shortBullets: [
      "Dictado por voz a lista de corralón redondeada en segundos",
      "Presupuestos editables en PDF con tu logo + escala UOCRA",
      "Nube privada por obra para planos, recibos y caja en el celu",
    ],
    taglineOverride:
      "Gestión integral de obras con calculadora rápida de materiales para el corralón, presupuestos editables en PDF y Asistente por voz con IA.",
    detailedFeatures: [
      "Calculadora rápida de materiales listos para el corralón: ingresás medidas (o dictás varios audios al Asistente IA) y obtenés bolsas, bolsones, hierros y mezcla en baldes para enviar directo por WhatsApp o PDF.",
      "Presupuestos reales editables ítem por ítem: elegís Trabajo completo (Materiales + Mano de obra) o Solo Mano de obra, ajustás textos y precios, sumás márgenes e impuestos y descargás el PDF con tu logo.",
      "Validación inteligente antes de exportar: la app te avisa si faltó el nombre de la obra o precios de mano de obra, con botón de autocompletado UOCRA.",
      "Gestión completa de obras: avance por etapa, clientes, agenda con recordatorios de vencimientos y nube privada por obra para subir planos, recibos y fotos desde el celular.",
      "Escalas salariales UOCRA actualizadas automáticamente + control de empleados, jornales, pagos a proveedores y saldo de caja.",
      "Soporte técnico directo por WhatsApp y mejoras continuas incluidas.",
    ],
    testimonial: {
      quote:
        "Le dictás las medidas de una pared en la obra y en 5 segundos ya tengo las bolsas para mandar al corralón o el PDF con mi logo para el cliente. Me ahorró horas todas las semanas.",
      author: "Alexis R.",
      role: "Maestro Mayor de Obra",
      location: "La Pampa",
    },
    slides: [
      {
        src: "/apps/obrapro-calc-rapida.png",
        label: "Calculadora Rápida (Corralón)",
        caption: "Ingresás largo y alto y obtenés materiales redondeados y mezcla en baldes listos para mandar por WhatsApp.",
        device: "pc",
      },
      {
        src: "/apps/obrapro-asistente-voz.png",
        label: "Asistente IA por Voz Multi-Audio",
        caption: "Dictá varios ítems seguidos en obra (paredes, revoques, contrapisos) y pasalos directo al presupuesto con escala UOCRA.",
        device: "pc",
      },
      {
        src: "/apps/obrapro-presupuesto.png",
        label: "Presupuestos Editables en Pesos",
        caption: "Modalidad Trabajo Completo o Solo Mano de Obra, costos directos, márgenes e impuestos calculados en vivo.",
        device: "pc",
      },
      {
        src: "/apps/obrapro-pdf.svg",
        label: "PDF Profesional con tu Logo",
        caption: "Entregá cómputos y presupuestos impecables listos para enviar al cliente por WhatsApp sin marcas de agua en Premium.",
        device: "resultado",
      },
      {
        src: "/apps/obrapro-mobile-pwa.png",
        label: "App Instalable en Celular (PWA)",
        caption: "Barra inferior táctil pensada para usar con una mano en obra: Inicio, Obras, Asistente por voz y Calculadora.",
        device: "movil",
      },
      {
        src: "/apps/obrapro-obras.png",
        label: "Tablero de Obras y Avance",
        caption: "Controlá el progreso de cada obra, clientes, presupuestos y estados en un solo lugar.",
        device: "pc",
      },
      {
        src: "/apps/obrapro-caja.jpg",
        label: "Pagos, Jornales UOCRA y Caja",
        caption: "Seguí cobros de clientes, pagos a corralón y liquidaciones semanales de personal.",
        device: "pc",
      },
      {
        src: "/apps/obrapro-documentos-nube.png",
        label: "Nube Privada de Planos y Recibos",
        caption: "Subí planos PDF, facturas y fotos de avance organizados por obra desde la PC o el celular.",
        device: "pc",
      },
    ],
    painVsSolution: [
      {
        antes: "Perder horas sacando cuentas en papel o planillas viejas y olvidarse materiales.",
        ahora: "Dictás las medidas en obra y tenés la lista redondeada lista para mandar al corralón en segundos.",
      },
      {
        antes: "Pasar presupuestos informales por audio de WhatsApp y quedar menos profesional.",
        ahora: "Generás un PDF claro con tu logo, colores propios y detalle ítem por ítem (completo o solo M.O.).",
      },
      {
        antes: "Tener recibos, planos, jornales UOCRA y vencimientos perdidos en mil chats.",
        ahora: "Todo ordenado por obra en tu nube privada, accesible desde la computadora y el celular.",
      },
    ],
    freeVsPremium: [
      { feature: "Calculadora rápida y cómputo detallado", trial: "Ilimitado en demo", premium: "Ilimitado" },
      { feature: "Asistente por voz e ítems multi-audio", trial: "Incluido (3 IA/día)", premium: "Incluido (40 IA/día)" },
      { feature: "Exportación PDF con tu logo y colores", trial: "Sin marca en demo", premium: "Sin marca de agua" },
      { feature: "Nube privada de planos y backups", trial: "Incluido en demo", premium: "Ilimitado + backups" },
      { feature: "Soporte directo por WhatsApp", trial: "Incluido", premium: "Prioritario" },
    ],
    faqs: [
      {
        q: "¿Necesito poner tarjeta para probar ObraPro gratis?",
        a: "No. Creás tu cuenta en 20 segundos con Google o tu correo y se activa la prueba gratis sin pedir tarjeta ni datos bancarios.",
      },
      {
        q: "¿Se me cobra automáticamente al terminar el pase?",
        a: "No. El Pase 30 días y el Pack 90 días se pagan por Mercado Pago y no tienen débitos automáticos sorpresa. Vos elegís si querés renovar.",
      },
      {
        q: "¿Funciona en celular Android, iPhone y computadora?",
        a: "Sí. ObraPro es una app web instalable (PWA): podés usarla desde el navegador en PC o instalar el ícono en la pantalla de inicio de tu celular.",
      },
      {
        q: "¿Sirve si soy albañil independiente y no tengo empresa constructora?",
        a: "Sí. Tiene un Carril Rápido pensado para uso diario en obra: elegís pared/revoque/contrapiso, ponés las medidas y mandás la lista directo por WhatsApp sin vueltas.",
      },
    ],
  },
  esquemas_unifilares: {
    slug: "esquemas_unifilares",
    category: "electricidad",
    categoryLabel: "Electricidad e Ingeniería",
    badge: "⚡ TOP ELECTRICISTAS · ENTREGA RÁPIDA",
    rating: 4.8,
    reviewCount: 27,
    socialCount: "+95 esquemas técnicos exportados",
    devices: ["PC / Mac", "Android (PWA)", "iPhone (PWA)"],
    audience: ["Electricistas Matriculados", "Técnicos Electromecánicos", "Estudios de Ingeniería"],
    shortBullets: [
      "Unifilares prolijos en 5 minutos sin aprender AutoCAD",
      "Acometida, medidor, térmicas, diferenciales y circuitos",
      "Exportación lista en PNG 300 DPI y SVG vectorial",
    ],
    taglineOverride:
      "Terminá tus esquemas unifilares en minutos y entregá planos prolijos hoy mismo, sin pelearte con programas CAD complejos.",
    detailedFeatures: [
      "Ahorrá horas de dibujo: armá unifilares domiciliarios y comerciales en minutos desde una pantalla simple y directa.",
      "Simbología profesional lista para conectar: acometida, medidor, térmicas, diferenciales y circuitos sin errores.",
      "Entregá planos impecables: exportá en PNG 300 DPI o SVG vectorial desde PC o celular (PWA).",
      "Soporte técnico directo por WhatsApp y mejoras continuas incluidas.",
    ],
    testimonial: {
      quote:
        "Para presentar un tablero domiciliario antes tardaba una hora en CAD. Ahora armo el esquema unifilar desde la compu o el celu en 5 minutos y queda impecable para imprimir.",
      author: "Martín G.",
      role: "Electricista Instalador",
      location: "San Luis",
    },
    slides: [
      {
        src: "/apps/unifilares-editor-pc.png",
        label: "Editor Simple en Computadora",
        caption: "Interfaz clara con barras de herramientas y símbolos eléctricos listos para armar tu plano en minutos.",
        device: "pc",
      },
      {
        src: "/apps/unifilares-1.jpg",
        label: "Esquema Domiciliario (Vertical)",
        caption: "Diagrama vertical listo para exportar e imprimir con acometida, protecciones y circuitos claros.",
        device: "resultado",
      },
      {
        src: "/apps/unifilares-2.jpg",
        label: "Tablero Seccional (Horizontal)",
        caption: "Distribución horizontal limpia y prolija para tableros principales o comerciales.",
        device: "resultado",
      },
      {
        src: "/apps/unifilares-mobile-pwa.png",
        label: "Vista Instalable en Celular",
        caption: "Revisá o ajustá tus diagramas desde el teléfono cuando estás en visita técnica.",
        device: "movil",
      },
    ],
    painVsSolution: [
      {
        antes: "Luchar con programas CAD pesados, licencias caras o dibujos hechos a mano.",
        ahora: "Elegís componentes, conectás en pantalla y el unifilar queda alineado y profesional al instante.",
      },
      {
        antes: "Entregar esquemas pixelados o sacados con foto desde un cuaderno.",
        ahora: "Descargás en PNG 300 DPI para imprimir o SVG vectorial para editar donde quieras.",
      },
      {
        antes: "Depender solo de una computadora de escritorio para hacer un ajuste rápido.",
        ahora: "Funciona en navegador e instalable en PC y celular (PWA).",
      },
    ],
    freeVsPremium: [
      { feature: "Editor de esquemas unifilares y símbolos AEA", trial: "Completo en demo", premium: "Ilimitado" },
      { feature: "Exportación PNG 300 DPI", trial: "Con evaluación", premium: "Alta resolución limpia" },
      { feature: "Exportación SVG vectorial editable", trial: "Con evaluación", premium: "Limpia sin restricciones" },
      { feature: "Soporte técnico por WhatsApp", trial: "Incluido", premium: "Prioritario" },
    ],
    faqs: [
      {
        q: "¿Necesito saber usar AutoCAD o programas de dibujo técnico?",
        a: "No. Está diseñado específicamente para que cualquier electricista o técnico arme esquemas prolijos sin curva de aprendizaje.",
      },
      {
        q: "¿En qué formatos puedo descargar mis esquemas?",
        a: "En imagen PNG de alta resolución (300 DPI) lista para imprimir o adjuntar en PDF, y en formato vectorial SVG.",
      },
      {
        q: "¿Tengo que poner tarjeta para probar?",
        a: "No. Iniciás sesión con tu misma cuenta de Impulsa Tu Negocio y activás tus días de prueba gratis al instante.",
      },
      {
        q: "¿Incluye actualizaciones y soporte?",
        a: "Sí. Todas las mejoras y símbolos nuevos se suman sin costo extra y tenés soporte directo por WhatsApp.",
      },
    ],
  },
  gestion_electrica: {
    slug: "gestion_electrica",
    category: "electricidad",
    categoryLabel: "Electricidad e Ingeniería",
    badge: "🔔 PRÓXIMO LANZAMIENTO",
    rating: 5.0,
    reviewCount: 0,
    socialCount: "Lista de espera abierta",
    devices: ["PC / Mac", "Android (PWA)", "iPhone (PWA)"],
    audience: ["Electricistas", "Contratistas Eléctricos", "Técnicos"],
    shortBullets: [
      "Dimensionamiento de cables y protecciones bajo guía AEA",
      "Listados de materiales pegando notas de WhatsApp con IA",
      "Presupuestos PDF con tu logo, viáticos e índice IPC",
    ],
    taglineOverride: "Cálculos eléctricos AEA, listados inteligentes con IA y presupuestos PDF listos para enviar.",
    detailedFeatures: [
      "Dimensionamiento de conductores, caídas de tensión y protecciones AEA.",
      "Armado de listas de materiales pegando notas de WhatsApp con IA.",
      "Presupuestos profesionales en PDF con logo propio e índice IPC.",
      "Control de obras eléctricas, viáticos y cobros pendientes.",
    ],
    testimonial: {
      quote: "Próximamente vas a poder sumarla a tu misma cuenta de Mis Apps con precio de lanzamiento para suscriptores.",
      author: "Impulsa Tu Negocio",
      role: "Equipo de Desarrollo",
      location: "Argentina",
    },
    slides: [],
    painVsSolution: [],
    faqs: [],
    freeVsPremium: [],
  },
  turnos_oficios: {
    slug: "turnos_oficios",
    category: "oficios",
    categoryLabel: "Gestión y Oficios",
    badge: "🔔 PRÓXIMAMENTE",
    rating: 5.0,
    reviewCount: 0,
    socialCount: "En desarrollo activo",
    devices: ["PC / Mac", "Android (PWA)", "iPhone (PWA)"],
    audience: ["Estudios", "Estética", "Talleres", "Servicios Técnicos"],
    shortBullets: [
      "Reservas online simples desde un link para tu Instagram",
      "Recordatorios por WhatsApp para evitar turnos caídos",
      "Cobro de señas previas integrado con Mercado Pago",
    ],
    taglineOverride: "Organizá turnos, cobrá señas y reducí ausencias desde tu celular con un link propio.",
    detailedFeatures: [
      "Link propio para que tus clientes reserven turno en segundos desde Instagram.",
      "Recordatorios automáticos para evitar ausencias y huecos en la agenda.",
      "Cobro de señas con Mercado Pago e historial por cliente.",
      "Instalable en celular y PC con 1 sola cuenta del ecosistema.",
    ],
    testimonial: {
      quote: "Dejanos tu WhatsApp para avisarte antes que a nadie y acceder al descuento fundador.",
      author: "Impulsa Tu Negocio",
      role: "Equipo de Desarrollo",
      location: "Argentina",
    },
    slides: [],
    painVsSolution: [],
    faqs: [],
    freeVsPremium: [],
  },
};

export const APP_PREVIEWS: Record<string, PreviewSlide[]> = Object.fromEntries(
  Object.entries(STORE_SHOWCASE)
    .filter(([, meta]) => meta.slides.length > 0)
    .map(([slug, meta]) => [slug, meta.slides]),
);

export const APP_TAGLINE_OVERRIDES: Record<string, string> = Object.fromEntries(
  Object.entries(STORE_SHOWCASE).map(([slug, meta]) => [slug, meta.taglineOverride]),
);

export const APP_DETAILED_FEATURES: Record<string, string[]> = Object.fromEntries(
  Object.entries(STORE_SHOWCASE).map(([slug, meta]) => [slug, meta.detailedFeatures]),
);
