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
    badge: "⚡ NUEVO · CÁLCULOS AEA 90364 + IA",
    rating: 4.9,
    reviewCount: 19,
    socialCount: "+110 proyectos y presupuestos generados",
    devices: ["PC / Mac", "Android (PWA)", "iPhone (PWA)"],
    audience: ["Electricistas Matriculados", "Contratistas Eléctricos", "Técnicos", "Estudios"],
    shortBullets: [
      "Proyectos AEA 90364 con tablas Iz, ITM, diferenciales y ΔU ≤ 3%",
      "Presupuestos y listas de materiales con IA + PDF con tu logo",
      "Funciona en PC e instalable en celular (PWA) con nube privada",
    ],
    taglineOverride:
      "Calculá proyectos eléctricos bajo guía AEA 90364, armá presupuestos con IA y entregá informes PDF con tu logo desde PC o celular.",
    detailedFeatures: [
      "Calculadora de Proyectos Eléctricos bajo Reglamentación AEA 90364 (Secciones 770 / 771): ambientes, bocas, DPMS, grado de electrificación y balanceo de fases.",
      "Tablas de corrientes admisibles Iz según método de instalación (IRAM NM 247-3 B1, IRAM 2178 PVC B2/Subterráneo D, XLPE 90°C y LSOH) desde 1.5 mm² hasta 50 mm².",
      "Coordinación automática Ib ≤ In ≤ Iz para interruptores termomagnéticos (ITM) e interruptores diferenciales (ID 30 mA), más verificación de caída de tensión ΔU ≤ 3%.",
      "Módulo de Presupuestos y Listados de Materiales con IA: pegás notas o listas de texto y generás el presupuesto y cómputo en ARS/USD en segundos.",
      "Informes Técnicos Completos y presupuestos en PDF con tu logo, matrícula y datos profesionales, sin marcas de agua en Premium.",
      "Panel de gestión de obra incluido: trabajos, caja, calendario financiero, agenda, archivos en la nube privada e inventario de herramientas.",
    ],
    testimonial: {
      quote:
        "En una sola app calculo los circuitos bajo AEA con la tabla de cables correcta, genero el informe técnico en PDF y al mismo tiempo le paso el presupuesto con mi logo al cliente desde el celu.",
      author: "Lucas M.",
      role: "Electricista Matriculado",
      location: "Córdoba",
    },
    slides: [
      {
        src: "/apps/electropro-panel-pc.png",
        label: "Panel Principal en Computadora",
        caption: "Acceso directo a Presupuestos IA, Proyectos Eléctricos AEA, caja, trabajos, agenda y nube privada.",
        device: "pc",
      },
      {
        src: "/apps/electropro-proyectos-aea-pc.png",
        label: "Proyectos Eléctricos AEA 90364 (PC)",
        caption: "DPMS, selección de cables Iz por método de instalación, coordinación ITM / Diferenciales y PDF técnico.",
        device: "pc",
      },
      {
        src: "/apps/electropro-presupuestos-pc.png",
        label: "Presupuestos y Materiales IA (PC)",
        caption: "Armado rápido de presupuestos en ARS/USD con lista de materiales generada por IA y PDF con tu logo.",
        device: "pc",
      },
      {
        src: "/apps/electropro-mobile-pwa.png",
        label: "App Instalable en Celular (PWA)",
        caption: "Usala en obra desde Android o iPhone con barra inferior táctil: Inicio, Presupuestos, AEA, Trabajos y Agenda.",
        device: "movil",
      },
      {
        src: "/apps/electropro-proyectos-mobile-pwa.png",
        label: "Módulos en Móvil (PWA)",
        caption: "Cambiá entre Presupuestos IA y Proyectos Eléctricos AEA desde la barra compacta móvil.",
        device: "movil",
      },
    ],
    painVsSolution: [
      {
        antes: "Hacer cuentas de DPMS, cables, térmicas y diferenciales a mano o en planillas Excel viejas.",
        ahora: "Elegís el método de instalación y la app verifica automáticamente Ib ≤ In ≤ Iz y caída ≤ 3%.",
      },
      {
        antes: "Tardar horas pasando listas de materiales y armando presupuestos sin formato profesional.",
        ahora: "Pegás tus notas con IA, ajustás precios en ARS/USD y exportás el PDF con tu logo en segundos.",
      },
      {
        antes: "Tener presupuestos, informes técnicos y cobros repartidos entre chats y archivos sueltos.",
        ahora: "Todo integrado en PC y celular (PWA) con nube privada y una sola cuenta del ecosistema.",
      },
    ],
    freeVsPremium: [
      { feature: "Proyectos Eléctricos AEA 90364 e informes PDF", trial: "Completo en prueba", premium: "Ilimitado sin marca de agua" },
      { feature: "Presupuestos y listas de materiales con IA", trial: "Incluido (5 IA/día)", premium: "Incluido (40 IA/día)" },
      { feature: "Logo propio y datos de matrícula en PDFs", trial: "Habilitado", premium: "Habilitado sin marca de agua" },
      { feature: "Gestión de trabajos, caja, agenda y nube", trial: "Completo en prueba", premium: "Ilimitado en Supabase privado" },
      { feature: "Soporte técnico por WhatsApp", trial: "Incluido", premium: "Prioritario" },
    ],
    faqs: [
      {
        q: "¿Necesito tarjeta de crédito para probar ElectroPro?",
        a: "No. Iniciás sesión con Google o tu correo y activás los 7 días de prueba gratis sin cargar tarjeta ni compromisos.",
      },
      {
        q: "¿Sirve en cualquier provincia de Argentina?",
        a: "Sí. Los informes técnicos y cálculos se basan en la Reglamentación AEA 90364 (Guía 770 / 771) y normas IRAM/IEC vigentes, sin ataduras a ninguna cooperativa local.",
      },
      {
        q: "¿Se cobra automáticamente al terminar el pase?",
        a: "No. Pagás con Mercado Pago el Pase 30 días o el Pack 90 días y no hay débitos automáticos sorpresa.",
      },
      {
        q: "¿Funciona en celular Android, iPhone y computadora?",
        a: "Sí. Es una app web instalable (PWA) adaptada a pantallas móviles y de escritorio, con tus datos sincronizados.",
      },
    ],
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
