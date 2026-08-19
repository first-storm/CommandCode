import {
  pgTable,
  timestamp,
  numeric,
  uuid,
  date,
  index,
  pgPolicy,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";

// ==========================================
// Free Credits Audit Table
// ==========================================
export const freeCreditsAudit = pgTable(
  "free_credits_audit",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    date: date("date").notNull().unique(),
    totalCreditsGiven: numeric("total_credits_given").notNull(),
    syncedAt: timestamp("synced_at", {
      withTimezone: true,
    }).notNull(),
  },
  (table) => [
    index("free_credits_audit_date_idx").on(table.date),
    pgPolicy("free_credits_audit_select_admin", {
      as: "permissive",
      to: "app_user",
      for: "select",
      using: sql`(public.current_user_is_app_admin())`,
    }),
    pgPolicy("free_credits_audit_insert_admin", {
      as: "permissive",
      to: "app_user",
      for: "insert",
      withCheck: sql`(public.current_user_is_app_admin())`,
    }),
    pgPolicy("free_credits_audit_update_admin", {
      as: "permissive",
      to: "app_user",
      for: "update",
      using: sql`(public.current_user_is_app_admin())`,
    }),
    pgPolicy("free_credits_audit_delete_admin", {
      as: "permissive",
      to: "app_user",
      for: "delete",
      using: sql`(public.current_user_is_app_admin())`,
    }),
  ],
);

// ==========================================
// Zod Schemas
// ==========================================
export const insertFreeCreditsAuditSchema = createInsertSchema(freeCreditsAudit);
export const selectFreeCreditsAuditSchema = createSelectSchema(freeCreditsAudit);

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type FreeCreditsAudit = typeof freeCreditsAudit.$inferSelect;
export type NewFreeCreditsAudit = typeof freeCreditsAudit.$inferInsert;

// Backward-compatible alias exports & no-op initializer
export { freeCreditsAudit as Lw };
export function nS(): void {}
