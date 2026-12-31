import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { getSupabaseAdmin } from "../../../lib/supabase-client";

const broadcastSchema = z.object({
  audience: z.enum(["updates", "promos", "both"]).default("updates"),
  appSlug: z.string().trim().max(64).optional(),
  subject: z.string().trim().min(3).max(160),
  highlights: z.array(z.string().trim().min(2).max(240)).min(1).max(12),
  ctaUrl: z.string().trim().url().optional(),
  ctaLabel: z.string().trim().max(60).optional(),
});

export const Route = createFileRoute("/api/admin/broadcast-update")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get("authorization") ?? "";
        const token = authHeader.toLowerCase().startsWith("bearer ")
          ? authHeader.slice(7).trim()
          : "";
        if (!token) {
          return Response.json({ ok: false, error: "No autorizado." }, { status: 401 });
        }

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ ok: false, error: "JSON inválido." }, { status: 400 });
        }

        const parsed = broadcastSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: "Completá asunto y al menos una novedad." },
            { status: 400 },
          );
        }

        const supabaseAdmin = getSupabaseAdmin();
        const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
        if (userErr || !userData?.user) {
          return Response.json({ ok: false, error: "Sesión inválida." }, { status: 401 });
        }

        const { data: prof } = await supabaseAdmin
          .from("profiles")
          .select("rol")
          .eq("id", userData.user.id)
          .maybeSingle();

        if ((prof as { rol?: string } | null)?.rol !== "admin") {
          return Response.json({ ok: false, error: "Solo administradores." }, { status: 403 });
        }

        const gmailUser = (process.env["GMAIL_USER"] ?? "").trim();
        const gmailPass = (process.env["GMAIL_APP_PASSWORD"] ?? "").trim();
        if (!gmailUser || !gmailPass) {
          return Response.json(
            { ok: false, error: "Faltan GMAIL_USER y GMAIL_APP_PASSWORD en Vercel." },
            { status: 500 },
          );
        }

        let query = supabaseAdmin.from("notification_subscriptions").select("email, nombre");
        if (parsed.data.audience === "updates") {
          query = query.eq("wants_updates", true);
        } else if (parsed.data.audience === "promos") {
          query = query.eq("wants_promos", true);
        } else {
          query = query.or("wants_updates.eq.true,wants_promos.eq.true");
        }

        const { data: subscribers, error: subErr } = await query;
        if (subErr) {
          return Response.json(
            { ok: false, error: "Error leyendo suscriptores." },
            { status: 500 },
          );
        }

        const recipients = (subscribers ?? []).filter((s) => Boolean(s.email));
        if (recipients.length === 0) {
          return Response.json({ ok: true, sentCount: 0 });
        }

        const nodemailer = await import("nodemailer");
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: { user: gmailUser, pass: gmailPass },
        });

        const ctaUrl = parsed.data.ctaUrl || "https://www.impulsatunegocio.digital/mis-apps";
        const ctaLabel = parsed.data.ctaLabel || "Abrir mis apps";
        const itemsHtml = parsed.data.highlights
          .map((h) => `<li style="margin:6px 0;color:#1e293b;">${h}</li>`)
          .join("");
        const itemsText = parsed.data.highlights.map((h) => `• ${h}`).join("\n");

        let sentCount = 0;
        for (const sub of recipients) {
          const saludo = sub.nombre ? `Hola ${sub.nombre},` : "Hola,";
          try {
            await transporter.sendMail({
              from: `"Impulsa Tu Negocio" <${gmailUser}>`,
              to: sub.email,
              subject: parsed.data.subject,
              text: `${saludo}\n\n${parsed.data.subject}\n\n${itemsText}\n\nIngresá acá: ${ctaUrl}`,
              html: `
                <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
                  <p style="margin:0 0 12px;color:#0f172a;font-size:15px;">${saludo}</p>
                  <h2 style="margin:0 0 12px;color:#0f172a;font-size:18px;">${parsed.data.subject}</h2>
                  <ul style="padding-left:18px;margin:0 0 18px;">${itemsHtml}</ul>
                  <a href="${ctaUrl}" style="display:inline-block;background:#84cc16;color:#070d02;font-weight:700;padding:10px 18px;border-radius:8px;text-decoration:none;">
                    ${ctaLabel}
                  </a>
                  <p style="margin:18px 0 0;font-size:11px;color:#64748b;">
                    Recibís este correo porque activaste los avisos de actualizaciones y promociones en Impulsa Tu Negocio.
                  </p>
                </div>
              `,
            });
            sentCount += 1;
          } catch {
            /* continuar con los demás destinatarios */
          }
        }

        return Response.json({ ok: true, sentCount, totalMatched: recipients.length });
      },
    },
  },
});
