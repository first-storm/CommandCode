import {
  pgTable,
  text,
  timestamp,
  integer,
  jsonb,
  uuid,
  pgEnum,
  index,
  uniqueIndex,
  pgPolicy,
} from "drizzle-orm/pg-core";
import { sql, relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { users } from "./auth.ts";

// ==========================================
// Enums
// ==========================================
export const deviceFingerprintSource = pgEnum("device_fingerprint_source", [
  "signup",
  "api_key_create",
  "checkout",
  "session",
]);
export const deviceFingerprintSourceEnum = deviceFingerprintSource;

// ==========================================
// Device Fingerprints Table
// ==========================================
export const deviceFingerprints = pgTable(
  "device_fingerprints",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, {
        onUpdate: "cascade",
        onDelete: "cascade",
      })
      .notNull(),
    thumbmark: text("thumbmark").notNull(),
    components: jsonb("components").default({}).$type<Record<string, unknown>>().notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    firstSource: deviceFingerprintSource("first_source").notNull(),
    lastSource: deviceFingerprintSource("last_source").notNull(),
    seenCount: integer("seen_count").default(1).notNull(),
    firstSeenAt: timestamp("first_seen_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    lastSeenAt: timestamp("last_seen_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("device_fingerprints_user_thumbmark_idx").on(
      table.userId,
      table.thumbmark,
    ),
    index("device_fingerprints_thumbmark_idx").on(table.thumbmark),
    index("device_fingerprints_user_id_idx").on(table.userId),
    pgPolicy("device_fingerprints_select_admin", {
      as: "permissive",
      to: "app_user",
      for: "select",
      using: sql`(public.current_user_is_app_admin())`,
    }),
    pgPolicy("device_fingerprints_insert_admin", {
      as: "permissive",
      to: "app_user",
      for: "insert",
      withCheck: sql`(public.current_user_is_app_admin())`,
    }),
    pgPolicy("device_fingerprints_update_admin", {
      as: "permissive",
      to: "app_user",
      for: "update",
      using: sql`(public.current_user_is_app_admin())`,
    }),
    pgPolicy("device_fingerprints_delete_admin", {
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
export const deviceFingerprintsRelations = relations(deviceFingerprints, ({ one }) => ({
  user: one(users, {
    fields: [deviceFingerprints.userId],
    references: [users.id],
  }),
}));

// ==========================================
// Zod Schemas
// ==========================================
export const insertDeviceFingerprintSchema = createInsertSchema(deviceFingerprints);
export const selectDeviceFingerprintSchema = createSelectSchema(deviceFingerprints);

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type DeviceFingerprint = typeof deviceFingerprints.$inferSelect;
export type NewDeviceFingerprint = typeof deviceFingerprints.$inferInsert;

// Backward-compatible alias exports & no-op initializer
export { deviceFingerprints as zw, deviceFingerprintSource as Bw };
export function sS(): void {}
