import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, Res } from "@nestjs/common";
import { IsArray, IsOptional, IsString } from "class-validator";
import type { Response } from "express";
import { CurrentActor, PlatformOnly, type Actor } from "../auth/auth.guard.js";
import { PlatformService, type BodyPatch } from "./platform.service.js";

class SuspendDto {
  @IsString() reason!: string;
}

class CreateBodyDto {
  @IsString() bodyName!: string;
  @IsString() name!: string;
  @IsString() email!: string;
  @IsOptional() @IsString() slug?: string;
  @IsOptional() @IsString() country?: string;
  @IsOptional() @IsString() currency?: string;
}

class UpdateBodyDto implements BodyPatch {
  @IsOptional() @IsString() tradingName?: string;
  @IsOptional() @IsString() legalName?: string;
  @IsOptional() @IsString() email?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsString() website?: string;
  @IsOptional() @IsString() country?: string;
  @IsOptional() @IsString() timeZone?: string;
  @IsOptional() @IsString() baseCurrency?: string;
  @IsOptional() @IsString() address?: string;
}

class RolesDto {
  @IsArray() @IsString({ each: true }) roles!: string[];
}

@PlatformOnly()
@Controller("platform")
export class PlatformController {
  constructor(private readonly platform: PlatformService) {}

  @Get("overview")
  overview() {
    return this.platform.overview();
  }

  @Get("bodies")
  bodies(@Query("q") q?: string) {
    return this.platform.bodies(q);
  }

  @Get("pulse")
  pulse() {
    return this.platform.pulse();
  }

  @Post("bodies")
  create(@Body() dto: CreateBodyDto, @CurrentActor() a: Actor) {
    return this.platform.createBody(dto, a);
  }

  @Patch("bodies/:id")
  @HttpCode(204)
  update(@Param("id") id: string, @Body() dto: UpdateBodyDto, @CurrentActor() a: Actor) {
    return this.platform.updateBody(id, dto, a);
  }

  @Get("audit")
  audit(@Query("q") q?: string, @Query("body") body?: string, @Query("platform") platform?: string) {
    return this.platform.audit({ q, body, platform: platform === "1" });
  }

  @Get("sessions")
  sessions() {
    return this.platform.sessions();
  }

  @Delete("sessions/:id")
  @HttpCode(204)
  revoke(@Param("id") id: string, @CurrentActor() a: Actor) {
    return this.platform.revokeSession(id, a);
  }

  @Get("emails")
  emails(@Query("status") status?: string) {
    return this.platform.emails(status || undefined);
  }

  @Patch("users/:id/roles")
  @HttpCode(204)
  roles(@Param("id") id: string, @Body() dto: RolesDto, @CurrentActor() a: Actor) {
    return this.platform.setRoles(id, dto.roles, a);
  }

  @Get("bodies/:id")
  body(@Param("id") id: string) {
    return this.platform.body(id);
  }

  @Post("bodies/:id/suspend")
  @HttpCode(204)
  suspend(@Param("id") id: string, @Body() dto: SuspendDto, @CurrentActor() a: Actor) {
    return this.platform.suspend(id, dto.reason, a);
  }

  @Post("bodies/:id/reactivate")
  @HttpCode(204)
  reactivate(@Param("id") id: string, @CurrentActor() a: Actor) {
    return this.platform.reactivate(id, a);
  }

  @Get("users")
  users(@Query("q") q?: string, @Query("status") status?: string) {
    return this.platform.users(q, status === "invited");
  }

  @Post("users/:id/invite")
  invite(@Param("id") id: string, @CurrentActor() a: Actor) {
    return this.platform.resendInvite(id, a);
  }

  @Post("users/:id/sign-out")
  signOut(@Param("id") id: string, @CurrentActor() a: Actor) {
    return this.platform.signOut(id, a);
  }

  @Post("users/:id/impersonate")
  @HttpCode(200)
  impersonate(@Param("id") id: string, @CurrentActor() a: Actor, @Res({ passthrough: true }) res: Response) {
    return this.platform.impersonate(id, a, res);
  }
}
