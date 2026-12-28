import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { setup } from "./setup.js";
import { SESSION_COOKIE } from "./auth/auth.guard.js";

// One .env at the repo root serves both apps.
try {
  process.loadEnvFile("../../.env");
} catch {}

// Production refuses to start without the address every emailed link is built
// from, and says loudly when mail will be recorded but never delivered.
if (process.env.NODE_ENV === "production") {
  if (!process.env.APP_URL) throw new Error("APP_URL must be set in production: emailed links are built from it.");
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM)
    console.warn("RESEND_API_KEY or EMAIL_FROM is not set: nobody can sign in, because sign-in codes cannot be sent. Other emails are recorded in the outbox.");
}

// rawBody: payment webhooks verify signatures over the exact bytes sent.
const app = setup(await NestFactory.create(AppModule, { rawBody: true }));
app.enableShutdownHooks();

// API docs at /api/docs, dev only: no other deployment should advertise its routes.
if (process.env.NODE_ENV === "development") {
  const { SwaggerModule, DocumentBuilder } = await import("@nestjs/swagger");
  const config = new DocumentBuilder().setTitle("iinone API").addCookieAuth(SESSION_COOKIE).build();
  SwaggerModule.setup("api/docs", app, () => SwaggerModule.createDocument(app, config));
}

await app.listen(process.env.PORT ?? 4000);
