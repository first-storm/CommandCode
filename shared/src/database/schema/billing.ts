import {
  pgTable,
  text,
  timestamp,
  boolean,
  numeric,
  jsonb,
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
export const usageStatusEnum = pgEnum("UsageStatus", [
  "in_progress",
  "completed",
  "failed",
  "pending",
]);
export const usageStatus = usageStatusEnum;

export const usageTypeEnum = pgEnum("UsageType", ["api", "oauth"]);
export const usageType = usageTypeEnum;

export const usageModeEnum = pgEnum("UsageMode", [
  "agent",
  "learning",
  "custom-agent",
  "custom-agent-create",
  "title-gen",
  "tool-desc",
  "compact",
  "api",
]);
export const usageMode = usageModeEnum;

export const creditTypeEnum = pgEnum("CreditType", [
  "free",
  "oauth",
  "monthly",
  "purchased",
]);
export const creditType = creditTypeEnum;

export const planTypeEnum = pgEnum("PlanType", [
  "team",
  "individual",
  "enterprise",
]);
export const planType = planTypeEnum;

export const invoiceTypeEnum = pgEnum("InvoiceType", [
  "admin_grant",
  "signup_credits",
  "purchased_credits",
  "subscription_credits",
]);
export const invoiceType = invoiceTypeEnum;

// ==========================================
// Invoices / Billing Table
// ==========================================
export const invoices = pgTable(
  "billing",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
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
    amount: numeric("amount").notNull(),
    credits: numeric("credits").notNull(),
    currency: text("currency").notNull().default("usd"),
    invoiceId: text("invoice_id"),
    invoiceUrl: text("invoice_url"),
    invoiceType: invoiceTypeEnum("invoice_type")
      .notNull()
      .default("signup_credits"),
    autoCharged: boolean("auto_charged").notNull().default(false),
  },
  (table) => [
    index("billing_owner_user_id_created_at_idx").on(
      table.ownerUserId,
      table.createdAt,
    ),
    index("billing_owner_org_id_created_at_idx").on(
      table.ownerOrgId,
      table.createdAt,
    ),
    pgPolicy("billing_select_own_or_org_admin", {
      as: "permissive",
      to: "app_user",
      for: "select",
      using: sql`
        owner_user_id = ${currentUserId}
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
        OR (public.current_user_is_app_admin())
      `,
    }),
    pgPolicy("billing_insert_own_or_org_admin", {
      as: "permissive",
      to: "app_user",
      for: "insert",
      withCheck: sql`
        owner_user_id = ${currentUserId}
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
      `,
    }),
    pgPolicy("billing_update_own_or_org_admin", {
      as: "permissive",
      to: "app_user",
      for: "update",
      using: sql`
        owner_user_id = ${currentUserId}
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
      `,
    }),
    pgPolicy("billing_delete_own_or_org_admin", {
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

export const billing = invoices;
export const creditGrants = invoices;

// ==========================================
// Billing Usage Table
// ==========================================
export const billingUsage = pgTable(
  "usage",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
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
    tokensIn: numeric("tokens_in").default("0").notNull(),
    tokensOut: numeric("tokens_out").default("0").notNull(),
    tokensTotal: numeric("tokens_total").default("0").notNull(),
    creditsTotal: numeric("credits_total").default("0").notNull(),
    durationTotal: numeric("duration_total").default("0").notNull(),
    threadId: uuid("thread_id"),
    messageInId: uuid("message_in_id"),
    messageOutId: uuid("message_out_id"),
    status: usageStatusEnum("status").default("in_progress").notNull(),
    message: text("message").default("null"),
    meta: jsonb("meta").default({}).$type<Record<string, unknown>>().notNull(),
    type: usageTypeEnum("type").default("api").notNull(),
    mode: usageModeEnum("mode"),
    creditType: creditTypeEnum("credit_type").default("free").notNull(),
    planType: planTypeEnum("plan_type").default("individual").notNull(),
    consumedFreeCredits: numeric("consumed_free_credits")
      .default("0")
      .notNull(),
    consumedMonthlyCredits: numeric("consumed_monthly_credits")
      .default("0")
      .notNull(),
    consumedPurchasedCredits: numeric("consumed_purchased_credits")
      .default("0")
      .notNull(),
  },
  (table) => [
    index("usage_owner_user_id_created_at_idx").on(
      table.ownerUserId,
      table.createdAt,
    ),
    index("usage_owner_org_id_created_at_idx").on(
      table.ownerOrgId,
      table.createdAt,
    ),
    pgPolicy("usage_select_own_or_org_member", {
      as: "permissive",
      to: "app_user",
      for: "select",
      using: sql`
        owner_user_id = ${currentUserId}
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin', 'member')
        )
        OR (public.current_user_is_app_admin())
      `,
    }),
    pgPolicy("usage_insert_own_or_org_member", {
      as: "permissive",
      to: "app_user",
      for: "insert",
      withCheck: sql`
        owner_user_id = ${currentUserId}
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin', 'member')
        )
      `,
    }),
    pgPolicy("usage_update_own_or_org_member", {
      as: "permissive",
      to: "app_user",
      for: "update",
      using: sql`
        owner_user_id = ${currentUserId}
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin', 'member')
        )
      `,
    }),
    pgPolicy("usage_delete_own_or_org_member", {
      as: "permissive",
      to: "app_user",
      for: "delete",
      using: sql`
        owner_user_id = ${currentUserId}
        OR owner_org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin', 'member')
        )
      `,
    }),
  ],
);

export const usage = billingUsage;

// ==========================================
// Customers Table
// ==========================================
export const customers = pgTable(
  "customers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id, {
        onUpdate: "cascade",
        onDelete: "cascade",
      })
      .notNull(),
    orgId: uuid("org_id").references(() => organizations.id, {
      onUpdate: "cascade",
      onDelete: "cascade",
    }),
    stripeCustomerId: text("stripe_customer_id"),
    availableCredits: numeric("available_credits").default("0").notNull(),
    autoCharge: boolean("auto_charge").notNull().default(false),
    creditThreshold: numeric("credit_threshold").notNull().default("0"),
    monthlyCreditThreshold: numeric("monthly_credit_threshold")
      .notNull()
      .default("0"),
    rechargeAmount: numeric("recharge_amount").notNull().default("0"),
  },
  (table) => [
    index("customers_user_id_idx").on(table.userId),
    index("customers_org_id_idx").on(table.orgId),
    pgPolicy("customers_select_own_or_org_admin", {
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
    pgPolicy("customers_insert_own_or_org_admin", {
      as: "permissive",
      to: "app_user",
      for: "insert",
      withCheck: sql`
        user_id = ${currentUserId}
        OR org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
      `,
    }),
    pgPolicy("customers_update_own_or_org_admin", {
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
      `,
    }),
    pgPolicy("customers_delete_own_or_org_admin", {
      as: "permissive",
      to: "app_user",
      for: "delete",
      using: sql`
        user_id = ${currentUserId}
        OR org_id IN (
          SELECT org_id FROM ${orgMembersTableRef}
          WHERE user_id = ${currentUserId}
          AND role IN ('owner', 'admin')
        )
      `,
    }),
  ],
);

export const paymentMethods = customers;

// ==========================================
// Relations
// ==========================================
export const invoicesRelations = relations(invoices, ({ one }) => ({
  ownerUser: one(users, {
    fields: [invoices.ownerUserId],
    references: [users.id],
  }),
  ownerOrg: one(organizations, {
    fields: [invoices.ownerOrgId],
    references: [organizations.id],
  }),
}));

export const billingRelations = invoicesRelations;
export const creditGrantsRelations = invoicesRelations;

export const billingUsageRelations = relations(billingUsage, ({ one }) => ({
  ownerUser: one(users, {
    fields: [billingUsage.ownerUserId],
    references: [users.id],
  }),
  ownerOrg: one(organizations, {
    fields: [billingUsage.ownerOrgId],
    references: [organizations.id],
  }),
}));

export const usageRelations = billingUsageRelations;

export const customersRelations = relations(customers, ({ one }) => ({
  user: one(users, {
    fields: [customers.userId],
    references: [users.id],
  }),
  organization: one(organizations, {
    fields: [customers.orgId],
    references: [organizations.id],
  }),
}));

export const paymentMethodsRelations = customersRelations;

// ==========================================
// Zod Schemas
// ==========================================
export const insertInvoiceSchema = createInsertSchema(invoices);
export const selectInvoiceSchema = createSelectSchema(invoices);

export const insertBillingSchema = insertInvoiceSchema;
export const selectBillingSchema = selectInvoiceSchema;

export const insertCreditGrantSchema = insertInvoiceSchema;
export const selectCreditGrantSchema = selectInvoiceSchema;

export const insertBillingUsageSchema = createInsertSchema(billingUsage);
export const selectBillingUsageSchema = createSelectSchema(billingUsage);

export const insertUsageSchema = insertBillingUsageSchema;
export const selectUsageSchema = selectBillingUsageSchema;

export const insertCustomerSchema = createInsertSchema(customers);
export const selectCustomerSchema = createSelectSchema(customers);

export const insertPaymentMethodSchema = insertCustomerSchema;
export const selectPaymentMethodSchema = selectCustomerSchema;

// ==========================================
// Inferred TypeScript Types
// ==========================================
export type Invoice = typeof invoices.$inferSelect;
export type NewInvoice = typeof invoices.$inferInsert;

export type Billing = Invoice;
export type NewBilling = NewInvoice;

export type CreditGrant = Invoice;
export type NewCreditGrant = NewInvoice;

export type BillingUsage = typeof billingUsage.$inferSelect;
export type NewBillingUsage = typeof billingUsage.$inferInsert;

export type Usage = BillingUsage;
export type NewUsage = NewBillingUsage;

export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;

export type PaymentMethod = Customer;
export type NewPaymentMethod = NewCustomer;

// Backward-compatible alias exports & no-op initializer
export {
  currentUserId as iw,
  orgMembersTableRef as aw,
  usageStatusEnum as lw,
  usageTypeEnum as cw,
  usageModeEnum as uw,
  creditTypeEnum as dw,
  planTypeEnum as mw,
  invoiceTypeEnum as pw,
  invoices as gw,
  billingUsage as hw,
  customers as fw,
};
export function Yw(): void {}
