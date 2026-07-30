import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  // Liveness: is the process itself up? No dependency checks — if this ever
  // depended on the database, a DB outage would make the host think the API
  // process is dead and restart it in a loop instead of just marking it
  // not-ready, which wouldn't bring the database back any faster.
  @Get('live')
  live() {
    return {
      ok: true,
      service: 'vendorapp-api',
      timestamp: new Date().toISOString(),
    };
  }

  // Readiness: can this instance actually serve signup traffic right now?
  // Kept at the original `/health` path (not `/health/ready`) since that's
  // what's already documented and smoke-tested (PRELAUNCH_RELEASE_CHECKLIST.md,
  // deploy platform health-check config) — changing the path would silently
  // break both without a corresponding platform config change to go with it.
  @Get()
  async health() {
    const timestamp = new Date().toISOString();

    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException('Database unreachable');
    }

    return {
      ok: true,
      service: 'vendorapp-api',
      timestamp,
      database: 'connected',
    };
  }
}
