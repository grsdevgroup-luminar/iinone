import { ArgumentsHost, Catch, ConflictException, INestApplication, NotFoundException, ValidationPipe } from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";
import cookieParser from "cookie-parser";
import { Prisma } from "./generated/prisma/client.js";

/**
 * A row that is missing — or belongs to another tenant, which the scoped client
 * makes look the same — is a 404, not a 500. A unique index refusing a write
 * that lost a race (two signups, one email) is a 409: the web app tells the
 * person to refresh and try again.
 */
const PRISMA_HTTP: Record<string, () => Error> = {
  P2025: () => new NotFoundException(),
  P2002: () => new ConflictException("That already exists. Refresh the page and try again."),
};

@Catch(Prisma.PrismaClientKnownRequestError)
class PrismaErrorFilter extends BaseExceptionFilter {
  catch(e: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    super.catch(PRISMA_HTTP[e.code]?.() ?? e, host);
  }
}

/** Shared by main.ts and the e2e tests, so tests run the real pipeline. */
export function setup(app: INestApplication) {
  // Reached only through the web app's /api rewrite, so no CORS: one origin, first-party cookie.
  app.setGlobalPrefix("api");
  app.use(cookieParser());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new PrismaErrorFilter(app.getHttpAdapter()));
  return app;
}
