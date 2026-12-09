import { fmtMoneyExact, type Pen } from "@/components/ui";

export const PAYOUT_PEN: Record<string, Pen> = { PENDING: "amber", APPROVED: "blue", PAID: "green", VOID: "muted" };

/** "AUD 1,200.00 · USD 5,000.00" — never one figure across currencies. */
export const sums = (t: { currency: string; amount: number }[]) => (t.length ? t.map((x) => fmtMoneyExact(x.amount, x.currency)).join(" · ") : "—");
