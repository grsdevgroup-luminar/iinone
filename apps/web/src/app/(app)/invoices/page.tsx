import Link from "next/link";
import { ageing, isLive, receivables } from "@iinone/core/invoice";
import { api, type Data } from "@/lib/api";
import type { InvoicesService } from "api/invoices/invoices.service";
import { INVOICE_STATUSES } from "@iinone/core/domain";
import { DunningButton } from "@/components/DunningButton";
import {
  Callout,
  Empty,
  fmtDate,
  fmtMoneyExact,
  PageHeader,
  Stat,
  StatRow,
  STATUS_PEN,
  Tag,
} from "@/components/ui";
import { todayIn } from "@iinone/core/timezone";
import { currentActor } from "@/lib/session";
import { sums } from "@/lib/payouts-ui";

export const metadata = { title: "Receivables" };

/**
 * Receivables across every cycle. Clients are billed in different currencies,
 * so every total is one figure per currency, never a sum across them.
 */
export default async function ReceivablesPage() {
  const { bodyZone } = await currentActor();
  // Drafts are intent, not money owed. Every figure below counts issued
  // documents only, or the register would report unbilled work as receivable.
  const rows = (await api<Data<InvoicesService["register"]>>("/invoices")).filter((r) => isLive(r.status));

  const open = rows.filter((r) => r.totals.balance > 0.005 && r.invoice.kind === "INVOICE");
  const overdue = open.filter((r) => r.status === "OVERDUE");

  const currencies = [...new Set(rows.map((r) => r.invoice.currency))];
  const perCurrency = currencies.map((currency) => {
    const mine = rows.filter((r) => r.invoice.currency === currency);
    return {
      currency,
      money: receivables(
        mine.map((r) => ({
          kind: r.invoice.kind,
          total: r.totals.total,
          paid: r.totals.paid,
          balance: r.totals.balance,
          overdue: r.status === "OVERDUE",
        })),
      ),
      buckets: ageing(
        open.filter((r) => r.invoice.currency === currency).map((r) => ({ balance: r.totals.balance, dueDate: r.invoice.dueDate })),
        todayIn(bodyZone),
      ),
    };
  });
  const total = (key: "billed" | "settled" | "outstanding" | "overdue") =>
    sums(perCurrency.filter((c) => Math.abs(c.money[key]) > 0.005).map((c) => ({ currency: c.currency, amount: c.money[key] })));
  const outstanding = perCurrency.some((c) => c.money.outstanding > 0.005);
  const buckets = ageing([], todayIn(bodyZone)).map((b, i) => ({
    ...b,
    count: perCurrency.reduce((n, c) => n + c.buckets[i].count, 0),
    amount: sums(perCurrency.filter((c) => c.buckets[i].amount > 0.005).map((c) => ({ currency: c.currency, amount: c.buckets[i].amount }))),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Receivables"
        title="Receivables"
        lead={outstanding ? `${total("outstanding")} outstanding` : "Nothing outstanding"}
        actions={
          <>
            <Link href="/invoices/outbox" className="btn btn-quiet">
              Outbox
            </Link>
            <DunningButton />
          </>
        }
      />

      <StatRow>
        <Stat label="Billed" value={total("billed")} note="Issued, excluding voided" />
        <Stat
          label="Settled"
          value={total("settled")}
          note="Payments and credits applied"
        />
        <Stat label="Outstanding" value={total("outstanding")} note="Still to come in" />
        <Stat
          label="Overdue"
          value={total("overdue")}
          note={`${overdue.length} ${overdue.length === 1 ? "invoice" : "invoices"} past due`}
          tone={overdue.length > 0 ? "alert" : undefined}
        />
      </StatRow>

      {overdue.length > 0 && (
        <Callout tone="warn" title="Chasing is a commercial matter only">
          The oldest overdue invoice is {Math.max(...overdue.map((r) => r.daysLate))} days past due.
          Nothing here blocks a transition, a technical review or a certification decision.
        </Callout>
      )}

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Ageing</h2>
          <p className="help">Outstanding balances by how far past their due date they are.</p>
        </div>
        <div className="panel-body">
          <table className="data w-full">
            <thead>
              <tr>
                <th scope="col">Bracket</th>
                <th scope="col" className="text-right">Invoices</th>
                <th scope="col" className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {buckets.map((b) => (
                <tr key={b.key}>
                  <td className="font-sans">{b.label}</td>
                  <td className="num text-right">{b.count}</td>
                  <td className="num text-right">{b.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Open invoices</h2>
        </div>

        {open.length === 0 ? (
          <Empty>
            Nothing is outstanding. Invoices appear here once a proposal is accepted and the
            resulting drafts are issued.
          </Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="data w-full">
              <thead>
                <tr>
                  <th scope="col">Invoice</th>
                  <th scope="col">Client</th>
                  <th scope="col">File</th>
                  <th scope="col">Due</th>
                  <th scope="col" className="text-right">Total</th>
                  <th scope="col" className="text-right">Outstanding</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {open
                  .sort((a, b) => b.daysLate - a.daysLate)
                  .map(({ invoice, totals: t, status, daysLate }) => (
                    <tr key={invoice.id}>
                      <td>
                        <Link
                          className="num underline"
                          href={`/cycles/${invoice.cycleId}/invoices/${invoice.id}`}
                        >
                          {invoice.number ?? "Draft"}
                        </Link>
                      </td>
                      <td className="font-sans">{invoice.cycle.organization.name}</td>
                      <td className="num text-muted">{invoice.cycle.reference}</td>
                      <td className="num">{fmtDate(invoice.dueDate)}</td>
                      <td className="num text-right">{fmtMoneyExact(t.total, invoice.currency)}</td>
                      <td className="num text-right">
                        {fmtMoneyExact(t.balance, invoice.currency)}
                      </td>
                      <td>
                        <Tag pen={STATUS_PEN[status] ?? "muted"}>
                          {INVOICE_STATUSES[status]}
                          {status === "OVERDUE" ? ` · ${daysLate}d` : ""}
                        </Tag>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
