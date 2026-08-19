import {
  pgTable,
  timestamp,
  integer,
  uuid,
  index,
  uniqueIndex,
  check,
  pgPolicy,
} from "drizzle-orm/pg-core";
import { sql, relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { users, currentUserId } from "./auth.ts";
import { organizations } from "./orgs.ts";
import { tastePackages } from "./taste-packages.ts";

const orgMembersTableRef = sql`org_members`;

// ==========================================
// Pinned Taste Packages Table
// ==========================================
export const pinnedTastePackages = pgTable(
  "pinned_taste_packages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tastePackageId: uuid("taste_package_id")
      .references(() => tastePackages.id, {
        onDelete: "cascade",
      })
      .notNull(),
    userId: uuid("user_id").references(() => users.id, {
      onUpdate: "cascade",
      onDelete: "cascade",
    }),
    orgId: uuid("org_id").references(() => organizations.id, {
      onUpdate: "cascade",
      onDelete: "cascade",
    }),
    pinnedAt: timestamp("pinned_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    pinOrder: integer("pin_order").default(0).notNull(),
  },
  (table) => [
    check(
      "pinned_taste_packages_owner_check",
      sql`(user_id IS NOT NULL AND org_id IS NULL) OR (user_id IS NULL AND org_id IS NOT NULL)`,
    ),
    uniqueIndex("pinned_taste_packages_package_user_unique")
      .on(table.tastePackageId, table.userId)
      .where(sql`user_id IS NOT NULL`),
    uniqueIndex("pinned_taste_packages_package_org_unique")
      .on(table.tastePackageId, table.orgId)
      .where(sql`org_id IS NOT NULL`),
    index("pinned_taste_packages_user_idx").on(table.userId),
    index("pinned_taste_packages_org_idx").on(table.orgId),
    index("pinned_taste_packages_package_idx").on(table.tastePackageId),
    pgPolicy("pinned_taste_packages_select_public", {
      for: "select",
      to: ["app_user", "public_user"],
      using: sql`true`,
    }),
    pgPolicy("pinned_taste_packages_insert_own_or_org_admin", {
      for: "insert",
      to: "app_user",
      withCheck: sql`
        (user_id = ${currentUserId} AND org_id IS NULL)
        OR org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
      `,
    }),
    pgPolicy("pinned_taste_packages_delete_own_or_org_admin", {
      for: "delete",
      to: "app_user",
      using: sql`
        (user_id = ${currentUserId} AND org_id IS NULL)
        OR org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
      `,
    }),
    pgPolicy("pinned_taste_packages_update_own_or_org_admin", {
      for: "update",
      to: "app_user",
      using: sql`
        (user_id = ${currentUserId} AND org_id IS NULL)
        OR org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
      `,
    }),
  ],
);

// ==========================================
// Relations
// ==========================================
export const pinnedTastePackagesRelations = relations(pinnedTastePackages, ({ one }) => ({
  tastePackage: one(tastePackages, {
    fields: [pinnedTastePackages.tastePackageId],
    references: [tastePackages.id],
  }),
  user: one(users, {
    fields: [pinnedTastePackages.userId],
    references: [users.id],
  }),
  organization: one(organizations, {
    fields: [pinnedTastePackages.orgId],
    references: [organizations.id],
  }),
}));

// ==========================================
// Zod Schemas
// ==========================================
export const insertPinnedTastePackageSchema = createInsertSchema(pinnedTastePackages);
export const selectPinnedTastePackageSchema = createSelectSchema(pinnedTastePackages);

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type PinnedTastePackage = typeof pinnedTastePackages.$inferSelect;
export type NewPinnedTastePackage = typeof pinnedTastePackages.$inferInsert;

// Backward-compatible alias exports & no-op initializer
export {
  currentUserId as Aw,
  orgMembersTableRef as Pw,
  pinnedTastePackages as Iw,
};
export function eS(): void {}
