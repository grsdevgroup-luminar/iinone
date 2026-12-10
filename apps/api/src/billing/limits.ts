import { ForbiddenException } from "@nestjs/common";
import { entitlement, hasRoom } from "@iinone/core/subscription";
import type { PrismaService } from "../prisma/prisma.service.js";

/**
 * Refuses one more staff member or client when the body's plan is full. Read
 * fresh rather than from the actor, because public enquiries have no actor.
 */
export async function assertRoom(prisma: PrismaService, bodyId: string, kind: "staff" | "clients") {
  const b = await prisma.certificationBody.findUniqueOrThrow({
    where: { id: bodyId },
    select: { subStatus: true, trialEndsAt: true, plan: { select: { modules: true, maxStaff: true, maxClients: true } } },
  });
  const e = entitlement(b, b.plan);
  const limit = kind === "staff" ? e.maxStaff : e.maxClients;
  if (limit === 0) return;
  // Staff: anyone with a role who is not a client login. No roles is a deactivated person, and frees the seat.
  const used =
    kind === "staff"
      ? await prisma.user.count({ where: { bodyId, roles: { not: "" }, NOT: { roles: { contains: "CLIENT" } } } })
      : await prisma.organization.count({ where: { bodyId } });
  if (!hasRoom(limit, used))
    throw new ForbiddenException(
      `Your plan allows ${limit} ${kind === "staff" ? "staff members" : "clients"}. An admin can upgrade under Settings → Subscription.`,
    );
}
