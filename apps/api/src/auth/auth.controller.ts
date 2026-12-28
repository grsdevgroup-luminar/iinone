import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from "@nestjs/common";
import { IsArray, IsISO4217CurrencyCode, IsOptional, IsString, MaxLength } from "class-validator";
import type { Request, Response } from "express";
import { hashToken } from "@iinone/core/auth";
import { PrismaService } from "../prisma/prisma.service.js";
import { ClientsAllowed, CurrentActor, OperatorAllowed, operatorSession, PlanExempt, Public, SESSION_COOKIE, type Actor } from "./auth.guard.js";
import { AuthService, homeFor, RESERVED_SLUGS, setSessionCookie, slugify } from "./auth.service.js";

class CodeDto {
  // Any stored address must be able to sign in; login trims and compares.
  @IsString() @MaxLength(320) email!: string;
}

class LoginDto extends CodeDto {
  @IsString() @MaxLength(64) challenge!: string;
  @IsString() @MaxLength(32) code!: string;
}

class SignupCodeDto {
  @IsString() bodyName!: string;
  @IsString() name!: string;
  @IsString() @MaxLength(320) email!: string;
  @IsOptional() @IsString() slug?: string;
  @IsOptional() @IsString() country?: string;
  @IsOptional() @IsISO4217CurrencyCode() currency?: string;
  @IsOptional() @IsString() planId?: string;
  /** Certification roles the founder performs; Administrator is implied. */
  @IsOptional() @IsArray() @IsString({ each: true }) roles?: string[];
}

class SignupDto extends SignupCodeDto {
  @IsString() @MaxLength(64) challenge!: string;
  @IsString() @MaxLength(32) code!: string;
}

class DevLoginDto {
  @IsString() userId!: string;
}

/** Refused flat outside development, so these routes cannot exist in a build. */
const devOnly = () => {
  if (process.env.NODE_ENV !== "development") throw new NotFoundException();
};

/** The sign-in-as switcher: development, or a deployed dev instance that sets ENABLE_DEV_LOGIN=true. Never on a real tenant's box. */
const devLoginOnly = () => {
  if (process.env.NODE_ENV !== "development" && process.env.ENABLE_DEV_LOGIN !== "true") throw new NotFoundException();
};

/**
 * At most `limit` hits per key per window, then 429 until it passes. Keyed by
 * email, not IP: every request reaches us from the Next server's address.
 * ponytail: per-process memory; move to the database or Redis when running
 * more than one API instance.
 */
function limiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return {
    blocked(key: string) {
      const now = Date.now();
      const recent = (hits.get(key) ?? []).filter((t) => t > now - windowMs);
      hits.set(key, recent);
      // Bounded memory without wiping live lockouts: only keys whose last hit is stale go.
      if (hits.size > 50_000) for (const [k, ts] of hits) if (!ts.some((t) => t > now - windowMs)) hits.delete(k);
      return recent.length >= limit;
    },
    hit: (key: string) => hits.set(key, [...(hits.get(key) ?? []), Date.now()]),
    clear: (key: string) => hits.delete(key),
  };
}
/** Five guesses a code and ten codes an hour: fifty tries at a million, per address. */
const loginMails = limiter(10, 60 * 60_000);
const signupMails = limiter(10, 60 * 60_000);
const countCode = (mails: ReturnType<typeof limiter>, email: string) => {
  // Counted for unknown addresses too, so a 429 says nothing about who has an account.
  if (mails.blocked(email))
    throw new HttpException("Too many codes requested. Wait an hour and try again.", HttpStatus.TOO_MANY_REQUESTS);
  mails.hit(email);
};
const normal = (email: string) => email.trim().toLowerCase();

@Controller("auth")
export class AuthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  @Public()
  @Post("code")
  @HttpCode(200)
  code(@Body() dto: CodeDto) {
    const email = normal(dto.email);
    countCode(loginMails, email);
    return this.auth.requestLoginCode(email);
  }

  @Public()
  @Post("login")
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const email = normal(dto.email);
    await this.auth.redeemCode(dto.challenge, email, "LOGIN", dto.code);
    loginMails.clear(email);
    const op = operatorSession(email);
    if (op) {
      setSessionCookie(res, op.token, op.expires);
      return { home: "/platform" };
    }
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { body: { select: { suspendedAt: true } } },
    });
    if (!user) throw new UnauthorizedException("This account no longer exists.");
    // Said only after the code checks out, so it reveals nothing to a guesser.
    if (user.body.suspendedAt)
      throw new UnauthorizedException("This account is suspended. Contact support to restore access.");
    await this.auth.startSession(res, user.id);
    return { home: homeFor(user.roles) };
  }

  @Public()
  @Post("signup/code")
  @HttpCode(200)
  async signupCode(@Body() dto: SignupCodeDto) {
    const { email } = await this.auth.checkBody(dto);
    countCode(signupMails, email);
    return this.auth.requestSignupCode(email);
  }

  @Public()
  @Post("signup")
  async signup(@Body() dto: SignupDto, @Res({ passthrough: true }) res: Response) {
    const user = await this.auth.signup(dto, dto.challenge, dto.code);
    await this.auth.startSession(res, user.id);
    return { home: "/work" };
  }

  /** Signup asks as the person types. Slugs are public addresses, so saying one is taken leaks nothing. */
  @Public()
  @Get("slug/:slug")
  async slugAvailable(@Param("slug") raw: string) {
    const slug = slugify(raw);
    const taken =
      !slug ||
      RESERVED_SLUGS.has(slug) ||
      !!(await this.prisma.certificationBody.findUnique({ where: { slug }, select: { id: true } }));
    return { slug, available: !taken };
  }

  @Public()
  @Post("logout")
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token: string | undefined = req.cookies?.[SESSION_COOKIE];
    if (token) await this.prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
    res.clearCookie(SESSION_COOKIE, { path: "/" });
  }

  @ClientsAllowed()
  @OperatorAllowed()
  @PlanExempt()
  @Get("me")
  me(@CurrentActor() actor: Actor) {
    return actor;
  }

  @Public()
  @Get("dev/users")
  devUsers() {
    devLoginOnly();
    return this.prisma.user.findMany({
      orderBy: [{ body: { slug: "asc" } }, { name: "asc" }],
      select: { id: true, name: true, roles: true, body: { select: { slug: true } } },
    });
  }

  /** Wipes the database back to the demo seed, which clears every session too. */
  @Public()
  @Post("dev/reset")
  @HttpCode(204)
  async devReset() {
    devOnly();
    const { runSeed } = await import("../seed/seed.js");
    await runSeed();
  }

  @Public()
  @Post("dev/login")
  @HttpCode(200)
  async devLogin(@Body() dto: DevLoginDto, @Res({ passthrough: true }) res: Response) {
    devLoginOnly();
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: dto.userId } });
    await this.auth.startSession(res, user.id);
    return { home: homeFor(user.roles) };
  }
}
