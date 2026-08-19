import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  uuid,
  pgEnum,
  index,
  pgPolicy,
} from "drizzle-orm/pg-core";
import { sql, relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { users, currentUserId } from "./auth.ts";
import { organizations } from "./orgs.ts";

const orgMembersTableRef = sql`org_members`;

// ==========================================
// Enums
// ==========================================
export const subscriptionStatusEnum = pgEnum("SubscriptionStatus", [
  "active",
  "canceled",
  "incomplete",
  "incomplete_expired",
  "past_due",
  "trialing",
  "unpaid",
]);
export const subscriptionStatus = subscriptionStatusEnum;

// ==========================================
// Subscriptions Table
// ==========================================
export const subscriptions = pgTable(
  "subscriptions",
  {
    id: text("id").primaryKey(),
    status: subscriptionStatusEnum("status"),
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
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    priceId: text("price_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    quantity: integer("quantity"),
    cancelAtPeriodEnd: boolean("cancel_at_period_end"),
    currentPeriodStart: timestamp("current_period_start", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    currentPeriodEnd: timestamp("current_period_end", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    endedAt: timestamp("ended_at", {
      withTimezone: true,
    }),
    cancelAt: timestamp("cancel_at", {
      withTimezone: true,
    }),
    canceledAt: timestamp("canceled_at", {
      withTimezone: true,
    }),
  },
  (table) => [
    pgPolicy("subscriptions_select_own_or_org_owner", {
      as: "permissive",
      to: "app_user",
      for: "select",
      using: sql`
        user_id = ${currentUserId}
        OR org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
        OR (public.current_user_is_app_admin())
      `,
    }),
    pgPolicy("subscriptions_insert_own_or_org_owner", {
      as: "permissive",
      to: "app_user",
      for: "insert",
      withCheck: sql`
        user_id = ${currentUserId}
        OR org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner')
        )
      `,
    }),
    pgPolicy("subscriptions_update_own_or_org_owner", {
      as: "permissive",
      to: "app_user",
      for: "update",
      using: sql`
        user_id = ${currentUserId}
        OR org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner')
        )
      `,
    }),
    pgPolicy("subscriptions_delete_own_or_org_owner", {
      as: "permissive",
      to: "app_user",
      for: "delete",
      using: sql`
        user_id = ${currentUserId}
        OR org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner')
        )
      `,
    }),
    index("subscriptions_owner_idx").on(table.userId, table.orgId),
  ],
);

// ==========================================
// Relations
// ==========================================
export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  user: one(users, {
    fields: [subscriptions.userId],
    references: [users.id],
  }),
  organization: one(organizations, {
    fields: [subscriptions.orgId],
    references: [organizations.id],
  }),
}));

// ==========================================
// Zod Schemas
// ==========================================
export const insertSubscriptionSchema = createInsertSchema(subscriptions);
export const selectSubscriptionSchema = createSelectSchema(subscriptions);

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type Subscription = typeof subscriptions.$inferSelect;
export type NewSubscription = typeof subscriptions.$inferInsert;

// Backward-compatible alias exports & no-op initializer
export {
  currentUserId as Nw,
  orgMembersTableRef as Mw,
  subscriptionStatusEnum as Rw,
  subscriptions as $w,
};
export function tS(): void {}
