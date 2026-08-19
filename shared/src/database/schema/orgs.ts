import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  uuid,
  index,
  pgPolicy,
} from "drizzle-orm/pg-core";
import { sql, relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { users, currentUserId } from "./auth.ts";

// ==========================================
// Organizations Table
// ==========================================
export const organizations = pgTable(
  "orgs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    ownerId: uuid("owner_id")
      .references(() => users.id)
      .notNull(),
    avatarUrl: text("avatar_url"),
    description: text("description"),
    name: text("name"),
    login: text("login").notNull().unique(),
    authId: uuid("auth_id").defaultRandom().notNull().unique(),
    default: boolean("default").default(false).notNull(),
    location: text("location").default(""),
    website: text("website").default(""),
    twitter: text("twitter").default(""),
    followerCount: integer("follower_count").default(0).notNull(),
  },
  (table) => [
    index("orgs_owner_id_idx").on(table.ownerId),
    pgPolicy("orgs_select_members", {
      for: "select",
      to: ["app_user", "public_user"],
      using: sql`true`,
    }),
    pgPolicy("orgs_insert_authenticated", {
      for: "insert",
      to: "app_user",
      withCheck: sql`true`,
    }),
    pgPolicy("orgs_update_owner", {
      for: "update",
      to: "app_user",
      using: sql`owner_id = ${currentUserId}`,
    }),
    pgPolicy("orgs_delete_owner", {
      for: "delete",
      to: "app_user",
      using: sql`owner_id = ${currentUserId}`,
    }),
  ],
);

export const orgs = organizations;

// ==========================================
// Organization Invitations Table
// ==========================================
export const orgInvitations = pgTable(
  "org_invitations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .references(() => organizations.id, {
        onDelete: "cascade",
      })
      .notNull(),
    email: text("email").notNull(),
    role: text("role").default("member").notNull(),
    status: text("status").default("pending").notNull(),
    token: text("token").notNull().unique(),
    invitedBy: uuid("invited_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
    }).notNull(),
  },
  (table) => [
    index("org_invitations_org_id_idx").on(table.orgId),
    index("org_invitations_email_idx").on(table.email),
    index("org_invitations_token_idx").on(table.token),
    pgPolicy("org_invitations_select_member", {
      for: "select",
      to: "app_user",
      using: sql`true`,
    }),
    pgPolicy("org_invitations_insert_admin", {
      for: "insert",
      to: "app_user",
      withCheck: sql`true`,
    }),
    pgPolicy("org_invitations_update_admin", {
      for: "update",
      to: "app_user",
      using: sql`true`,
    }),
    pgPolicy("org_invitations_delete_admin", {
      for: "delete",
      to: "app_user",
      using: sql`true`,
    }),
  ],
);

// ==========================================
// Relations
// ==========================================
export const organizationsRelations = relations(organizations, ({ one, many }) => ({
  owner: one(users, {
    fields: [organizations.ownerId],
    references: [users.id],
  }),
  invitations: many(orgInvitations),
}));

export const orgInvitationsRelations = relations(orgInvitations, ({ one }) => ({
  organization: one(organizations, {
    fields: [orgInvitations.orgId],
    references: [organizations.id],
  }),
  inviter: one(users, {
    fields: [orgInvitations.invitedBy],
    references: [users.id],
  }),
}));

// ==========================================
// Zod Schemas
// ==========================================
export const insertOrganizationSchema = createInsertSchema(organizations);
export const selectOrganizationSchema = createSelectSchema(organizations);

export const insertOrgSchema = insertOrganizationSchema;
export const selectOrgSchema = selectOrganizationSchema;

export const insertOrgInvitationSchema = createInsertSchema(orgInvitations);
export const selectOrgInvitationSchema = createSelectSchema(orgInvitations);

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type Organization = typeof organizations.$inferSelect;
export type NewOrganization = typeof organizations.$inferInsert;

export type Org = Organization;
export type NewOrg = NewOrganization;

export type OrgInvitation = typeof orgInvitations.$inferSelect;
export type NewOrgInvitation = typeof orgInvitations.$inferInsert;

// Backward-compatible alias exports & no-op initializer
export { organizations as df, currentUserId as uf };
export function kf(): void {}
