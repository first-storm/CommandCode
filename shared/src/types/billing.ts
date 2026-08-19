import { z } from "zod";

// Subscription status definitions
export const subscriptionStatusSchema = z.enum([
  "active",
  "canceled",
  "incomplete",
  "incomplete_expired",
  "past_due",
  "trialing",
  "unpaid",
]);
export type SubscriptionStatus = z.infer<typeof subscriptionStatusSchema>;

// Invoice & Grant type definitions
export const invoiceTypeSchema = z.enum([
  "admin_grant",
  "signup_credits",
  "purchased_credits",
  "subscription_credits",
]);
export type InvoiceType = z.infer<typeof invoiceTypeSchema>;

// Usage mode definitions
export const billingUsageModeSchema = z.enum([
  "agent",
  "learning",
  "custom-agent",
  "custom-agent-create",
  "title-gen",
  "tool-desc",
  "compact",
  "api",
]);
export type BillingUsageMode = z.infer<typeof billingUsageModeSchema>;

// Credit type definitions
export const creditTypeSchema = z.enum(["free", "monthly", "purchased"]);
export type CreditType = z.infer<typeof creditTypeSchema>;

// Plan type definitions
export const planTypeSchema = z.enum(["team", "individual", "enterprise"]);
export type PlanType = z.infer<typeof planTypeSchema>;

export const planTierSchema = z.enum([
  "Free",
  "Pro",
  "Enterprise",
  "individual-go",
  "individual-pro",
  "individual-max",
  "individual-ultra",
  "teams-pro",
]);
export type PlanTier = z.infer<typeof planTierSchema>;

// Provider enum
export const billingProviderSchema = z.enum([
  "anthropic",
  "openai",
  "baseten",
  "vercel-ai-gateway",
  "cloudflare-ai-gateway",
  "openrouter",
]);
export type BillingProvider = z.infer<typeof billingProviderSchema>;

// Usage record schema for tracking LLM execution
export const billingUsageRecordSchema = z.object({
  type: z.enum(["api", "oauth"]).default("api"),
  orgId: z.string().nullable().optional(),
  model: z.string().min(1),
  userId: z.string().min(1),
  traceId: z.string(),
  provider: billingProviderSchema.default("anthropic"),
  oauthProvider: z.string().nullable().optional(),
  tokensIn: z.number().min(0),
  tokensOut: z.number().min(0),
  inputCost: z.number().min(0),
  totalCost: z.number().min(0),
  outputCost: z.number().min(0),
  ownerLogin: z.string(),
  tokensTotal: z.number().min(0),
  creditsTotal: z.number().min(0),
  durationTotal: z.number().min(0),
  mode: billingUsageModeSchema.nullable().optional(),
  cacheCost: z.number().min(0).optional(),
  cacheSavings: z.number().optional(),
  cacheCreation: z
    .object({
      ephemeral_5m_input_tokens: z.number().optional(),
      ephemeral_1h_input_tokens: z.number().optional(),
    })
    .nullable()
    .optional(),
  cacheCreationInputTokens: z.number().min(0).nullable().optional(),
  cacheReadInputTokens: z.number().min(0).nullable().optional(),
  threadId: z.string().nullable().optional(),
  messageInId: z.string().nullable().optional(),
  messageOutId: z.string().nullable().optional(),
  cliVersion: z.string().nullable().optional(),
  modelCategory: z.enum(["premium", "opensource"]).optional(),
  gatewayRequestId: z.string().nullable().optional(),
  gatewayProvider: z.string().nullable().optional(),
  gatewayCost: z.string().nullable().optional(),
  gatewayRouting: z.record(z.string(), z.unknown()).nullable().optional(),
});
export type BillingUsageRecord = z.infer<typeof billingUsageRecordSchema>;

export const trackUsageResponseSchema = z.object({
  success: z.boolean(),
  instanceId: z.string().optional(),
  error: z.string().optional(),
});
export type TrackUsageResponse = z.infer<typeof trackUsageResponseSchema>;

// Credits details & balances
export const getCreditsInputSchema = z.object({
  userId: z.string().min(1),
  orgId: z.string().nullable(),
});
export type GetCreditsInput = z.infer<typeof getCreditsInputSchema>;

export const creditsDetailsSchema = z.object({
  freeCredits: z.number(),
  belowThreshold: z.boolean(),
  monthlyCredits: z.number(),
  creditThreshold: z.number(),
  availableCredits: z.number(),
  purchasedCredits: z.number(),
  premiumMonthlyCredits: z.number().optional(),
  opensourceMonthlyCredits: z.number().optional(),
  planId: z.string().nullable().optional(),
});
export type CreditsDetails = z.infer<typeof creditsDetailsSchema>;

