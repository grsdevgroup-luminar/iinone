import { ROLES, type Role } from "./domain.ts";
import { isStaff } from "./portal.ts";

/**
 * Who may change configuration. Pure predicates, tested without a database;
 * the `require*` wrappers that actually refuse live in `portal-server.ts`,
 * the same split the portal authorisation uses.
 */

/** Identity, billing, the fee book and user administration. */
export const canEditSettings = (roles: Role[]) => roles.includes("ADMIN");

/**
 * Changing a duration table or signing it off against a controlled copy sets
 * the audit time on every proposal the body issues. The Certification
 * Administrator and the Scheme Manager (who holds the standards) may do it;
 * everyone else may read the tables.
 */
export const canSignOffTables = (roles: Role[]) =>
  roles.includes("ADMIN") || roles.includes("SCHEME_MANAGER");

/** Shown to, and returned for, anyone else who tries. */
export const TABLES_READ_ONLY =
  "Only a Certification Administrator or a Scheme Manager can change or sign off duration tables. You can view them; ask one of them to make changes.";

const STAFF_ROLES = (Object.keys(ROLES) as Role[]).filter((r) => r !== "CLIENT");

/**
 * The founder of a new body. Administrator always: it runs the account and
 * cannot be self-removed. Certification roles only as the founder declares
 * them, since ISO/IEC 17021-1 ties those to competence, not to who signed up.
 * `picked` absent (platform console, older callers): every staff role, the
 * one-person-body default. Unknown and CLIENT entries are dropped.
 */
export const founderRoles = (picked?: string[]): Role[] =>
  picked === undefined
    ? STAFF_ROLES
    : ["ADMIN", ...STAFF_ROLES.filter((r) => r !== "ADMIN" && picked.includes(r))];

/** Any certification body staff may read configuration. Clients may not. */
export const canViewSettings = (roles: Role[]) => isStaff(roles);

/**
 * The audit trail has to keep pointing at a real person, so a user who appears
 * anywhere in it is deactivated by removing their roles, never deleted.
 */
export function deleteBlockedBy(counts: {
  ownedCycles: number;
  teamRoles: number;
  reviews: number;
  approvedAprs: number;
  handledCases?: number;
  decidedCases?: number;
  earnings?: number;
}): string | null {
  const held: string[] = [];
  if (counts.ownedCycles) held.push(`owns ${counts.ownedCycles} cycle(s)`);
  if (counts.teamRoles) held.push(`sat on ${counts.teamRoles} audit team(s)`);
  if (counts.reviews) held.push(`recorded ${counts.reviews} review(s)`);
  if (counts.approvedAprs) held.push(`approved ${counts.approvedAprs} APR(s)`);
  const cases = (counts.handledCases ?? 0) + (counts.decidedCases ?? 0);
  if (cases) held.push(`handled or decided ${cases} appeal(s) or complaint(s)`);
  if (counts.earnings) held.push(`has ${counts.earnings} payout line(s)`);

  return held.length === 0
    ? null
    : `This person ${held.join(", ")} and is part of the audit trail. Remove their roles instead of deleting them.`;
}

export type Declaration = { organizationId: string; expiresAt: Date | null };

/**
 * ISO 17021-1 §5.2.2 — a declared prior relationship bars the person from the
 * client until the cooling-off period lapses. A null `expiresAt` never lapses.
 */
export function declarationBlocks(
  declarations: Declaration[],
  organizationId: string,
  now = new Date(),
): boolean {
  return declarations.some(
    (d) =>
      d.organizationId === organizationId &&
      (d.expiresAt === null || d.expiresAt.getTime() > now.getTime()),
  );
}
