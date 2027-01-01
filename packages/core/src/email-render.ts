/**
 * Turns an invoice into the words that get sent. Pure and free of Prisma, so
 * the wording is testable without a database or a network.
 *
 * The formatters are local rather than imported from `components/ui.tsx`: that
 * module pulls in React and Phosphor, and this one has to run under `node --test`.
 */

import type { NoticeKey } from "./audit-reminders.ts";
import type { Tone } from "./dunning.ts";
import { CODE_MINUTES } from "./sign-in-code.ts";

const fmtMoney = (n: number, currency: string) =>
  new Intl.NumberFormat("en-AU", { style: "currency", currency, maximumFractionDigits: 2 }).format(n);

const fmtDate = (d: Date | null) =>
  d ? d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) : "—";

export type RenderInvoice = {
  number: string | null;
  kind: string;
  currency: string;
  total: number;
  balance: number;
  dueDate: Date | null;
  organizationName: string;
  cycleReference: string;
  /** The certification body asking to be paid, from Settings → Certification body. */
  issuerName: string;
  issuerFooter: string;
};

export type Rendered = { subject: string; bodyHtml: string };

/** Anything a person typed (org names, body names, footers) is escaped before it meets HTML. */
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Who the email is from, once, at the top and the foot. */
type Sender = { name: string; footer: string };

const senderOf = (inv: RenderInvoice): Sender => ({ name: inv.issuerName, footer: inv.issuerFooter });

/** Up to two initials for the badge: "GRS Certification" → "GC". */
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z0-9]/.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "•";

/**
 * Inline styles carry the whole look, so Gmail and Outlook (which strip
 * @keyframes) still get a finished static email; Apple Mail, iOS Mail and
 * Outlook for Mac also get the motion. Reduced-motion readers get none.
 */
const MOTION = `
@keyframes ii-aurora{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
@keyframes ii-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes ii-shine{0%,60%{left:-60%}100%{left:130%}}
@keyframes ii-pulse{0%{box-shadow:0 0 0 0 rgba(165,180,252,.6)}70%{box-shadow:0 0 0 14px rgba(165,180,252,0)}100%{box-shadow:0 0 0 0 rgba(165,180,252,0)}}
.ii-hero{background-size:220% 220%!important;animation:ii-aurora 9s ease infinite}
.ii-badge{animation:ii-pulse 2.6s ease-out infinite}
.ii-card{animation:ii-rise .7s cubic-bezier(.2,.7,.2,1) both}
.ii-body{animation:ii-rise .7s .15s cubic-bezier(.2,.7,.2,1) both}
.ii-cta{position:relative;overflow:hidden}
.ii-cta:after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.45),transparent);transform:skewX(-20deg);animation:ii-shine 3.2s ease-in-out infinite}
.ii-row:hover td{background:#f1f2ff}
@media (max-width:600px){.ii-pad{padding-left:22px!important;padding-right:22px!important}.ii-title{font-size:22px!important}}
@media (prefers-reduced-motion:reduce){.ii-hero,.ii-badge,.ii-card,.ii-body,.ii-cta:after{animation:none!important}}`;

const FONT = `-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Helvetica,Arial,sans-serif`;

