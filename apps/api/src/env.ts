import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

let loaded = false;

export function loadEnvironment(): void {
  if (loaded) {
    return;
  }

  const candidates = [
    resolve(process.cwd(), 'apps/api/.env'),
    resolve(process.cwd(), '.env'),
    resolve(__dirname, '../.env'),
    resolve(__dirname, '../../.env'),
  ];

  for (const envPath of uniquePaths(candidates)) {
    if (!existsSync(envPath)) {
      continue;
    }
    loadEnvFile(envPath);
  }

  applyCompatibilityAliases();
  loaded = true;
}

function uniquePaths(paths: string[]): string[] {
  return Array.from(new Set(paths));
}

function loadEnvFile(envPath: string): void {
  const raw = readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const separator = trimmed.indexOf('=');
    if (separator <= 0) {
      continue;
    }

    const key = trimmed.slice(0, separator).trim();
    if (!key || process.env[key] !== undefined) {
      continue;
    }

    let value = trimmed.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

function applyCompatibilityAliases(): void {
  if (!process.env.DIRECT_URL && process.env.DATABASE_URL) {
    process.env.DIRECT_URL = process.env.DATABASE_URL;
  }
}