export const getCreditsResponseSchema = z.object({
  credits: creditsDetailsSchema,
});
export type GetCreditsResponse = z.infer<typeof getCreditsResponseSchema>;

// Customer & Auto-recharge configuration
export const getCustomerInputSchema = z.object({
  userId: z.string().min(1),
  orgId: z.string().nullable().optional(),
});
export type GetCustomerInput = z.infer<typeof getCustomerInputSchema>;

export const customerDataSchema = z.object({
  id: z.string(),
  userId: z.string().uuid(),
  orgId: z.string().nullable(),
  stripeCustomerId: z.string(),
  autoCharge: z.boolean(),
  creditThreshold: z.string(),
  rechargeAmount: z.string(),
  monthlyCreditThreshold: z.string(),
});
export type CustomerData = z.infer<typeof customerDataSchema>;

export const getCustomerResponseSchema = z.object({
  success: z.boolean(),
  data: customerDataSchema.optional(),
  error: z.string().optional(),
});
export type GetCustomerResponse = z.infer<typeof getCustomerResponseSchema>;

export const upsertCustomerInputSchema = z.object({
  userId: z.string().min(1),
  orgId: z.string().nullable().optional(),
  autoCharge: z.boolean().optional(),
  rechargeAmount: z.number().min(0).optional(),
  creditThreshold: z.number().min(0).optional(),
  monthlyCreditThreshold: z.number().min(0).optional(),
  stripeCustomerId: z.string().optional(),
});
export type UpsertCustomerInput = z.infer<typeof upsertCustomerInputSchema>;

export const upsertCustomerDataSchema = z.object({
  id: z.string(),
  userId: z.string().uuid(),
  orgId: z.string().nullable(),
  stripeCustomerId: z.string(),
  autoCharge: z.boolean(),
  creditThreshold: z.string(),
  rechargeAmount: z.string(),
});
export type UpsertCustomerData = z.infer<typeof upsertCustomerDataSchema>;

export const upsertCustomerResponseSchema = z.object({
  success: z.boolean(),
  data: upsertCustomerDataSchema.optional(),
  error: z.string().optional(),
});
export type UpsertCustomerResponse = z.infer<
  typeof upsertCustomerResponseSchema
>;

// Setup Intent
export const createSetupIntentInputSchema = z.object({
  userId: z.string().min(1),
  userEmail: z.string().email(),
  orgId: z.string().nullable().optional(),
});
export type CreateSetupIntentInput = z.infer<
  typeof createSetupIntentInputSchema
>;

export const setupIntentDataSchema = z.object({
  clientSecret: z.string(),
  customerId: z.string(),
});
export type SetupIntentData = z.infer<typeof setupIntentDataSchema>;

export const createSetupIntentResponseSchema = z.object({
  success: z.boolean(),
  data: setupIntentDataSchema.optional(),
  error: z.string().optional(),
  message: z.string().optional(),
});
export type CreateSetupIntentResponse = z.infer<
  typeof createSetupIntentResponseSchema
>;

// Payment Methods
export const getPaymentMethodsInputSchema = z.object({
  userId: z.string().min(1),
  orgId: z.string().nullable().optional(),
});
export type GetPaymentMethodsInput = z.infer<
  typeof getPaymentMethodsInputSchema
>;

export const paymentMethodItemSchema = z.object({
  id: z.string(),
  brand: z.string().optional(),
  last4: z.string().optional(),
  expMonth: z.number().optional(),
  expYear: z.number().optional(),
  default: z.boolean(),
});
export type PaymentMethodItem = z.infer<typeof paymentMethodItemSchema>;

export const paymentMethodsDataSchema = z.object({
  hasPaymentMethod: z.boolean(),
  paymentMethods: z.array(paymentMethodItemSchema),
  customerId: z.string().optional(),
});
export type PaymentMethodsData = z.infer<typeof paymentMethodsDataSchema>;

export const getPaymentMethodsResponseSchema = z.object({
  success: z.boolean(),
  data: paymentMethodsDataSchema.optional(),
  error: z.string().optional(),
});
export type GetPaymentMethodsResponse = z.infer<
  typeof getPaymentMethodsResponseSchema
>;

export const deletePaymentMethodInputSchema = z.object({
  userId: z.string().min(1),
  paymentMethodId: z.string().min(1),
  orgId: z.string().nullable().optional(),
});
export type DeletePaymentMethodInput = z.infer<
  typeof deletePaymentMethodInputSchema
>;

export const deletePaymentMethodResponseSchema = z.object({
  success: z.boolean(),
  error: z.string().optional(),
});
export type DeletePaymentMethodResponse = z.infer<
  typeof deletePaymentMethodResponseSchema
>;

export const setDefaultPaymentMethodInputSchema = z.object({
  userId: z.string().min(1),
  orgId: z.string().nullable().optional(),
  customerId: z.string().min(1),
  paymentMethodId: z.string().min(1),
});
export type SetDefaultPaymentMethodInput = z.infer<
  typeof setDefaultPaymentMethodInputSchema
