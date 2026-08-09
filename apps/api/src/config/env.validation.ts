import { plainToInstance } from 'class-transformer';
import { IsEnum, IsOptional, IsString, validateSync } from 'class-validator';

enum NodeEnv {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

class EnvironmentVariables {
  @IsOptional()
  @IsEnum(NodeEnv)
  NODE_ENV: NodeEnv = NodeEnv.Development;

  // Database — loaded by Prisma directly; must be present
  @IsString()
  DATABASE_URL!: string;

  @IsOptional()
  @IsString()
  RESEND_API_KEY?: string;

  @IsOptional()
  @IsString()
  EMAIL_FROM?: string;

  @IsOptional()
  @IsString()
  WEB_ORIGIN?: string;

  // PORT is handled at runtime with a default fallback — skip class-validator for it
  PORT?: string;

  @IsOptional()
  @IsString()
  UPSTASH_REDIS_REST_URL?: string;

  @IsOptional()
  @IsString()
  UPSTASH_REDIS_REST_TOKEN?: string;
}

// Always required in every environment
const REQUIRED_ENV_VARS: (keyof NodeJS.ProcessEnv)[] = ['DATABASE_URL'];

// Required in production — missing any of these at startup is a misconfiguration,
// not a runtime error to be swallowed silently.
const REQUIRED_IN_PRODUCTION: (keyof NodeJS.ProcessEnv)[] = [
  'WEB_ORIGIN', // invite links and email redirects point here
  'RESEND_API_KEY', // transactional email
  'EMAIL_FROM', // sender address
  // Without these, RateLimitService silently falls back to a process-local
  // in-memory limiter — the only defense on the one public write endpoint
  // (POST /prelaunch/insiders) — which doesn't hold up under horizontal
  // scaling. Deployment topology isn't pinned down yet, so this is enforced
  // unconditionally rather than assumed safe.
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
];

export function validateEnv(): void {
  const missing = REQUIRED_ENV_VARS.filter((key) => {
    const val = process.env[key]?.trim();
    return !val;
  });

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
        `Copy apps/api/.env.example to apps/api/.env and fill in the values.`,
    );
  }

  if (process.env.NODE_ENV === 'production') {
    const missingProd = REQUIRED_IN_PRODUCTION.filter((key) => {
      const val = process.env[key]?.trim();
      return !val;
    });

    if (missingProd.length > 0) {
      throw new Error(
        `Missing required production environment variables: ${missingProd.join(', ')}\n` +
          `These must be set before starting the server in production.\n` +
          `See apps/api/.env.example for descriptions.`,
      );
    }
  }

  const validated = plainToInstance(EnvironmentVariables, process.env, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    const messages = errors.flatMap((e) => Object.values(e.constraints ?? {}));
    throw new Error(`Environment validation failed:\n${messages.join('\n')}`);
  }
}
