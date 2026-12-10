-- AlterTable
ALTER TABLE "CertificationBody" ADD COLUMN     "billingInterval" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "currentPeriodEnd" TIMESTAMP(3),
ADD COLUMN     "planId" TEXT,
ADD COLUMN     "stripeCustomerId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "stripeSubscriptionId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "subStatus" TEXT NOT NULL DEFAULT 'TRIALING',
ADD COLUMN     "trialEndsAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "Plan" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "monthlyPrice" DOUBLE PRECISION NOT NULL,
    "yearlyPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'AUD',
    "trialDays" INTEGER NOT NULL DEFAULT 14,
    "modules" TEXT NOT NULL DEFAULT '',
    "maxStaff" INTEGER NOT NULL DEFAULT 0,
    "maxClients" INTEGER NOT NULL DEFAULT 0,
    "public" BOOLEAN NOT NULL DEFAULT true,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "stripeProductId" TEXT NOT NULL DEFAULT '',
    "stripeMonthlyPriceId" TEXT NOT NULL DEFAULT '',
    "stripeYearlyPriceId" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Plan_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "CertificationBody" ADD CONSTRAINT "CertificationBody_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

