import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { CreateInsiderDto } from './dto/create-insider.dto';
import { PrelaunchService } from './prelaunch.service';

type RequestWithMeta = {
  ip?: string;
  headers: {
    'user-agent'?: string;
  };
};

@Controller('prelaunch')
export class PrelaunchController {
  constructor(private readonly prelaunchService: PrelaunchService) {}

  @Post('insiders')
  async createInsider(
    @Body() input: CreateInsiderDto,
    @Req() req: RequestWithMeta,
  ) {
    const insider = await this.prelaunchService.createInsider(input, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return {
      data: insider,
      message: insider.duplicate
        ? 'You are already in the VendrStudio Insider Programme.'
        : 'You joined the VendrStudio Insider Programme.',
    };
  }

  @Get('stats')
  async getStats() {
    return { data: await this.prelaunchService.getStats() };
  }
}
