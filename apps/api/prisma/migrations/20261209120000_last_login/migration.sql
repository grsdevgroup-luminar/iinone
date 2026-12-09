-- Last real sign-in. Session rows are deleted on sign-out, so they cannot answer "when was this person last here".
ALTER TABLE "User" ADD COLUMN "lastLoginAt" TIMESTAMP(3);

UPDATE "User" u SET "lastLoginAt" = s.latest
FROM (SELECT "userId", MAX("createdAt") AS latest FROM "Session" GROUP BY "userId") s
WHERE s."userId" = u."id";
