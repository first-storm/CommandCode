import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  uuid,
  pgEnum,
  index,
  uniqueIndex,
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
export const tastePackageTypeEnum = pgEnum("taste_package_type", [
  "project",
  "category",
]);
export const tastePackageType = tastePackageTypeEnum;

// ==========================================
// Taste Packages Table
// ==========================================
export const tastePackages = pgTable(
  "taste_packages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    name: text("name").notNull(),
    description: text("description"),
    type: tastePackageTypeEnum("type").default("category").notNull(),
    ownerUserId: uuid("owner_user_id")
      .references(() => users.id)
      .notNull(),
    ownerOrgId: uuid("owner_org_id").references(() => organizations.id),
    license: text("license"),
    isPublic: boolean("is_public").default(false).notNull(),
    downloadCount: integer("download_count").default(0).notNull(),
    starCount: integer("star_count").default(0).notNull(),
  },
  (table) => [
    pgPolicy("taste_packages_select_own_or_org_member_or_admin_or_public", {
      for: "select",
      to: ["app_user", "public_user"],
      using: sql`
        (owner_user_id = ${currentUserId} AND owner_org_id IS NULL)
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
        )
        OR (public.current_user_is_app_admin())
        OR is_public = true
      `,
    }),
    pgPolicy("taste_packages_insert_own_or_org_member", {
      for: "insert",
      to: "app_user",
      withCheck: sql`
        (owner_user_id = ${currentUserId} AND owner_org_id IS NULL)
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
        )
      `,
    }),
    pgPolicy("taste_packages_update_own_or_org_member", {
      for: "update",
      to: "app_user",
      using: sql`
        (owner_user_id = ${currentUserId} AND owner_org_id IS NULL)
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
        )
      `,
    }),
    pgPolicy("taste_packages_delete_own_or_org_member", {
      for: "delete",
      to: "app_user",
      using: sql`
        (owner_user_id = ${currentUserId} AND owner_org_id IS NULL)
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
      `,
    }),
    index("taste_packages_id_idx").on(table.id),
    index("taste_packages_owner_idx").on(table.ownerUserId, table.ownerOrgId),
    uniqueIndex("taste_packages_name_owner_unique").on(
      table.name,
      table.ownerUserId,
      table.ownerOrgId,
    ),
    index("taste_packages_is_public_idx").on(table.isPublic),
  ],
);

// ==========================================
// Relations
// ==========================================
export const tastePackagesRelations = relations(tastePackages, ({ one }) => ({
  ownerUser: one(users, {
    fields: [tastePackages.ownerUserId],
    references: [users.id],
  }),
  ownerOrg: one(organizations, {
    fields: [tastePackages.ownerOrgId],
    references: [organizations.id],
  }),
}));

// ==========================================
// Zod Schemas
// ==========================================
export const insertTastePackageSchema = createInsertSchema(tastePackages);
export const selectTastePackageSchema = createSelectSchema(tastePackages);

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type TastePackage = typeof tastePackages.$inferSelect;
export type NewTastePackage = typeof tastePackages.$inferInsert;

// Backward-compatible alias exports & no-op initializer
export {
  currentUserId as vw,
  orgMembersTableRef as Cw,
  tastePackageTypeEnum as kw,
  tastePackages as Tw,
};
export function Xw(): void {}
