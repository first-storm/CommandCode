import type { Options } from "postgres";

export interface DatabaseConfig {
  url: string;
  options: Options<Record<string, never>>;
}

export interface DatabaseConfigOptions {
  url?: string;
  max?: number;
  idleTimeout?: number;
  connectTimeout?: number;
  ssl?: boolean | "require" | "allow" | "prefer" | "verify-full" | { rejectUnauthorized?: boolean };
}

/**
 * Resolves the database configuration from environment variables or custom overrides.
 */
export function getDatabaseConfig(overrides: DatabaseConfigOptions = {}): DatabaseConfig {
  const url =
    overrides.url ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    "postgresql://postgres:postgres@localhost:5432/commandcode";

  const isProduction = process.env.NODE_ENV === "production";
  const sslEnv = process.env.DATABASE_SSL;

  let ssl: Options<Record<string, never>>["ssl"] = undefined;
  if (overrides.ssl !== undefined) {
    ssl = overrides.ssl;
  } else if (sslEnv === "true" || sslEnv === "require") {
    ssl = "require";
  } else if (sslEnv === "false") {
    ssl = false;
  } else if (isProduction) {
    ssl = "require";
  } else {
    ssl = false;
  }

  const max =
    overrides.max ??
    (process.env.DATABASE_MAX_CONNECTIONS
      ? parseInt(process.env.DATABASE_MAX_CONNECTIONS, 10)
      : process.env.DB_POOL_MAX
        ? parseInt(process.env.DB_POOL_MAX, 10)
        : 10);

  const idleTimeout =
    overrides.idleTimeout ??
    (process.env.DATABASE_IDLE_TIMEOUT
      ? parseInt(process.env.DATABASE_IDLE_TIMEOUT, 10)
      : 20);

  const connectTimeout =
    overrides.connectTimeout ??
    (process.env.DATABASE_CONNECT_TIMEOUT
      ? parseInt(process.env.DATABASE_CONNECT_TIMEOUT, 10)
      : 30);

  return {
    url,
    options: {
      max,
      idle_timeout: idleTimeout,
      connect_timeout: connectTimeout,
      ssl: ssl ? (typeof ssl === "string" ? ssl : { rejectUnauthorized: false }) : false,
      prepare: false,
    },
  };
}

// Backward-compatible alias export & no-op initializer
export function aS(): void {}
