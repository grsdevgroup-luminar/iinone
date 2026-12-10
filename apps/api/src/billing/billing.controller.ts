import { Body, Controller, Get, Headers, HttpCode, Param, Patch, Post, Req, Res, type RawBodyRequest } from "@nestjs/common";
import { IsArray, IsBoolean, IsIn, IsNumber, IsOptional, IsString, ValidateIf } from "class-validator";
import type { Request, Response } from "express";
import { BillingOpen, CurrentActor, PlatformOnly, Public, type Actor } from "../auth/auth.guard.js";
import { BillingService, type Interval, type PlanInput } from "./billing.service.js";

class PlanDto implements PlanInput {
  @IsString() name!: string;
  @IsOptional() @IsString() description?: string;
  @IsNumber() monthlyPrice!: number;
  @IsOptional() @IsNumber() yearlyPrice?: number;
  @IsOptional() @IsString() currency?: string;
  @IsOptional() @IsNumber() trialDays?: number;
  @IsOptional() @IsArray() @IsString({ each: true }) modules?: string[];
  @IsOptional() @IsNumber() maxStaff?: number;
  @IsOptional() @IsNumber() maxClients?: number;
  @IsOptional() @IsBoolean() public?: boolean;
  @IsOptional() @IsBoolean() archived?: boolean;
  @IsOptional() @IsBoolean() featured?: boolean;
  @IsOptional() @IsNumber() sortOrder?: number;
}

class CheckoutDto {
  @IsString() planId!: string;
  @IsIn(["month", "year"]) interval!: Interval;
}

class SubscriptionDto {
  @IsOptional() @ValidateIf((o) => o.planId !== null) @IsString() planId?: string | null;
  @IsOptional() @IsString() subStatus?: string;
  @IsOptional() @ValidateIf((o) => o.trialEndsAt !== null) @IsString() trialEndsAt?: string | null;
}

/** The pricing page. No session: anyone shopping for a plan can see them. */
@Public()
@Controller()
export class PublicPlansController {
  constructor(private readonly billing: BillingService) {}

  @Get("plans")
  plans() {
    return this.billing.publicPlans();
  }

  /** Its own path and secret, apart from invoice payments' webhooks/:provider. */
  @Post("billing/webhook")
  async webhook(@Req() req: RawBodyRequest<Request>, @Headers("stripe-signature") sig: string | undefined, @Res() res: Response) {
    const [status, text] = await this.billing.webhook(req.rawBody?.toString("utf8") ?? "", sig ?? null);
    res.status(status).type("text/plain").send(text);
  }
}

/** The body's own subscription. Open while read-only: paying is the way out. */
@BillingOpen()
@Controller("billing")
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Get("subscription")
  subscription(@CurrentActor() a: Actor) {
    return this.billing.subscription(a);
  }

  @Post("checkout")
  @HttpCode(200)
  checkout(@CurrentActor() a: Actor, @Body() dto: CheckoutDto) {
    return this.billing.checkout(a, dto.planId, dto.interval);
  }

  @Post("portal")
  @HttpCode(200)
  portal(@CurrentActor() a: Actor) {
    return this.billing.portal(a);
  }
}

@PlatformOnly()
@Controller("platform")
export class PlatformPlansController {
  constructor(private readonly billing: BillingService) {}

  @Get("plans")
  plans() {
    return this.billing.plans();
  }

  @Post("plans")
  create(@Body() dto: PlanDto) {
    return this.billing.createPlan(dto);
  }

  @Patch("plans/:id")
  @HttpCode(204)
  update(@Param("id") id: string, @Body() dto: PlanDto) {
    return this.billing.updatePlan(id, dto);
  }

  @Patch("bodies/:id/subscription")
  @HttpCode(204)
  setSubscription(@Param("id") id: string, @Body() dto: SubscriptionDto, @CurrentActor() a: Actor) {
    return this.billing.setSubscription(id, dto, a);
  }
}