/** `cta` is the one button an email is allowed: pay, or manage a booking. */
const shell = (
  title: string,
  body: string,
  cta: { label: string; url: string } | undefined,
  from: Sender,
) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>${esc(title)}</title><style>${MOTION}</style></head>
<body style="margin:0;padding:0;background:#eef0f7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0f7;font-family:${FONT}">
<tr><td align="center" style="padding:36px 12px">
  <table role="presentation" class="ii-card" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 24px 60px -20px rgba(30,27,75,.35)">
    <tr><td class="ii-hero ii-pad" bgcolor="#1e1b4b" style="background:#1e1b4b;background-image:linear-gradient(120deg,#1e1b4b 0%,#4338ca 35%,#7c3aed 65%,#0e7490 100%);padding:34px 40px 30px">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td class="ii-badge" width="44" height="44" align="center" style="width:44px;height:44px;border-radius:12px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);color:#ffffff;font-weight:700;font-size:16px;letter-spacing:.04em">${esc(initials(from.name))}</td>
        <td style="padding-left:14px;color:#e0e7ff;font-size:13px;font-weight:600;letter-spacing:.14em;text-transform:uppercase">${esc(from.name)}</td>
      </tr></table>
      <h1 class="ii-title" style="margin:26px 0 0;color:#ffffff;font-size:26px;line-height:1.25;font-weight:700;letter-spacing:-.01em">${esc(title)}</h1>
      <div style="margin-top:14px;height:3px;width:56px;border-radius:3px;background:#a5b4fc;background-image:linear-gradient(90deg,#a5b4fc,#67e8f9)"></div>
    </td></tr>
    <tr><td class="ii-body ii-pad" style="padding:32px 40px 8px;color:#1f2937;font-size:15px;line-height:1.65">
      ${body}
      ${
        cta
          ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:30px 0 8px"><tr><td style="border-radius:12px;background:#4f46e5;background-image:linear-gradient(120deg,#4f46e5,#7c3aed);box-shadow:0 10px 24px -8px rgba(79,70,229,.6)">
  <a class="ii-cta" href="${esc(cta.url)}" target="_blank" rel="noopener" style="display:inline-block;padding:15px 30px;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;border-radius:12px">${esc(cta.label)} &rarr;</a>
</td></tr></table>
<p style="margin:10px 0 0;font-size:12px;color:#9ca3af;line-height:1.5;word-break:break-all">Button not working? Paste this link into your browser:<br><a href="${esc(cta.url)}" target="_blank" rel="noopener" style="color:#6366f1">${esc(cta.url)}</a></p>`
          : ""
      }
    </td></tr>
    <tr><td class="ii-pad" style="padding:28px 40px 34px">
      <div style="border-top:1px solid #eceef5;padding-top:20px;font-size:12px;line-height:1.6;color:#9ca3af">
        <strong style="color:#6b7280">${esc(from.name)}</strong><br>${esc(from.footer)}
      </div>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;

const table = (rows: [string, string][]) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;border-spacing:0;font-size:14px;margin:22px 0;background:#f8f9fc;border:1px solid #eceef5;border-radius:14px;overflow:hidden">
  ${rows
    .map(
      ([k, v], i) =>
        `<tr class="ii-row"><td style="padding:12px 18px;color:#6b7280;${i ? "border-top:1px solid #eceef5;" : ""}">${k}</td><td style="padding:12px 18px;text-align:right;font-weight:600;color:#111827;font-variant-numeric:tabular-nums;${i ? "border-top:1px solid #eceef5;" : ""}">${v}</td></tr>`,
    )
    .join("")}
