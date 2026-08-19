import {
  pgTable,
  text,
  timestamp,
  uuid,
  index,
  pgPolicy,
} from "drizzle-orm/pg-core";
import { sql, relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { users, currentUserId } from "./auth.ts";
import { organizations } from "./orgs.ts";

const orgMembersTableRef = sql`org_members`;

// ==========================================
// API Keys Table
// ==========================================
export const apiKeys = pgTable(
  "keys",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    name: text("name").notNull(),
    key: text("key").notNull().unique(),
    ownerUserId: uuid("owner_user_id")
      .references(() => users.id, {
        onUpdate: "cascade",
        onDelete: "cascade",
      })
      .notNull(),
    ownerOrgId: uuid("owner_org_id").references(() => organizations.id, {
      onUpdate: "cascade",
      onDelete: "cascade",
    }),
    description: text("description").default("").notNull(),
  },
  (table) => [
    index("keys_key_idx").on(table.key),
    pgPolicy("keys_select_own_or_org_admin", {
      for: "select",
      to: "app_user",
      using: sql`
        owner_user_id = ${currentUserId}
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
        OR (public.current_user_is_app_admin())
      `,
    }),
    pgPolicy("keys_insert_own_or_org_admin", {
      for: "insert",
      to: "app_user",
      withCheck: sql`
        (owner_user_id = ${currentUserId} AND owner_org_id IS NULL)
        OR (
          owner_user_id = ${currentUserId}
          AND owner_org_id IN (
            SELECT org_id FROM ${orgMembersTableRef}
            WHERE user_id = ${currentUserId}
          )
        )
      `,
    }),
    pgPolicy("keys_update_own_or_org_admin", {
      for: "update",
      to: "app_user",
      using: sql`
        owner_user_id = ${currentUserId}
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
      `,
    }),
    pgPolicy("keys_delete_own_or_org_admin", {
      for: "delete",
      to: "app_user",
      using: sql`
        owner_user_id = ${currentUserId}
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
      `,
    }),
  ],
);

export const keys = apiKeys;

// ==========================================
// Relations
// ==========================================
export const apiKeysRelations = relations(apiKeys, ({ one }) => ({
  ownerUser: one(users, {
    fields: [apiKeys.ownerUserId],
    references: [users.id],
  }),
  ownerOrg: one(organizations, {
    fields: [apiKeys.ownerOrgId],
    references: [organizations.id],
  }),
}));

export const keysRelations = apiKeysRelations;

// ==========================================
// Zod Schemas
// ==========================================
export const insertApiKeySchema = createInsertSchema(apiKeys);
export const selectApiKeySchema = createSelectSchema(apiKeys);

export const insertKeySchema = insertApiKeySchema;
export const selectKeySchema = selectApiKeySchema;

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type ApiKey = typeof apiKeys.$inferSelect;
export type NewApiKey = typeof apiKeys.$inferInsert;

export type Key = ApiKey;
export type NewKey = NewApiKey;

// Backward-compatible alias exports & no-op initializer
export { apiKeys as sw, currentUserId as rw, orgMembersTableRef as ow };
export function Kw(): void {}
