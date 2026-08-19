import {
  pgTable,
  text,
  timestamp,
  boolean,
  jsonb,
  uuid,
  pgEnum,
  index,
  pgPolicy,
} from "drizzle-orm/pg-core";
import { sql, relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { users, currentUserId } from "./auth.ts";
import { organizations } from "./orgs.ts";

const orgMembersTableRef = sql`org_members`;

// ==========================================
// Enums
// ==========================================
export const alertTypeEnum = pgEnum("AlertType", [
  "usage_spike",
  "threshold_warning",
  "threshold_crossed",
  "autocharge_success",
  "autocharge_failed",
  "monthly_limit_warning",
  "monthly_limit_reached",
  "zero_credits",
  "payment_failed",
]);
export const alertType = alertTypeEnum;

export const alertSeverityEnum = pgEnum("AlertSeverity", [
  "info",
  "warning",
  "critical",
]);
export const alertSeverity = alertSeverityEnum;

// ==========================================
// Metadata & Alert Type Definitions
// ==========================================
export const alertMetadataSchema = z.object({
  currentCredits: z.number().optional(),
  avgCredits: z.number().optional(),
  zScore: z.number().optional(),
  multiplier: z.number().optional(),
  threshold: z.number().optional(),
  availableCredits: z.number().optional(),
  chargeAmount: z.number().optional(),
  creditsAdded: z.number().optional(),
  error: z.string().optional(),
  requestCount: z.number().optional(),
  timePeriod: z.string().optional(),
  ownerLogin: z.string().optional(),
});
export type AlertMetadata = z.infer<typeof alertMetadataSchema>;

export const alertNotificationSentSchema = z.object({
  channel: z.enum(["slack", "email"]),
  sentAt: z.string(),
  success: z.boolean(),
  error: z.string().optional(),
});
export type AlertNotificationSent = z.infer<typeof alertNotificationSentSchema>;

// ==========================================
// Billing Alerts Table
// ==========================================
export const billingAlerts = pgTable(
  "billing_alerts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    userId: uuid("user_id").references(() => users.id, {
      onUpdate: "cascade",
      onDelete: "cascade",
    }),
    orgId: uuid("org_id").references(() => organizations.id, {
      onUpdate: "cascade",
      onDelete: "cascade",
    }),
    alertType: alertTypeEnum("alert_type").notNull(),
    severity: alertSeverityEnum("severity").notNull(),
    message: text("message").notNull(),
    metadata: jsonb("metadata").$type<AlertMetadata>(),
    acknowledged: boolean("acknowledged").default(false).notNull(),
    acknowledgedAt: timestamp("acknowledged_at", {
      withTimezone: true,
    }),
    acknowledgedBy: uuid("acknowledged_by").references(() => users.id),
    notificationsSent: jsonb("notifications_sent").$type<
      AlertNotificationSent[] | AlertNotificationSent
    >(),
  },
  (table) => [
    index("billing_alerts_user_id_idx").on(table.userId),
    index("billing_alerts_org_id_idx").on(table.orgId),
    index("billing_alerts_alert_type_idx").on(table.alertType),
    index("billing_alerts_created_at_idx").on(table.createdAt),
    index("billing_alerts_severity_idx").on(table.severity),
    index("billing_alerts_dedupe_idx").on(
      table.userId,
      table.orgId,
      table.alertType,
      table.createdAt,
    ),
    pgPolicy("billing_alerts_select_own_or_org_admin", {
      as: "permissive",
      to: "app_user",
      for: "select",
      using: sql`
        user_id = ${currentUserId}
        OR org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
        OR (public.current_user_is_app_admin())
      `,
    }),
    pgPolicy("billing_alerts_insert_system", {
      as: "permissive",
      to: "app_user",
      for: "insert",
      withCheck: sql`
        (public.current_user_is_app_admin())
      `,
    }),
    pgPolicy("billing_alerts_update_own_or_admin", {
      as: "permissive",
      to: "app_user",
      for: "update",
      using: sql`
        user_id = ${currentUserId}
        OR org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
        OR (public.current_user_is_app_admin())
      `,
    }),
    pgPolicy("billing_alerts_delete_admin", {
      as: "permissive",
      to: "app_user",
      for: "delete",
      using: sql`
        (public.current_user_is_app_admin())
      `,
    }),
  ],
);

// ==========================================
// Relations
// ==========================================
export const billingAlertsRelations = relations(billingAlerts, ({ one }) => ({
  user: one(users, {
    fields: [billingAlerts.userId],
    references: [users.id],
  }),
  organization: one(organizations, {
    fields: [billingAlerts.orgId],
    references: [organizations.id],
  }),
  acknowledger: one(users, {
    fields: [billingAlerts.acknowledgedBy],
    references: [users.id],
  }),
}));

// ==========================================
// Zod Schemas
// ==========================================
export const insertBillingAlertSchema = createInsertSchema(billingAlerts);
export const selectBillingAlertSchema = createSelectSchema(billingAlerts);

export const insertBillingAlertsSchema = insertBillingAlertSchema;
export const selectBillingAlertsSchema = selectBillingAlertSchema;

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type BillingAlert = typeof billingAlerts.$inferSelect;
export type NewBillingAlert = typeof billingAlerts.$inferInsert;

// Backward-compatible alias exports & no-op initializer
export {
  currentUserId as yw,
  orgMembersTableRef as ww,
  alertTypeEnum as Sw,
  alertSeverityEnum as bw,
  billingAlerts as Ew,
};
export function Jw(): void {}
