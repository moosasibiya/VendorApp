import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit(): Promise<void> {
    await this.connectWithRetry();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    this.logger.log('Database disconnected');
  }

  private async connectWithRetry(
    retries = 5,
    baseDelayMs = 2000,
    maxDelayMs = 30000,
  ): Promise<void> {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        await this.$connect();
        this.logger.log('Database connected');
        return;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        this.logger.warn(
          `DB connect attempt ${attempt}/${retries} failed: ${message}`,
        );
        if (attempt === retries) throw err;
        await new Promise((r) =>
          setTimeout(r, this.backoffDelayMs(attempt, baseDelayMs, maxDelayMs)),
        );
      }
    }
  }

  // Exponential back-off (base * 2^attempt, capped) with equal jitter: half the
  // capped delay is guaranteed, the other half randomized, so several instances
  // restarting together after a shared DB outage don't all retry in lockstep.
  // With the defaults above: ~1-2s, ~2-4s, ~4-8s, ~8-16s.
  private backoffDelayMs(
    attempt: number,
    baseDelayMs: number,
    maxDelayMs: number,
  ): number {
    const capped = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
    return capped / 2 + Math.random() * (capped / 2);
  }
}
