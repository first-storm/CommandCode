import {
  pgTable,
  text,
  timestamp,
  numeric,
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
export const sandboxSessionStatusEnum = pgEnum("SandboxSessionStatus", [
  "pending",
  "setting_up",
  "cloning",
  "running",
  "completed",
  "failed",
  "cancelled",
  "timed_out",
]);
export const sandboxSessionStatus = sandboxSessionStatusEnum;

// ==========================================
// Sandbox Sessions Table
// ==========================================
export const sandboxSessions = pgTable(
  "sandbox_sessions",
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
    doId: text("do_id"),
    status: sandboxSessionStatusEnum("status").default("pending").notNull(),
    repoUrl: text("repo_url").notNull(),
    branch: text("branch").notNull(),
    prompt: text("prompt").notNull(),
    sandboxId: text("sandbox_id"),
    snapshotVersion: text("snapshot_version"),
    sandboxCpu: numeric("sandbox_cpu"),
    sandboxMemoryGib: numeric("sandbox_memory_gib"),
    sandboxDiskGib: numeric("sandbox_disk_gib"),
    sandboxReadyAt: timestamp("sandbox_ready_at", {
      withTimezone: true,
    }),
    startedAt: timestamp("started_at", {
      withTimezone: true,
    }),
    completedAt: timestamp("completed_at", {
      withTimezone: true,
    }),
    error: text("error"),
  },
  (table) => [
    index("sandbox_sessions_owner_idx").on(table.ownerUserId, table.ownerOrgId),
    index("sandbox_sessions_status_idx").on(table.status),
    index("sandbox_sessions_repo_idx").on(table.repoUrl),
    pgPolicy("sandbox_sessions_select_own_or_org_member", {
      as: "permissive",
      to: "app_user",
      for: "select",
      using: sql`
        owner_user_id = ${currentUserId}
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
        )
        OR (public.current_user_is_app_admin())
      `,
    }),
    pgPolicy("sandbox_sessions_insert_own_or_org_member", {
      as: "permissive",
      to: "app_user",
      for: "insert",
      withCheck: sql`
        owner_user_id = ${currentUserId}
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
        )
      `,
    }),
    pgPolicy("sandbox_sessions_update_own_or_org_member", {
      as: "permissive",
      to: "app_user",
      for: "update",
      using: sql`
        owner_user_id = ${currentUserId}
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
        )
      `,
    }),
    pgPolicy("sandbox_sessions_delete_own_or_org_admin", {
      as: "permissive",
      to: "app_user",
      for: "delete",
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

// ==========================================
// Relations
// ==========================================
export const sandboxSessionsRelations = relations(sandboxSessions, ({ one }) => ({
  ownerUser: one(users, {
    fields: [sandboxSessions.ownerUserId],
    references: [users.id],
  }),
  ownerOrg: one(organizations, {
    fields: [sandboxSessions.ownerOrgId],
    references: [organizations.id],
  }),
}));

// ==========================================
// Zod Schemas
// ==========================================
export const insertSandboxSessionSchema = createInsertSchema(sandboxSessions);
export const selectSandboxSessionSchema = createSelectSchema(sandboxSessions);

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type SandboxSession = typeof sandboxSessions.$inferSelect;
export type NewSandboxSession = typeof sandboxSessions.$inferInsert;

// Backward-compatible alias exports & no-op initializer
export {
  currentUserId as Fw,
  orgMembersTableRef as Uw,
  sandboxSessionStatusEnum as jw,
  sandboxSessions as qw,
};
export function oS(): void {}
