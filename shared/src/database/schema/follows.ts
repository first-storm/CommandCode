import {
  pgTable,
  timestamp,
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

// ==========================================
// Follows Table
// ==========================================
export const follows = pgTable(
  "follows",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    followerId: uuid("follower_id")
      .references(() => users.id, {
        onUpdate: "cascade",
        onDelete: "cascade",
      })
      .notNull(),
    followedUserId: uuid("followed_user_id").references(() => users.id, {
      onUpdate: "cascade",
      onDelete: "cascade",
    }),
    followedOrgId: uuid("followed_org_id").references(() => organizations.id, {
      onUpdate: "cascade",
      onDelete: "cascade",
    }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    check(
      "follows_exactly_one_target",
      sql`(followed_user_id IS NOT NULL AND followed_org_id IS NULL) OR (followed_user_id IS NULL AND followed_org_id IS NOT NULL)`,
    ),
    check(
      "follows_no_self_follow",
      sql`follower_id != followed_user_id OR followed_user_id IS NULL`,
    ),
    uniqueIndex("follows_user_unique")
      .on(table.followerId, table.followedUserId)
      .where(sql`followed_user_id IS NOT NULL`),
    uniqueIndex("follows_org_unique")
      .on(table.followerId, table.followedOrgId)
      .where(sql`followed_org_id IS NOT NULL`),
    index("follows_follower_idx").on(table.followerId),
    index("follows_followed_user_idx").on(table.followedUserId),
    index("follows_followed_org_idx").on(table.followedOrgId),
    pgPolicy("follows_select_all", {
      for: "select",
      to: "app_user",
      using: sql`true`,
    }),
    pgPolicy("follows_insert_own", {
      for: "insert",
      to: "app_user",
      withCheck: sql`follower_id = ${currentUserId}`,
    }),
    pgPolicy("follows_delete_own", {
      for: "delete",
      to: "app_user",
      using: sql`follower_id = ${currentUserId}`,
    }),
    pgPolicy("follows_select_public", {
      for: "select",
      to: "public_user",
      using: sql`true`,
    }),
  ],
);

// ==========================================
// Relations
// ==========================================
export const followsRelations = relations(follows, ({ one }) => ({
  follower: one(users, {
    fields: [follows.followerId],
    references: [users.id],
  }),
  followedUser: one(users, {
    fields: [follows.followedUserId],
    references: [users.id],
  }),
  followedOrg: one(organizations, {
    fields: [follows.followedOrgId],
    references: [organizations.id],
  }),
}));

// ==========================================
// Zod Schemas
// ==========================================
export const insertFollowSchema = createInsertSchema(follows);
export const selectFollowSchema = createSelectSchema(follows);

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type Follow = typeof follows.$inferSelect;
export type NewFollow = typeof follows.$inferInsert;

// Backward-compatible alias exports & no-op initializer
export { follows as Ow, currentUserId as Dw };
export function rS(): void {}
