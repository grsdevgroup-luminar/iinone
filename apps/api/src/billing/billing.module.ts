import { Global, Module } from "@nestjs/common";
import { BillingController, PlatformPlansController, PublicPlansController } from "./billing.controller.js";
import { BillingService } from "./billing.service.js";

/** Global: signup and the console both start a body on a plan. */
@Global()
@Module({
  controllers: [PublicPlansController, BillingController, PlatformPlansController],
  providers: [BillingService],
  exports: [BillingService],
})
export class BillingModule {}
