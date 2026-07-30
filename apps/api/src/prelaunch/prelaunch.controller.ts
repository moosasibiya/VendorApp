import { Body, Controller, Get, Post, Req, Res } from '@nestjs/common';
import type { Response } from 'express';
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
  async getStats(@Res({ passthrough: true }) response: Response) {
    const data = await this.prelaunchService.getStats();
    // The web client always fetches this with cache: "no-store", so this
    // header's only consumer is a CDN/reverse proxy placed in front of the
    // API (if one exists) — actual DB-hit protection is the service's own
    // in-process TTL cache above, which applies regardless of client headers.
    response.setHeader('Cache-Control', 'public, max-age=10');
    return { data };
  }
}