</table>`;

/** The document itself, sent when an invoice or credit note is issued. */
export function renderInvoiceEmail(inv: RenderInvoice, payUrl?: string): Rendered {
  const credit = inv.kind === "CREDIT_NOTE";
  const ref = inv.number ?? "(draft)";

  const subject = credit
    ? `Credit note ${ref} from ${inv.issuerName}`
    : `Invoice ${ref} from ${inv.issuerName} — ${fmtMoney(inv.total, inv.currency)}`;

  const body = `
    <p style="font-size:14px;line-height:1.6">Dear ${esc(inv.organizationName)},</p>
    <p style="font-size:14px;line-height:1.6">
      ${
        credit
          ? `Please find attached credit note <strong>${ref}</strong>, raised against your certification file ${esc(inv.cycleReference)}.`
          : `Please find attached invoice <strong>${ref}</strong> for certification services under file ${esc(inv.cycleReference)}.`
      }
    </p>
    ${table([
      [credit ? "Credit note" : "Invoice", ref],
      ["File", esc(inv.cycleReference)],
      [credit ? "Credited" : "Amount", fmtMoney(Math.abs(inv.total), inv.currency)],
      ...(credit ? [] : ([["Due", fmtDate(inv.dueDate)]] as [string, string][])),
    ])}`;

  const cta = credit || !payUrl ? undefined : { label: "Pay this invoice", url: payUrl };
  return { subject, bodyHtml: shell(credit ? "Credit note" : "Invoice", body, cta, senderOf(inv)) };
}

const TONE_COPY: Record<Tone, (inv: RenderInvoice) => string> = {
  notice: (inv) =>
    `This is a courtesy reminder that invoice <strong>${inv.number}</strong> falls due on ${fmtDate(inv.dueDate)}. If payment is already in hand, please disregard this note.`,
  chase: (inv) =>
    `Our records show invoice <strong>${inv.number}</strong> remains unpaid and fell due on ${fmtDate(inv.dueDate)}. We would be grateful for settlement, or a note of when we can expect it.`,
  final: (inv) =>
    `Invoice <strong>${inv.number}</strong> fell due on ${fmtDate(inv.dueDate)} and remains outstanding. Please treat this as a final reminder and contact us if there is a difficulty we should know about.`,
};

/**
 * A dunning email. The subject template comes from the step so the sequence's
 * escalation is visible in one place in `dunning.ts` rather than spread here.
 */
export function renderReminderEmail(
  inv: RenderInvoice,
  step: { subject: string; tone: Tone },
  payUrl?: string,
): Rendered {
  const subject = step.subject
    .replace("{number}", inv.number ?? "")
    .replace("{dueDate}", fmtDate(inv.dueDate));

  const body = `
    <p style="font-size:14px;line-height:1.6">Dear ${esc(inv.organizationName)},</p>
    <p style="font-size:14px;line-height:1.6">${TONE_COPY[step.tone](inv)}</p>
    ${table([
      ["Invoice", inv.number ?? ""],
      ["File", esc(inv.cycleReference)],
      ["Invoice total", fmtMoney(inv.total, inv.currency)],
      ["Outstanding", fmtMoney(inv.balance, inv.currency)],
      ["Due", fmtDate(inv.dueDate)],
    ])}`;

  return {
    subject,
    bodyHtml: shell(
      "Payment reminder",
      body,
      payUrl ? { label: "Pay this invoice", url: payUrl } : undefined,
      senderOf(inv),
    ),
  };
}

/** Sent when money lands, so the client has something to file. */
export function renderReceiptEmail(inv: RenderInvoice, amount: number): Rendered {
  const body = `
    <p style="font-size:14px;line-height:1.6">Dear ${esc(inv.organizationName)},</p>
    <p style="font-size:14px;line-height:1.6">
      Thank you — we have received ${fmtMoney(amount, inv.currency)} against invoice
      <strong>${inv.number}</strong>.
    </p>
    ${table([
      ["Invoice", inv.number ?? ""],
      ["Received", fmtMoney(amount, inv.currency)],
      ["Remaining balance", fmtMoney(inv.balance, inv.currency)],
    ])}`;

  return {
    subject: `Payment received — invoice ${inv.number}`,
    bodyHtml: shell("Payment received", body, undefined, senderOf(inv)),
  };
}

export type RenderAppointment = {
  title: string;
  kindLabel: string;
  /** Already formatted in the recipient's own zone. */
  when: string;
  zone: string;
  durationMins: number;
  location: string;
  withWhom: string;
  contactName: string;
  /** The certification body the meeting is with; never the platform. */
  issuerName: string;
  issuerFooter: string;
};

/**
 * Confirmation for a booking made through a shared link. The manage URL is the
 * booker's only handle on the meeting — they have no account — so it carries
 * the whole cancel-and-rebook journey.
 */
export function renderAppointmentEmail(
  appt: RenderAppointment,
  manageUrl?: string,
  cancelled = false,
): Rendered {
  const body = `
    <p style="font-size:14px;line-height:1.6">Dear ${esc(appt.contactName || "colleague")},</p>
    <p style="font-size:14px;line-height:1.6">
      ${
        cancelled
          ? `Your ${appt.kindLabel.toLowerCase()} on ${appt.when} has been cancelled. Nothing further is needed — book again whenever it suits you.`
          : `Your ${appt.kindLabel.toLowerCase()} with ${esc(appt.issuerName)} is confirmed. We look forward to speaking with you.`
      }
    </p>
    ${table([
      ["What", esc(appt.title || appt.kindLabel)],
      ["When", appt.when],
      ["Timezone", esc(appt.zone)],
      ["Lasting", `${appt.durationMins} minutes`],
      ...(appt.location ? ([["Where", esc(appt.location)]] as [string, string][]) : []),
      ...(appt.withWhom ? ([["With", esc(appt.withWhom)]] as [string, string][]) : []),
    ])}`;

  return {
    subject: cancelled
      ? `Cancelled — ${appt.kindLabel.toLowerCase()} on ${appt.when}`
      : `Confirmed — ${appt.kindLabel.toLowerCase()} on ${appt.when}`,
    bodyHtml: shell(
      cancelled ? "Appointment cancelled" : "Appointment confirmed",
      body,
      manageUrl && !cancelled ? { label: "Reschedule or cancel", url: manageUrl } : undefined,
      { name: appt.issuerName, footer: appt.issuerFooter },
    ),
  };
}

export type RenderAuditNotice = {
  organizationName: string;
  cycleReference: string;
  /** e.g. "Surveillance audit 1". */
  label: string;
  dueDate: Date;
  /** The days already agreed, in date order. Empty until they are. */
  days: { date: Date; days: number; site: string }[];
  issuerName: string;
  issuerFooter: string;
};


const fmtDay = (d: Date) =>
  d.toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

const NOTICE_COPY: Record<NoticeKey, { subject: string; lead: (a: RenderAuditNotice) => string }> = {
  M6: {
    subject: "six months to plan",
    lead: (a) =>
      `Your ${a.label.toLowerCase()} is due to be completed by <strong>${fmtDate(a.dueDate)}</strong>. We are writing six months ahead so you can plan around it. If particular weeks suit you, or do not, let us know and we will work around them.`,
  },
  M3: {
    subject: "three months to go",
    lead: (a) =>
      `Your ${a.label.toLowerCase()} is three months away, due by <strong>${fmtDate(a.dueDate)}</strong>. ${a.days.length ? "The dates below are agreed." : "If dates are not yet agreed, please reply so we can book the audit team."}`,
  },
  M1: {
    subject: "one month to go",
    lead: (a) =>
      `Your ${a.label.toLowerCase()} is one month away. Please make sure the people, records and sites the auditors will need are available on the days below.`,
  },
  W1: {
    subject: "next week",
    lead: (a) =>
      `A final note before your ${a.label.toLowerCase()}. The audit team will send the audit plan separately; if anything has changed on your side, tell us now so the visit can go ahead as planned.`,
  },
};

/**
 * Advance notice of an audit. Days are listed one by one because they need not
 * be consecutive: five audit days can sit across two weeks and several sites.
 */
export function renderAuditNoticeEmail(a: RenderAuditNotice, step: NoticeKey, portalUrl?: string): Rendered {
  const total = a.days.reduce((n, d) => n + d.days, 0);
  const days = a.days.length
    ? `<table style="width:100%;border-collapse:collapse;font-size:14px;margin:8px 0 16px">
  ${a.days
    .map(
      (d) =>
        `<tr><td style="padding:6px 0;border-top:1px solid #e0e0e0">${fmtDay(d.date)}</td><td style="padding:6px 0;border-top:1px solid #e0e0e0;color:#6b6b6b">${esc(d.site || "Remote / to be confirmed")}</td><td style="padding:6px 0;border-top:1px solid #e0e0e0;text-align:right;font-variant-numeric:tabular-nums">${d.days} day${d.days === 1 ? "" : "s"}</td></tr>`,
    )
    .join("")}
