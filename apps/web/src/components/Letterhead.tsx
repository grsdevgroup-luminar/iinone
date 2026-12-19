import type { Issuer } from "@iinone/core/issuer";

/**
 * The issuer half of a document header, from the Settings → Certification body
 * screen. One component so a change of name, address or accreditation reaches
 * the proposal, the invoice and the payment page together. The certificate
 * lays the same fields out for ceremony in `CertificateDoc`.
 */
export function Letterhead({ issuer }: { issuer: Issuer }) {
  return (
    <div>
      {issuer.logo && (
        // eslint-disable-next-line @next/next/no-img-element -- served by the API, any aspect ratio, must print
        <img src={issuer.logo} alt={`${issuer.name} logo`} className="mb-3 h-14 w-auto max-w-[220px] object-contain object-left" />
      )}
      <div className="font-mono text-lg font-medium tracking-[0.2em]">{issuer.name}</div>
      <div className="stamp mt-1">{issuer.accreditation}</div>
      {issuer.address && (
        <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-muted">
          {issuer.address}
        </p>
      )}
      {issuer.contact && <p className="mt-1 text-xs text-muted">{issuer.contact}</p>}
    </div>
  );
}

/** Reg numbers and bank details, printed at the foot of anything asking for money. */
export function RemitBlock({ issuer }: { issuer: Issuer }) {
  if (!issuer.remitTo && !issuer.registrations) return null;
  return (
    <section className="mt-6 grid gap-6 border-t border-outline-variant pt-4 sm:grid-cols-2">
      {issuer.remitTo && (
        <div>
          <div className="eyebrow mb-1.5">Remit to</div>
          <p className="whitespace-pre-line text-sm leading-relaxed">{issuer.remitTo}</p>
        </div>
      )}
      {issuer.registrations && (
        <div className={issuer.remitTo ? "sm:text-right" : undefined}>
          <div className="eyebrow mb-1.5">
            {issuer.legalName || issuer.name}
          </div>
          <p className="text-sm text-muted">{issuer.registrations}</p>
        </div>
      )}
    </section>
  );
}

/**
 * The band above a form while it is being filled in, and in the builder's live
 * preview: whose form this is, and which one. The finished record prints the
 * full Letterhead instead, through DocumentView.
 */
export function FormHeader({ issuer, title, detail }: { issuer: Issuer; title: string; detail?: string }) {
  return (
    <header className="panel flex items-center justify-between gap-4 px-5 py-4">
      <div className="flex min-w-0 items-center gap-3">
        {issuer.logo && (
          // eslint-disable-next-line @next/next/no-img-element -- served by the API, any aspect ratio
          <img src={issuer.logo} alt={`${issuer.name} logo`} className="h-10 w-auto max-w-[160px] shrink-0 object-contain object-left" />
        )}
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold tracking-tight">{issuer.name}</div>
          <div className="stamp truncate">{issuer.accreditation}</div>
        </div>
      </div>
      <div className="min-w-0 text-right">
        <div className="eyebrow truncate">{title}</div>
        {detail && <div className="stamp truncate">{detail}</div>}
      </div>
    </header>
  );
}