>;

export const setDefaultPaymentMethodResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  error: z.string().optional(),
});
export type SetDefaultPaymentMethodResponse = z.infer<
  typeof setDefaultPaymentMethodResponseSchema
>;

// Webhooks
export const billingWebhookInputSchema = z.object({
  body: z.string(),
  signature: z.string(),
});
export type BillingWebhookInput = z.infer<typeof billingWebhookInputSchema>;

export const billingWebhookResponseSchema = z.object({
  success: z.boolean(),
  received: z.boolean().optional(),
  error: z.string().optional(),
});
export type BillingWebhookResponse = z.infer<
  typeof billingWebhookResponseSchema
>;

// Grant Credits
export const grantCreditsInputSchema = z.object({
  orgId: z.string().nullable().optional(),
  amount: z.number().min(0),
  credits: z.number().min(0),
  userEmail: z.string().email(),
  creditType: creditTypeSchema.optional(),
  invoiceType: invoiceTypeSchema,
});
export type GrantCreditsInput = z.infer<typeof grantCreditsInputSchema>;

export const grantCreditsResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  error: z.string().optional(),
});
export type GrantCreditsResponse = z.infer<typeof grantCreditsResponseSchema>;

// Invoices
export const getInvoicesInputSchema = z.object({
  orgId: z.string().nullable(),
  limit: z.number().min(1).max(100).default(10),
  userId: z.string().min(1),
  startingAfter: z.string().optional(),
});
export type GetInvoicesInput = z.infer<typeof getInvoicesInputSchema>;

export const invoiceItemSchema = z.object({
  id: z.string(),
  status: z.enum(["paid"]),
  invoicePdf: z.string().url().nullable(),
  amountPaid: z.number(),
  currency: z.string(),
  credits: z.string(),
  autoCharged: z.boolean(),
  createdAt: z.string(),
  invoiceType: invoiceTypeSchema,
});
export type InvoiceItem = z.infer<typeof invoiceItemSchema>;

export const invoicesDataSchema = z.object({
  invoices: z.array(invoiceItemSchema),
  hasMore: z.boolean(),
});
export type InvoicesData = z.infer<typeof invoicesDataSchema>;

export const getInvoicesResponseSchema = z.object({
  success: z.boolean(),
  data: invoicesDataSchema.optional(),
  error: z.string().optional(),
});
export type GetInvoicesResponse = z.infer<typeof getInvoicesResponseSchema>;

// Subscriptions
export const getSubscriptionInputSchema = z.object({
  userId: z.string().uuid(),
  orgId: z.string().uuid().nullable().optional(),
});
export type GetSubscriptionInput = z.infer<typeof getSubscriptionInputSchema>;

export const subscriptionDataSchema = z.object({
  id: z.string(),
  orgId: z.string().nullable(),
  userId: z.string().nullable(),
  status: subscriptionStatusSchema,
  planId: z.string(),
  priceId: z.string(),
  quantity: z.number(),
  currentPeriodEnd: z.string(),
  cancelAtPeriodEnd: z.boolean(),
  currentPeriodStart: z.string(),
});
export type SubscriptionData = z.infer<typeof subscriptionDataSchema>;

export const getSubscriptionResponseSchema = z.object({
  success: z.boolean(),
  data: subscriptionDataSchema.nullable(),
  error: z.string().optional(),
});
export type GetSubscriptionResponse = z.infer<
  typeof getSubscriptionResponseSchema
>;

// Limits & Eligibility
export const freeCreditsLimitDataSchema = z.object({
  totalGiven: z.number(),
  limit: z.number(),
  remaining: z.number(),
});
export type FreeCreditsLimitData = z.infer<typeof freeCreditsLimitDataSchema>;

export const freeCreditsLimitResponseSchema = z.object({
  success: z.boolean(),
  data: freeCreditsLimitDataSchema.optional(),
  error: z.string().optional(),
});
export type FreeCreditsLimitResponse = z.infer<
  typeof freeCreditsLimitResponseSchema
>;

export const checkEligibilityInputSchema = z.object({
  userId: z.string().min(1),
  orgId: z.string().nullable().optional(),
});
export type CheckEligibilityInput = z.infer<typeof checkEligibilityInputSchema>;

export const checkEligibilityResponseSchema = z.object({
  success: z.boolean(),
  error: z.string().optional(),
});
export type CheckEligibilityResponse = z.infer<
  typeof checkEligibilityResponseSchema
>;

export const checkFreeCreditsLimitInputSchema = z.object({
  amount: z.number().min(0),
});
export type CheckFreeCreditsLimitInput = z.infer<
  typeof checkFreeCreditsLimitInputSchema
