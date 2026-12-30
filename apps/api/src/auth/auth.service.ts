import { randomUUID } from "node:crypto";
import { BadRequestException, Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import type { Response } from "express";
import { cleanCode, CODE_ATTEMPTS, hashCode, mintCode, mintToken, tokenExpiry, verifyCode } from "@iinone/core/auth";
import { BOOTSTRAP_STAGES, BOOTSTRAP_TEMPLATES } from "@iinone/core/bootstrap";
import { founderRoles } from "@iinone/core/settings-access";
import { renderCodeEmail, renderInviteEmail } from "@iinone/core/email-render";
import { issuerOf } from "@iinone/core/issuer";
import { appUrl } from "@iinone/core/routes";
import { EmailService } from "../email/email.service.js";
import { BillingService } from "../billing/billing.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { isOperator, refuseOperatorEmail, SESSION_COOKIE } from "./auth.guard.js";

/**
 * The front door: accounts, sessions and emailed sign-in codes. No passwords.
 *
 * Everything here runs before there is a tenant, so it reads through the
 * unscoped client and looks people up by the one globally unique thing they
 * have — their email. The moment a body is known, work moves to `scoped()`.
 */

export const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

/** The web app's top-level routes: a body at one of these would never be reached at /<slug>. */
export const RESERVED_SLUGS = new Set(
  "api activity appointments audits cases clients cycles findings forms invoices pipeline register reviews schedule settings work competence payouts forgot login set-password signup platform portal pay book pricing plans billing".split(" "),
);

export const setSessionCookie = (res: Response, token: string, expires: Date) =>
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    expires,
  });

export const homeFor = (roles: string) => (roles.includes("CLIENT") ? "/portal" : "/work");

export type SignupInput = {
  bodyName: string;
  name: string;
  email: string;
  slug?: string;
  country?: string;
  /** Picked on the pricing page. Unknown or private: the default plan. */
  planId?: string;
  currency?: string;
  /** Certification roles the founder performs. Absent: every staff role. */
  roles?: string[];
};

