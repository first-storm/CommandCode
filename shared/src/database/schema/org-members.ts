import {
  pgTable,
  timestamp,
  uuid,
  pgEnum,
  index,
  pgPolicy,
} from "drizzle-orm/pg-core";
import { sql, relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { users, currentUserId } from "./auth.ts";
import { organizations } from "./orgs.ts";

// ==========================================
// Enums
// ==========================================
export const orgRoles = pgEnum("org_roles", ["owner", "admin", "member"]);
export const orgRoleEnum = orgRoles;

// ==========================================
// Organization Members Table
// ==========================================
export const orgMembers = pgTable(
  "org_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    orgId: uuid("org_id")
      .references(() => organizations.id, {
        onUpdate: "cascade",
        onDelete: "cascade",
      })
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id, {
        onUpdate: "cascade",
        onDelete: "cascade",
      })
      .notNull(),
    role: orgRoles("role").default("member").notNull(),
  },
  (table) => [
    index("org_members_user_id_org_id_role_idx").on(
      table.userId,
      table.orgId,
      table.role,
    ),
    index("org_members_org_id_idx").on(table.orgId),
    index("org_members_user_id_idx").on(table.userId),
    pgPolicy("org_members_select_all", {
      for: "select",
      to: "app_user",
      using: sql`is_org_member(org_id, ${currentUserId})`,
    }),
    pgPolicy("org_members_insert_owner", {
      for: "insert",
      to: "app_user",
      withCheck: sql`is_org_owner(org_id, ${currentUserId})`,
    }),
    pgPolicy("org_members_update_owner_admin", {
      for: "update",
      to: "app_user",
      using: sql`is_org_admin_or_owner(org_id, ${currentUserId})`,
    }),
    pgPolicy("org_members_delete_owner", {
      for: "delete",
      to: "app_user",
      using: sql`is_org_owner(org_id, ${currentUserId})`,
    }),
    pgPolicy("org_members_delete_self", {
      for: "delete",
      to: "app_user",
      using: sql`user_id = ${currentUserId}`,
    }),
  ],
);

// ==========================================
// Relations
// ==========================================
export const orgMembersRelations = relations(orgMembers, ({ one }) => ({
  organization: one(organizations, {
    fields: [orgMembers.orgId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [orgMembers.userId],
    references: [users.id],
  }),
}));

// ==========================================
// Zod Schemas
// ==========================================
export const insertOrgMemberSchema = createInsertSchema(orgMembers);
export const selectOrgMemberSchema = createSelectSchema(orgMembers);

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type OrgMember = typeof orgMembers.$inferSelect;
export type NewOrgMember = typeof orgMembers.$inferInsert;

// Backward-compatible alias exports & no-op initializer
export { orgRoles as ew, orgMembers as nw, currentUserId as tw };
export function Qw(): void {}
