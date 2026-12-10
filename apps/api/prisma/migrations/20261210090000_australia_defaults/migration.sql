-- Australia is the main market: new rows default to AUD and Sydney time. Existing rows are untouched.
ALTER TABLE "Organization" ALTER COLUMN "baseCurrency" SET DEFAULT 'AUD';
ALTER TABLE "Proposal" ALTER COLUMN "currency" SET DEFAULT 'AUD';
ALTER TABLE "Invoice" ALTER COLUMN "currency" SET DEFAULT 'AUD';
ALTER TABLE "CertificationBody" ALTER COLUMN "baseCurrency" SET DEFAULT 'AUD';
ALTER TABLE "CertificationBody" ALTER COLUMN "timeZone" SET DEFAULT 'Australia/Sydney';
