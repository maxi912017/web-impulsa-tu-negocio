const OWNER_WHATSAPP = "5492664484918";
const DEFAULT_OWNER_EMAIL = "contacto@impulsatunegocio.digital";

export type OwnerEventKind = "suscripcion" | "demo" | "login";

export interface OwnerNotifyPayload {
  kind: OwnerEventKind;
  appSlug: string;
  userEmail: string;
  userName?: string;
  detail?: string;
}

function formatTitle(kind: OwnerEventKind, appSlug: string): string {
  if (kind === "suscripcion") return `💰 Nueva suscripción en ${appSlug}`;
  if (kind === "demo") return `🎁 Nueva demo activada en ${appSlug}`;
  return `🔑 Nuevo inicio de sesión en ${appSlug}`;
}

async function sendOwnerEmail(subject: string, textBody: string, htmlBody: string): Promise<void> {
  const gmailUser = (process.env["GMAIL_USER"] ?? "").trim();
  const gmailPass = (process.env["GMAIL_APP_PASSWORD"] ?? "").trim();
  if (!gmailUser || !gmailPass) return;

  const toEmail = (process.env["OWNER_NOTIFY_EMAIL"] ?? DEFAULT_OWNER_EMAIL).trim();
  const nodemailer = await import("nodemailer");
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: gmailUser, pass: gmailPass },
  });

  await transporter.sendMail({
    from: `"Impulsa Tu Negocio · Alertas" <${gmailUser}>`,
    to: toEmail,
    subject,
    text: textBody,
    html: htmlBody,
  });
}

async function sendOwnerWhatsapp(message: string): Promise<void> {
  const phone = (process.env["OWNER_WHATSAPP_NUMBER"] ?? OWNER_WHATSAPP).replace(/\D/g, "");
  if (!phone) return;

  // Opción 1: CallMeBot (gratuito para avisos personales)
  const callMeBotKey = (process.env["CALLMEBOT_APIKEY"] ?? "").trim();
  if (callMeBotKey) {
    const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(callMeBotKey)}`;
    await fetch(url).catch(() => {});
    return;
  }

  // Opción 2: Meta WhatsApp Cloud API
  const waToken = (process.env["WHATSAPP_CLOUD_TOKEN"] ?? "").trim();
  const waPhoneId = (process.env["WHATSAPP_PHONE_ID"] ?? "").trim();
  if (waToken && waPhoneId) {
    await fetch(`https://graph.facebook.com/v21.0/${waPhoneId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${waToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: phone,
        type: "text",
        text: { body: message },
      }),
    }).catch(() => {});
  }
}

/** Envía aviso automático al dueño por Email y WhatsApp (si está configurado) sin romper el flujo principal. */
export async function notifyOwnerEvent(payload: OwnerNotifyPayload): Promise<void> {
  const title = formatTitle(payload.kind, payload.appSlug);
  const fecha = new Date().toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" });
  const lines = [
    title,
    `• App: ${payload.appSlug}`,
    `• Usuario: ${payload.userName ? `${payload.userName} (${payload.userEmail})` : payload.userEmail}`,
    ...(payload.detail ? [`• Detalle: ${payload.detail}`] : []),
    `• Fecha: ${fecha}`,
  ];
  const text = lines.join("\n");
  const html = `
    <div style="font-family:sans-serif;max-width:520px;padding:16px;border:1px solid #e2e8f0;border-radius:10px;">
      <h2 style="margin:0 0 12px;font-size:18px;color:#0f172a;">${title}</h2>
      <p style="margin:4px 0;"><strong>App:</strong> ${payload.appSlug}</p>
      <p style="margin:4px 0;"><strong>Usuario:</strong> ${payload.userName ? `${payload.userName} (${payload.userEmail})` : payload.userEmail}</p>
      ${payload.detail ? `<p style="margin:4px 0;"><strong>Detalle:</strong> ${payload.detail}</p>` : ""}
      <p style="margin:12px 0 0;font-size:12px;color:#64748b;">${fecha}</p>
    </div>
  `;

  await Promise.allSettled([
    sendOwnerEmail(title, text, html),
    sendOwnerWhatsapp(text),
  ]);
}
