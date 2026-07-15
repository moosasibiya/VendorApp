import { Controller, Get, Res } from '@nestjs/common';
import { randomBytes } from 'crypto';
import type { CookieOptions, Response } from 'express';

@Controller('auth')
export class CsrfController {
  @Get('csrf')
  csrf(@Res({ passthrough: true }) response: Response): { csrfToken: string } {
    const csrfToken = randomBytes(32).toString('hex');
    response.cookie(getCsrfCookieName(), csrfToken, getCsrfCookieOptions());
    return { csrfToken };
  }
}

export function getCsrfCookieName(): string {
  return process.env.CSRF_COOKIE_NAME?.trim() || 'vendrman_csrf';
}

export function getCsrfCookieOptions(): CookieOptions {
  const sameSiteRaw = (
    process.env.CSRF_COOKIE_SAME_SITE ?? 'lax'
  ).toLowerCase();
  const sameSite: CookieOptions['sameSite'] =
    sameSiteRaw === 'strict' || sameSiteRaw === 'none' ? sameSiteRaw : 'lax';
  const secureRaw = process.env.CSRF_COOKIE_SECURE;
  const secure =
    secureRaw === undefined
      ? process.env.NODE_ENV === 'production'
      : secureRaw === 'true';
  const domain = process.env.CSRF_COOKIE_DOMAIN?.trim();

  return {
    sameSite,
    secure,
    path: '/',
    httpOnly: false,
    ...(domain ? { domain } : {}),
  };
}
