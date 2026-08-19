import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  uuid,
  date,
  bigint,
  index,
  pgPolicy,
} from "drizzle-orm/pg-core";
import { sql, relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { v4 as uuidv4 } from "uuid";

export const currentUserId = sql<string>`(SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid)`;

// ==========================================
// Users Table
// ==========================================
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    image: text("image"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    userName: text("user_name").notNull().unique(),
    termsAcceptedAt: date("terms_accepted_at").defaultNow(),
    bio: text("bio").default(""),
    role: text("role").default("user").notNull(),
    banned: boolean("banned").default(false),
    banReason: text("ban_reason"),
    banExpires: timestamp("ban_expires"),
    info: text("info").default(""),
    authId: uuid("auth_id")
      .$defaultFn(() => uuidv4())
      .notNull()
      .unique(),
    location: text("location").default(""),
    website: text("website").default(""),
    twitter: text("twitter").default(""),
    company: text("company").default(""),
    followerCount: integer("follower_count").default(0).notNull(),
    followingCount: integer("following_count").default(0).notNull(),
    metadata: jsonb("metadata").default({}).$type<Record<string, unknown>>(),
  },
  (table) => [
    pgPolicy("users_select_own", {
      for: "select",
      to: "app_user",
      using: sql`id = ${currentUserId}`,
    }),
    pgPolicy("users_update_own", {
      for: "update",
      to: "app_user",
      using: sql`id = ${currentUserId}`,
    }),
    pgPolicy("users_select_public", {
      for: "select",
      to: "public_user",
      using: sql`true`,
    }),
    index("users_created_at_idx").on(table.createdAt),
  ],
);

// ==========================================
// Sessions Table
// ==========================================
export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),
    impersonatedBy: uuid("impersonated_by").references(() => users.id, {
      onDelete: "set null",
    }),
  },
  (table) => [
    index("sessions_user_id_expires_at_idx").on(table.userId, table.expiresAt),
    pgPolicy("sessions_select_own", {
      for: "select",
      to: "app_user",
      using: sql`user_id = ${currentUserId}`,
    }),
    pgPolicy("sessions_insert_own", {
      for: "insert",
      to: "app_user",
      withCheck: sql`user_id = ${currentUserId}`,
    }),
    pgPolicy("sessions_delete_own", {
      for: "delete",
      to: "app_user",
      using: sql`user_id = ${currentUserId}`,
    }),
    pgPolicy("sessions_update_own", {
      for: "update",
      to: "app_user",
      using: sql`user_id = ${currentUserId}`,
    }),
  ],
);

// ==========================================
// Accounts Table
// ==========================================
export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("accounts_user_id_idx").on(table.userId),
    pgPolicy("accounts_select_own", {
      for: "select",
      to: "app_user",
      using: sql`user_id = ${currentUserId}`,
    }),
    pgPolicy("accounts_insert_own", {
      for: "insert",
      to: "app_user",
      withCheck: sql`user_id = ${currentUserId}`,
    }),
    pgPolicy("accounts_update_own", {
      for: "update",
      to: "app_user",
      using: sql`user_id = ${currentUserId}`,
    }),
    pgPolicy("accounts_delete_own", {
      for: "delete",
      to: "app_user",
      using: sql`user_id = ${currentUserId}`,
    }),
  ],
);

// ==========================================
// Verifications Table
// ==========================================
export const verifications = pgTable(
  "verifications",
  {
    id: uuid("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  () => [
    pgPolicy("verifications_insert_public", {
      for: "insert",
      to: "app_user",
      withCheck: sql`true`,
    }),
    pgPolicy("verifications_select_public", {
      for: "select",
      to: "app_user",
      using: sql`EXISTS (
        SELECT 1 FROM users
        WHERE id = ${currentUserId}
        AND right(identifier, length(email) + 1) = '-' || email
      )`,
    }),
    pgPolicy("verifications_delete_expired", {
      for: "delete",
      to: "app_user",
      using: sql`expires_at < NOW()`,
    }),
  ],
);

// ==========================================
// Rate Limits Table
// ==========================================
export const rateLimits = pgTable(
  "rate_limits",
  {
    id: text("id").primaryKey(),
    key: text("key"),
    count: integer("count"),
    lastRequest: bigint("last_request", {
      mode: "number",
    }),
  },
  (table) => [
    index("rate_limits_key_idx").on(table.key),
    index("rate_limits_last_request_idx").on(table.lastRequest),
  ],
);

// ==========================================
// Relations
// ==========================================
export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  accounts: many(accounts),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
  impersonator: one(users, {
    fields: [sessions.impersonatedBy],
    references: [users.id],
  }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));

// ==========================================
// Zod Schemas
// ==========================================
export const insertUserSchema = createInsertSchema(users);
export const selectUserSchema = createSelectSchema(users);

export const insertSessionSchema = createInsertSchema(sessions);
export const selectSessionSchema = createSelectSchema(sessions);

export const insertAccountSchema = createInsertSchema(accounts);
export const selectAccountSchema = createSelectSchema(accounts);

export const insertVerificationSchema = createInsertSchema(verifications);
export const selectVerificationSchema = createSelectSchema(verifications);

export const insertRateLimitSchema = createInsertSchema(rateLimits);
export const selectRateLimitSchema = createSelectSchema(rateLimits);

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;

export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;

export type Verification = typeof verifications.$inferSelect;
export type NewVerification = typeof verifications.$inferInsert;

export type RateLimit = typeof rateLimits.$inferSelect;
export type NewRateLimit = typeof rateLimits.$inferInsert;

// Backward-compatible alias exports & no-op initializer
export { users as cf, currentUserId as lf };
export function Cf(): void {}
