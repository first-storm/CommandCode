import {
  pgTable,
  timestamp,
  uuid,
  index,
  uniqueIndex,
  pgPolicy,
} from "drizzle-orm/pg-core";
import { sql, relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { users, currentUserId } from "./auth.ts";
import { tastePackages } from "./taste-packages.ts";

// ==========================================
// Taste Package Stars Table
// ==========================================
export const tastePackageStars = pgTable(
  "taste_package_stars",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, {
        onDelete: "cascade",
      })
      .notNull(),
    tastePackageId: uuid("taste_package_id")
      .references(() => tastePackages.id, {
        onDelete: "cascade",
      })
      .notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("taste_package_stars_user_package_unique").on(
      table.userId,
      table.tastePackageId,
    ),
    index("taste_package_stars_taste_package_idx").on(table.tastePackageId),
    index("taste_package_stars_user_idx").on(table.userId),
    pgPolicy("taste_package_stars_select_all", {
      for: "select",
      to: "app_user",
      using: sql`true`,
    }),
    pgPolicy("taste_package_stars_insert_own", {
      for: "insert",
      to: "app_user",
      withCheck: sql`user_id = ${currentUserId}`,
    }),
    pgPolicy("taste_package_stars_delete_own", {
      for: "delete",
      to: "app_user",
      using: sql`user_id = ${currentUserId}`,
    }),
  ],
);

// ==========================================
// Relations
// ==========================================
export const tastePackageStarsRelations = relations(tastePackageStars, ({ one }) => ({
  user: one(users, {
    fields: [tastePackageStars.userId],
    references: [users.id],
  }),
  tastePackage: one(tastePackages, {
    fields: [tastePackageStars.tastePackageId],
    references: [tastePackages.id],
  }),
}));

// ==========================================
// Zod Schemas
// ==========================================
export const insertTastePackageStarSchema = createInsertSchema(tastePackageStars);
export const selectTastePackageStarSchema = createSelectSchema(tastePackageStars);

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type TastePackageStar = typeof tastePackageStars.$inferSelect;
export type NewTastePackageStar = typeof tastePackageStars.$inferInsert;

// Backward-compatible alias exports & no-op initializer
export { currentUserId as _w, tastePackageStars as xw };
export function Zw(): void {}