>;

export const checkFreeCreditsLimitResponseSchema = z.object({
  success: z.boolean(),
  totalGiven: z.number().optional(),
  exceeded: z.boolean().optional(),
  error: z.string().optional(),
});
export type CheckFreeCreditsLimitResponse = z.infer<
  typeof checkFreeCreditsLimitResponseSchema
>;

export const checkoutEligibilityReasonSchema = z.enum([
  "banned",
  "user_rate_limit",
  "failed_payment_velocity",
  "suspicious_user_agent",
  "email_not_verified",
]);
export type CheckoutEligibilityReason = z.infer<
  typeof checkoutEligibilityReasonSchema
>;

export const checkoutEligibilityInputSchema = z.object({
  userId: z.string().uuid(),
  userEmail: z.string().email(),
  userAgent: z.string().nullable().optional(),
});
export type CheckoutEligibilityInput = z.infer<
  typeof checkoutEligibilityInputSchema
>;

export const checkoutEligibilityResponseSchema = z.object({
  success: z.boolean(),
  allowed: z.boolean(),
  reason: checkoutEligibilityReasonSchema.optional(),
  message: z.string().optional(),
  error: z.string().optional(),
});
export type CheckoutEligibilityResponse = z.infer<
  typeof checkoutEligibilityResponseSchema
>;

// Lifecycle Events Tracking
export const lifecycleEventTypeSchema = z.enum([
  "signup_unverified",
  "signup_verified",
  "signup_github",
  "taste_learned",
  "taste_pushed",
  "subscription_exists",
  "subscription_individual_pro",
  "subscription_individual_max",
  "subscription_individual_go",
  "subscription_individual_ultra",
  "subscription_org_pro",
  "subscription_exhausted",
  "subscription_individual_pro_exhausted",
  "subscription_individual_max_exhausted",
  "subscription_individual_go_exhausted",
  "subscription_individual_ultra_exhausted",
  "subscription_org_pro_exhausted",
  "subscription_usage_alert",
  "credits_gift_usage_alert",
  "credits_gift_exhausted",
  "credits_gift_granted",
  "subscription_renewed",
  "subscription_cancelled",
  "subscription_winback",
  "account_inactive_free",
  "account_inactive_customer",
  "cli_session_exists",
  "cli_first_message",
  "cli_installed",
  "cli_updated",
  "org_created",
  "org_member_invited",
  "org_member_removed",
  "api_key_created",
  "api_key_deleted",
]);
export type LifecycleEventType = z.infer<typeof lifecycleEventTypeSchema>;

export const trackLifecycleEventInputSchema = z.object({
  userId: z.string().uuid(),
  orgId: z.string().uuid().nullable().optional(),
  eventType: lifecycleEventTypeSchema,
  metadata: z.record(z.string(), z.unknown()).optional(),
  scheduledFor: z.string().datetime().optional(),
  idempotencyKey: z.string().min(1).optional(),
});
export type TrackLifecycleEventInput = z.infer<
  typeof trackLifecycleEventInputSchema
>;

export const trackLifecycleEventResponseSchema = z.object({
  success: z.boolean(),
  tracked: z.boolean(),
  error: z.string().optional(),
});
export type TrackLifecycleEventResponse = z.infer<
  typeof trackLifecycleEventResponseSchema
>;

// Usage Summary
export const getUsageSummaryInputSchema = z.object({
  userId: z.string().uuid(),
  orgId: z.string().uuid().nullable().optional(),
  minutes: z.number().int().min(1).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});
export type GetUsageSummaryInput = z.infer<typeof getUsageSummaryInputSchema>;

export const usageSummaryItemSchema = z.object({
  model: z.string(),
  provider: z.string(),
  timeBucket: z.string(),
  requests: z.number(),
  totalCost: z.number(),
  inputCost: z.number(),
  outputCost: z.number(),
  creditsTotal: z.number(),
  cacheCost: z.number(),
  cacheSavings: z.number(),
  tokensIn: z.number(),
  tokensOut: z.number(),
  tokensTotal: z.number(),
  cacheReadInputTokens: z.number(),
  cacheCreationInputTokens: z.number(),
});
export type UsageSummaryItem = z.infer<typeof usageSummaryItemSchema>;

export const getUsageSummaryResponseSchema = z.object({
  success: z.boolean(),
  data: z.array(usageSummaryItemSchema).optional(),
  error: z.string().optional(),
});
export type GetUsageSummaryResponse = z.infer<
  typeof getUsageSummaryResponseSchema
>;

// Backward compatibility exports
export const hf = subscriptionStatusSchema;
export const ff = invoiceTypeSchema;
export const yf = billingUsageModeSchema;
export const wf = creditTypeSchema;
export const Sf = usageSummaryItemSchema;
export { Sf as sf };

export function _f(): void {}