</table>`
    : "";

  const body = `
    <p style="font-size:14px;line-height:1.6">Dear ${esc(a.organizationName)},</p>
    <p style="font-size:14px;line-height:1.6">${NOTICE_COPY[step].lead(a)}</p>
    ${table([
      ["Audit", esc(a.label)],
      ["File", esc(a.cycleReference)],
      ["Complete by", fmtDate(a.dueDate)],
      ["Dates", a.days.length ? `${total} audit day${total === 1 ? "" : "s"}` : "To be agreed"],
    ])}
    ${days}`;

  return {
    subject: `${a.label} due by ${fmtDate(a.dueDate)} — ${NOTICE_COPY[step].subject}`,
    bodyHtml: shell(
      "Audit notice",
      body,
      portalUrl ? { label: "View in your portal", url: portalUrl } : undefined,
      { name: a.issuerName, footer: a.issuerFooter },
    ),
  };
}

// ------------------------------------------------------------- audit plan

export type RenderAuditPlan = {
  organizationName: string;
  cycleReference: string;
  /** "Surveillance audit", "Recertification audit". */
  label: string;
  dates: string;
  team: { name: string; role: string }[];
  issuerName: string;
  issuerFooter: string;
};

/**
 * The plan goes to the client before the audit, with the team named and the
 * right to object stated (ISO 17021-1 §9.2.3.4, §9.2.3.5).
 */
export function renderAuditPlanEmail(p: RenderAuditPlan, portalUrl?: string): Rendered {
  const body = `
    <p style="font-size:14px;line-height:1.6">Dear ${esc(p.organizationName)},</p>
    <p style="font-size:14px;line-height:1.6">The plan for your ${esc(p.label.toLowerCase())} is ready. It sets out the objectives, scope and criteria of the audit, the timetable, and the audit team. Please read it and agree it in your portal, or tell us what needs to change.</p>
    ${table([
      ["Audit", esc(p.label)],
      ["File", esc(p.cycleReference)],
      ["Dates", esc(p.dates || "As set out in the plan")],
    ])}
    <p style="font-size:14px;line-height:1.6;margin-bottom:4px"><strong>Audit team</strong></p>
    <ul style="font-size:14px;line-height:1.6;margin-top:0">${p.team.map((t) => `<li>${esc(t.name)} — ${esc(t.role)}</li>`).join("")}</ul>
    <p style="font-size:14px;line-height:1.6">You may object to any member of the audit team. If you do, give your reason in the portal before the audit and we will reconsider the team.</p>`;
  return {
    subject: `Audit plan for your ${p.label.toLowerCase()} — please review and agree`,
    bodyHtml: shell("Audit plan", body, portalUrl ? { label: "Review and agree the plan", url: portalUrl } : undefined, {
      name: p.issuerName,
      footer: p.issuerFooter,
    }),
  };
}

// ---------------------------------------------------------- certificate expiry

export type RenderExpiry = {
  organizationName: string;
  certificateNumber: string;
  expiredOn: Date;
  restoreBy: Date;
  issuerName: string;
  issuerFooter: string;
};

/**
 * ISO 17021-1 §9.6.3.2.4: when recertification is not completed in time, the
 * client is told and the consequences explained.
 */
export function renderExpiryEmail(e: RenderExpiry, portalUrl?: string): Rendered {
  const body = `
    <p style="font-size:14px;line-height:1.6">Dear ${esc(e.organizationName)},</p>
    <p style="font-size:14px;line-height:1.6">Certificate <strong>${esc(e.certificateNumber)}</strong> expired on ${fmtDate(e.expiredOn)} because recertification was not completed before that date. From today it is not valid, and it must not be used or referred to in your marketing or documents.</p>
    <p style="font-size:14px;line-height:1.6">If the outstanding recertification activities are completed by <strong>${fmtDate(e.restoreBy)}</strong>, we can restore the certificate, keeping its original cycle dates. After that date, certification starts again from at least a Stage 2 audit.</p>`;
  return {
    subject: `Certificate ${e.certificateNumber} has expired`,
    bodyHtml: shell("Certificate expired", body, portalUrl ? { label: "View in your portal", url: portalUrl } : undefined, {
      name: e.issuerName,
      footer: e.issuerFooter,
    }),
  };
}

// ------------------------------------------------------ appeals and complaints

export type CaseStep = "RECEIVED" | "UPDATE" | "DECIDED" | "CLOSED" | "REFERRAL";

export type RenderCase = {
  reference: string;
  /** APPEAL | COMPLAINT */
  kind: string;
  subject: string;
  /** Who the letter is to: the person who raised it, or the client it concerns. */
  recipientName: string;
  /** The update, the decision with its reasons, or the closing note. */
  message?: string;
  /** Upheld, not upheld… shown on the decision. */
  outcomeLabel?: string;
  issuerName: string;
  issuerFooter: string;
};

const CASE_COPY: Record<CaseStep, { title: string; subject: (c: RenderCase) => string; lead: (c: RenderCase) => string }> = {
  RECEIVED: {
    title: "We have received it",
    subject: (c) => `${c.reference}: we have received your ${noun(c)}`,
    lead: (c) =>
      `Thank you. Your ${noun(c)} has been recorded as <strong>${esc(c.reference)}</strong>. It will be handled by someone who was not involved in the matter it concerns, and we will keep you informed of progress and of the outcome. Please quote the reference if you write to us about it.`,
  },
  UPDATE: {
    title: "Progress update",
    subject: (c) => `${c.reference}: progress on your ${noun(c)}`,
    lead: (c) => `Here is an update on your ${noun(c)} <strong>${esc(c.reference)}</strong>.`,
  },
  DECIDED: {
    title: "Our decision",
    subject: (c) => `${c.reference}: our decision`,
    lead: (c) =>
      `We have reached a decision on your ${noun(c)} <strong>${esc(c.reference)}</strong>. It was taken by someone not previously involved in the matter.`,
  },
  CLOSED: {
    title: "This matter is now closed",
    subject: (c) => `${c.reference}: closed`,
    lead: (c) =>
      `This is our formal notice that the handling of your ${noun(c)} <strong>${esc(c.reference)}</strong> has ended. Thank you for raising it with us.`,
  },
  REFERRAL: {
    title: "A complaint about your certified system",
    subject: (c) => `${c.reference}: a complaint concerning your certification`,
    lead: () =>
      `We have received a complaint that concerns your certified management system. As your certification body we are required to refer it to you (ISO/IEC 17021-1 §9.8.4). Please review it, consider whether your management system is working as intended, and tell us what you find and any action you take.`,
  },
};

const noun = (c: RenderCase) => (c.kind === "APPEAL" ? "appeal" : "complaint");

/** Every letter of the appeals and complaints process, one shape. */
export function renderCaseEmail(c: RenderCase, step: CaseStep, portalUrl?: string): Rendered {
  const copy = CASE_COPY[step];
  const message = c.message?.trim()
    ? `<div style="font-size:14px;line-height:1.6;border-left:3px solid #6366f1;background:#f5f6ff;border-radius:0 10px 10px 0;padding:12px 16px;margin:16px 0;white-space:pre-wrap">${esc(c.message.trim())}</div>`
    : "";
  const body = `
    <p style="font-size:14px;line-height:1.6">Dear ${esc(c.recipientName || "Sir or Madam")},</p>
    <p style="font-size:14px;line-height:1.6">${copy.lead(c)}</p>
    ${table([
      ["Reference", esc(c.reference)],
      ["Type", c.kind === "APPEAL" ? "Appeal" : "Complaint"],
      ["Subject", esc(c.subject)],
      ...(c.outcomeLabel ? ([["Outcome", esc(c.outcomeLabel)]] as [string, string][]) : []),
    ])}
    ${message}`;
  return {
    subject: copy.subject(c),
    bodyHtml: shell(copy.title, body, portalUrl ? { label: "View in your portal", url: portalUrl } : undefined, {
      name: c.issuerName,
      footer: c.issuerFooter,
    }),
  };
}

// ------------------------------------------------------- invites and sign-in codes

export type RenderInvite = { recipientName: string; issuerName: string; issuerFooter: string };

/**
 * Sent under the body's own name, like every other email: a body's client
 * should never learn which platform it runs on.
 */
export function renderInviteEmail(a: RenderInvite, email: string, url: string): Rendered {
  const body = `
    <p style="font-size:14px;line-height:1.6">Dear ${esc(a.recipientName || "colleague")},</p>
    <p style="font-size:14px;line-height:1.6">${esc(a.issuerName)} has set up an account for you. Sign in with <strong>${esc(email)}</strong> and we will email you a code. There is no password.</p>`;
  return {
    subject: `${a.issuerName} has invited you to sign in`,
    bodyHtml: shell("Your account is ready", body, { label: "Sign in", url }, { name: a.issuerName, footer: a.issuerFooter }),
  };
}

/** The code stays out of the subject: subjects show on lock screens and in delivery logs. */
export function renderCodeEmail(code: string, from: Sender): Rendered {
  const body = `
    <p style="font-size:14px;line-height:1.6">Enter this code to continue:</p>
    <p style="font-size:32px;line-height:1.3;font-weight:700;letter-spacing:8px;margin:16px 0">${esc(code)}</p>
    <p style="font-size:13px;line-height:1.6;color:#6b6b6b">It works once and expires in ${CODE_MINUTES} minutes. Never share it: nobody from ${esc(from.name)} will ask you for it. If you did not request it, ignore this email.</p>`;
  return { subject: `Your ${from.name} sign-in code`, bodyHtml: shell("Your sign-in code", body, undefined, from) };
}

// ------------------------------------------------------------- staff handoffs

export type RenderHandoff = {
  recipientName: string;
  clientName: string;
  cycleReference: string;
  /** The stage the cycle has just reached, in words. */
  stage: string;
  /** What can be done from here, e.g. "Technical review passed". */
  actions: string[];
  /** Who moved it. Blank for the client or a scheduled sweep. */
  movedBy: string;
  issuerName: string;
  issuerFooter: string;
};

/** To a colleague: a file has reached the stage your role acts on. */
export function renderHandoffEmail(h: RenderHandoff, url?: string): Rendered {
  const first = h.recipientName.trim().split(/\s+/)[0] ?? "";
  const body = `
    <p style="font-size:14px;line-height:1.6">${first ? `${esc(first)}, ` : ""}<strong>${esc(h.clientName)}</strong> (${esc(h.cycleReference)}) has reached <strong>${esc(h.stage)}</strong>${h.movedBy ? `, moved there by ${esc(h.movedBy)}` : ""}. It is now waiting on your role.</p>
    ${h.actions.length ? `<p style="font-size:14px;line-height:1.6">Next: ${h.actions.map(esc).join(" · ")}.</p>` : ""}`;
  return {
    subject: `${h.clientName}: ${h.stage} — waiting on you`,
    bodyHtml: shell("A file is waiting on you", body, url ? { label: "Open the file", url } : undefined, {
      name: h.issuerName,
      footer: h.issuerFooter,
    }),
  };
}
