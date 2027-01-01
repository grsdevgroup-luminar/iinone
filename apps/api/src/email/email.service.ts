import { Injectable, Logger } from "@nestjs/common";
import { createTransport, type Transporter } from "nodemailer";
import { Resend } from "resend";
import { PrismaService } from "../prisma/prisma.service.js";

/**
 * Sending, with an outbox.
 *
 * The EmailMessage row is written BEFORE the transport is called and updated
 * after, so a crash or a provider timeout still leaves evidence of what was
 * attempted. A certification body has to be able to answer "what did you send
 * the client, and when" — losing that to a failed API call is not acceptable.
 *
 * Transport: SMTP when SMTP_HOST is set (MailDev or Mailpit on a developer's
 * machine, or any relay), else Resend when RESEND_API_KEY is set. With neither
 * the row is still written and simply stays PENDING, so the app runs, and the
 * outbox shows exactly what would have gone out.
 *
 * Multi-tenant: every body sends through the platform's one verified address
 * (EMAIL_FROM), under its own display name, with replies going to the body's
 * own inbox (Settings → Certification body → email). Nothing says "IINONE"
 * to a body's client.
 */

export type SendArgs = {
  to: string;
  cc?: string;
  invoiceId?: string;
  kind: "INVOICE" | "REMINDER" | "RECEIPT" | "CREDIT_NOTE" | "APPOINTMENT" | "AUTH" | "AUDIT_REMINDER" | "AUDIT_PLAN" | "CASE" | "CERTIFICATE_EXPIRED" | "HANDOFF";
  message: { subject: string; bodyHtml: string };
  attachment?: { filename: string; content: Buffer };
};

/** `"Acme Cert" <mail@platform>`; quotes and angle brackets stripped so a name cannot forge the address. */
export const fromHeader = (name: string, address: string) => {
  const clean = name.replace(/["<>\r\n\\]/g, "").trim();
  return clean ? `"${clean}" <${address}>` : address;
};

/** One pooled SMTP connection per process, built on first use; null when SMTP_HOST is unset. */
let smtp: Transporter | null | undefined;
const smtpTransport = () => {
  if (smtp !== undefined) return smtp;
  const host = process.env.SMTP_HOST?.trim();
  if (!host) return (smtp = null);
  const user = process.env.SMTP_USER?.trim();
  return (smtp = createTransport({
    host,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === "true",
    ...(user ? { auth: { user, pass: process.env.SMTP_PASS ?? "" } } : {}),
    // MailDev and Mailpit offer no certificate; a real relay on 587 still upgrades with STARTTLS.
    tls: { rejectUnauthorized: process.env.NODE_ENV === "production" },
  }));
};

export type SendResult = { id: string; status: "SENT" | "PENDING" | "FAILED"; error?: string };

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Bypasses the outbox: a stored sign-in code would let whoever reads the
   * outbox sign in as a colleague. Returns whether the transport took it.
   */
  async sendUnrecorded(to: string, fromName: string, message: SendArgs["message"]): Promise<boolean> {
    const key = process.env.RESEND_API_KEY;
    // Same transport order as send(): SMTP when configured (MailDev locally), else Resend.
    const mailer = smtpTransport();
    if (!mailer && !key) {
      this.logger.error("Neither SMTP_HOST nor RESEND_API_KEY is set: a sign-in code could not be sent.");
      return false;
    }
    const from = fromHeader(fromName, process.env.EMAIL_FROM || process.env.INVOICE_FROM_EMAIL || "no-reply@example.invalid");
    try {
      if (mailer) {
        await mailer.sendMail({ from, to, subject: message.subject, html: message.bodyHtml });
        return true;
      }
      const { error } = await new Resend(key).emails.send({
        from,
        to: [to],
        subject: message.subject,
        html: message.bodyHtml,
      });
      if (error) throw new Error(error.message);
      return true;
    } catch (e) {
      this.logger.error(`A sign-in code could not be sent: ${e instanceof Error ? e.message : String(e)}`);
      return false;
    }
  }

  async send(bodyId: string, { to, cc = "", invoiceId, kind, message, attachment }: SendArgs): Promise<SendResult> {
    const db = this.prisma.scoped(bodyId);
    const body = await this.prisma.certificationBody.findUniqueOrThrow({
      where: { id: bodyId },
      select: { tradingName: true, legalName: true, email: true },
    });
    const key = process.env.RESEND_API_KEY;
    const mailer = smtpTransport();
    const row = await db.emailMessage.create({
      data: {
        invoiceId: invoiceId ?? null,
        to,
        cc,
        kind,
        subject: message.subject,
        bodyHtml: message.bodyHtml,
        provider: mailer ? "smtp" : key ? "resend" : "",
      },
    });
    const mark = (data: Record<string, unknown>) => db.emailMessage.update({ where: { id: row.id }, data });

    if (!to) {
      const error = "No email address on file for this recipient.";
      await mark({ status: "FAILED", error });
      return { id: row.id, status: "FAILED", error };
    }
    if (!mailer && !key) {
      await mark({ error: "No transport configured (SMTP_HOST and RESEND_API_KEY unset). Recorded, not sent." });
      return { id: row.id, status: "PENDING" };
    }

    const from = fromHeader(body.tradingName || body.legalName, process.env.EMAIL_FROM || process.env.INVOICE_FROM_EMAIL || "no-reply@example.invalid");
    const ccList = cc.split(",").map((s) => s.trim()).filter(Boolean);
    try {
      if (mailer) {
        const info = await mailer.sendMail({
          from,
          ...(body.email ? { replyTo: body.email } : {}),
          to,
          ...(ccList.length ? { cc: ccList } : {}),
          subject: message.subject,
          html: message.bodyHtml,
          ...(attachment ? { attachments: [attachment] } : {}),
        });
        await mark({ status: "SENT", sentAt: new Date(), externalId: info.messageId ?? "" });
        return { id: row.id, status: "SENT" };
      }

      const { data, error } = await new Resend(key).emails.send({
        from,
        ...(body.email ? { replyTo: body.email } : {}),
        to: [to],
        ...(ccList.length ? { cc: ccList } : {}),
        subject: message.subject,
        html: message.bodyHtml,
        ...(attachment ? { attachments: [attachment] } : {}),
      });
      if (error) throw new Error(error.message);
      await mark({ status: "SENT", sentAt: new Date(), externalId: data?.id ?? "" });
      return { id: row.id, status: "SENT" };
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      await mark({ status: "FAILED", error });
      return { id: row.id, status: "FAILED", error };
    }
  }
}
