import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.ts";
import { getDatabaseConfig, type DatabaseConfig, type DatabaseConfigOptions } from "./config/database.ts";

export type Database = PostgresJsDatabase<typeof schema>;

let clientInstance: postgres.Sql | null = null;
let dbInstance: Database | null = null;

/**
 * Returns the underlying Postgres connection client instance (singleton).
 */
export function getClient(options?: DatabaseConfigOptions): postgres.Sql {
  if (!clientInstance) {
    const config = getDatabaseConfig(options);
    clientInstance = postgres(config.url, config.options);
  }
  return clientInstance;
}

/**
 * Returns the Drizzle ORM database instance configured with the application schema (singleton).
 */
export function getDb(options?: DatabaseConfigOptions): Database {
  if (!dbInstance) {
    const client = getClient(options);
    dbInstance = drizzle(client, { schema });
  }
  return dbInstance;
}

/**
 * Closes the database client connection and resets instances.
 */
export async function closeDb(): Promise<void> {
  if (clientInstance) {
    await clientInstance.end();
    clientInstance = null;
    dbInstance = null;
  }
}

// Re-exports
export * from "./schema/index.ts";
export * from "./config/database.ts";

// Backward-compatible alias export & no-op initializer
export function lS(): void {}
