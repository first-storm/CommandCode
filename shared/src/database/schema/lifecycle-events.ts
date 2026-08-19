import {
  pgTable,
  text,
  timestamp,
  jsonb,
  uuid,
  pgEnum,
  index,
  pgPolicy,
} from "drizzle-orm/pg-core";
import { sql, relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { users } from "./auth.ts";
import { organizations } from "./orgs.ts";

// ==========================================
// Enums
// ==========================================
export const lifecycleEventTypeEnum = pgEnum("LifecycleEventType", [
  "signup_unverified",
  "signup_verified",
  "signup_github",
  "taste_learned",
  "taste_pushed",
  "subscription_exists",
  "subscription_individual_pro",
  "subscription_individual_max",
  "subscription_individual_go",
  "subscription_individual_ultra",
  "subscription_org_pro",
  "subscription_exhausted",
  "subscription_individual_pro_exhausted",
  "subscription_individual_max_exhausted",
  "subscription_individual_go_exhausted",
  "subscription_individual_ultra_exhausted",
  "subscription_org_pro_exhausted",
  "subscription_usage_alert",
  "credits_gift_usage_alert",
  "credits_gift_exhausted",
  "credits_gift_granted",
  "subscription_renewed",
  "subscription_cancelled",
  "subscription_winback",
  "account_inactive_free",
  "account_inactive_customer",
  "cli_session_exists",
  "cli_first_message",
  "cli_installed",
  "cli_updated",
  "org_created",
  "org_member_invited",
  "org_member_removed",
  "api_key_created",
  "api_key_deleted",
]);
export const lifecycleEventType = lifecycleEventTypeEnum;

export const lifecycleEventStatusEnum = pgEnum("LifecycleEventStatus", [
  "pending",
  "processed",
  "skipped",
  "failed",
]);
export const lifecycleEventStatus = lifecycleEventStatusEnum;

// ==========================================
// Lifecycle Events Table
// ==========================================
export const lifecycleEvents = pgTable(
  "lifecycle_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id, {
        onUpdate: "cascade",
        onDelete: "cascade",
      })
      .notNull(),
    orgId: uuid("org_id").references(() => organizations.id, {
      onUpdate: "cascade",
      onDelete: "cascade",
    }),
    eventType: lifecycleEventTypeEnum("event_type").notNull(),
    status: lifecycleEventStatusEnum("status").default("pending").notNull(),
    metadata: jsonb("metadata").default({}).$type<Record<string, unknown>>().notNull(),
    scheduledFor: timestamp("scheduled_for", {
      withTimezone: true,
    }),
    processedAt: timestamp("processed_at", {
      withTimezone: true,
    }),
    idempotencyKey: text("idempotency_key").notNull().unique(),
  },
  (table) => [
    index("lifecycle_events_org_id_idx").on(table.orgId),
    index("lifecycle_events_event_type_created_at_user_id_idx").on(
      table.eventType,
      table.createdAt,
      table.userId,
    ),
    pgPolicy("lifecycle_events_select_admin", {
      as: "permissive",
      to: "app_user",
      for: "select",
      using: sql`(public.current_user_is_app_admin())`,
    }),
    pgPolicy("lifecycle_events_insert_admin", {
      as: "permissive",
      to: "app_user",
      for: "insert",
      withCheck: sql`(public.current_user_is_app_admin())`,
    }),
    pgPolicy("lifecycle_events_update_admin", {
      as: "permissive",
      to: "app_user",
      for: "update",
      using: sql`(public.current_user_is_app_admin())`,
    }),
    pgPolicy("lifecycle_events_delete_admin", {
      as: "permissive",
      to: "app_user",
      for: "delete",
      using: sql`(public.current_user_is_app_admin())`,
    }),
  ],
);

// ==========================================
// Relations
// ==========================================
export const lifecycleEventsRelations = relations(lifecycleEvents, ({ one }) => ({
  user: one(users, {
    fields: [lifecycleEvents.userId],
    references: [users.id],
  }),
  organization: one(organizations, {
    fields: [lifecycleEvents.orgId],
    references: [organizations.id],
  }),
}));

// ==========================================
// Zod Schemas
// ==========================================
export const insertLifecycleEventSchema = createInsertSchema(lifecycleEvents);
export const selectLifecycleEventSchema = createSelectSchema(lifecycleEvents);

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type LifecycleEvent = typeof lifecycleEvents.$inferSelect;
export type NewLifecycleEvent = typeof lifecycleEvents.$inferInsert;

// Backward-compatible alias exports & no-op initializer
export {
  lifecycleEventTypeEnum as mf,
  lifecycleEventStatusEnum as pf,
  lifecycleEvents as gf,
};
export function Tf(): void {}