export type CodePurpose = "LOGIN" | "SIGNUP";
const PLATFORM = { name: "iinone", footer: "" };
const BAD_CODE = "That code is wrong or has expired. Check it, or ask for a new one.";

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly billing: BillingService,
  ) {}

  /** `support`: an operator signing in as this person, which is not this person's own visit. */
  async startSession(res: Response, userId: string, support = false) {
    const { token, hash } = mintToken();
    const expires = tokenExpiry("SESSION");
    await this.prisma.session.create({ data: { tokenHash: hash, userId, expiresAt: expires } });
    if (!support) await this.prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });
    setSessionCookie(res, token, expires);
  }

  /** The code only works together with `challenge`, which stays in the browser that asked. */
  private async issueCode(challenge: string, email: string, purpose: CodePurpose, from: { name: string; footer: string }) {
    const code = mintCode();
    await this.prisma.loginCode.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    await this.prisma.loginCode.create({
      data: { id: challenge, email, purpose, codeHash: await hashCode(code), expiresAt: tokenExpiry("CODE") },
    });
    return this.deliverCode(email, code, from);
  }

  /** The only place the code itself exists after it is minted. */
  async deliverCode(email: string, code: string, from: { name: string; footer: string }) {
    // With no transport at all in development, the terminal stands in for an inbox.
    if (process.env.NODE_ENV === "development" && !process.env.RESEND_API_KEY && !process.env.SMTP_HOST?.trim()) {
      this.logger.warn(`Sign-in code for ${email}: ${code}`);
      return true;
    }
    return this.email.sendUnrecorded(email, from.name, renderCodeEmail(code, from));
  }

  /**
   * Always answers with a challenge, at once: neither the reply nor its timing
   * may say whether the address has an account.
   */
  requestLoginCode(email: string) {
    const challenge = randomUUID();
    void this.sendLoginCode(email, challenge).catch((e) => this.logger.error(`Sign-in code failed: ${e}`));
    return { challenge };
  }

  private async sendLoginCode(email: string, challenge: string) {
    if (isOperator(email)) return this.issueCode(challenge, email, "LOGIN", PLATFORM);
    const user = await this.prisma.user.findUnique({ where: { email }, include: { body: true } });
    if (!user) return;
    return this.issueCode(challenge, email, "LOGIN", issuerOf(user.body));
  }

  /** Spends the code, or throws. Every failure reads the same. */
  async redeemCode(challenge: string, email: string, purpose: CodePurpose, typed: string) {
    const now = new Date();
    const live = { id: challenge, email, purpose, usedAt: null, expiresAt: { gt: now } };
    // The guess is counted before it is checked, so parallel guesses cannot exceed the limit.
    const { count } = await this.prisma.loginCode.updateMany({
      where: { ...live, attempts: { lt: CODE_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    if (!count) {
      // As slow as a real check, or the reply time would say whether the address has an account.
      await hashCode(cleanCode(typed));
      throw new UnauthorizedException(BAD_CODE);
    }
    const row = await this.prisma.loginCode.findUnique({ where: { id: challenge } });
    if (!row || !(await verifyCode(cleanCode(typed), row.codeHash))) throw new UnauthorizedException(BAD_CODE);
    const spent = await this.prisma.loginCode.updateMany({ where: live, data: { usedAt: now } });
    if (!spent.count) throw new UnauthorizedException(BAD_CODE);
  }

  async requestSignupCode(email: string) {
    const challenge = randomUUID();
    if (!(await this.issueCode(challenge, email, "SIGNUP", PLATFORM)))
      throw new ServiceUnavailableException("We could not email your code. Try again in a few minutes.");
    return { challenge };
  }

  async signup(input: SignupInput, challenge: string, code: string) {
    const { email } = await this.checkBody(input);
    await this.redeemCode(challenge, email, "SIGNUP", code);
    return this.createBody(input);
  }

  /** Run before a code is sent, so nobody proves their email only to learn the web address is taken. */
  async checkBody(input: SignupInput) {
    const bodyName = input.bodyName.trim();
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const slug = slugify(input.slug?.trim() || bodyName);

    if (!bodyName || !name || !email.includes("@"))
      throw new BadRequestException("The certification body's name, your name and an email address are required.");
    if (!slug) throw new BadRequestException("Choose a web address using letters and numbers.");
    if (RESERVED_SLUGS.has(slug)) throw new BadRequestException("That web address is reserved. Choose another.");
    if (await this.prisma.user.findUnique({ where: { email } }))
      throw new BadRequestException("That email already has an account. Sign in instead.");
    refuseOperatorEmail(email);
    if (await this.prisma.certificationBody.findUnique({ where: { slug } }))
      throw new BadRequestException("That web address is taken. Choose another.");

    return { bodyName, name, email, slug };
  }

  /** A new body with its founder. `createdBy` is the operator, when the platform console made it. */
  async createBody(input: SignupInput, createdBy = "") {
    const { bodyName, name, email, slug } = await this.checkBody(input);
    return this.prisma.$transaction(async (tx) => {
      const body = await tx.certificationBody.create({
        data: {
          slug,
          tradingName: bodyName,
          legalName: bodyName,
          country: input.country?.trim() || "Australia",
          timeZone: "Australia/Sydney",
          baseCurrency: input.currency?.trim() || "AUD",
          ...(await this.billing.startingPlan(input.planId)),
        },
      });
      // Administrator plus the certification roles the founder declared.
      const user = await tx.user.create({
        data: { bodyId: body.id, name, email, roles: founderRoles(input.roles).join(",") },
      });
      await tx.pipelineStage.createMany({ data: BOOTSTRAP_STAGES.map((s) => ({ ...s, bodyId: body.id })) });
      for (const t of BOOTSTRAP_TEMPLATES) await tx.formTemplate.create({ data: { ...t, bodyId: body.id } });
      await tx.auditLog.create({
        data: {
          bodyId: body.id,
          actorId: createdBy ? null : user.id,
          action: "Certification body created",
          detail: [bodyName, createdBy && `by ${createdBy}`].filter(Boolean).join(" — "),
        },
      });
      return user;
    });
  }

  /** Tells someone their account exists. The link is only the sign-in page: the emailed code is the proof. */
  async sendInvite(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, include: { body: true } });
    const issuer = issuerOf(user.body);
    await this.email.send(user.bodyId, {
      to: user.email,
      kind: "AUTH",
      message: renderInviteEmail(
        { recipientName: user.name, issuerName: issuer.name, issuerFooter: issuer.footer },
        user.email,
        `${appUrl()}/login`,
      ),
    });
  }
}
