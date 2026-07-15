import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { RateLimitModule } from './rate-limit/rate-limit.module';
import { PrelaunchModule } from './prelaunch/prelaunch.module';
import { SecurityModule } from './security/security.module';

@Module({
  imports: [PrismaModule, RateLimitModule, SecurityModule, PrelaunchModule],
  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule {}
