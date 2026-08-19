import { z } from "zod";

// Email tag metadata
export const emailTagSchema = z.object({
  name: z.string(),
  value: z.string(),
});
export type EmailTag = z.infer<typeof emailTagSchema>;

// Supported email template identifiers
export const emailTemplateSchema = z.enum([
  "welcome",
  "verification",
  "invitation",
  "billing_alert",
  "credits_exhausted",
  "credits_granted",
  "subscription_confirmed",
  "subscription_cancelled",
  "password_reset",
  "usage_threshold_alert",
]);
export type EmailTemplate = z.infer<typeof emailTemplateSchema>;

// Email address (single or array)
export const emailRecipientSchema = z.union([
  z.string().email(),
  z.array(z.string().email()),
]);
export type EmailRecipient = z.infer<typeof emailRecipientSchema>;

// Primary send email request payload schema
export const sendEmailInputSchema = z.object({
  to: emailRecipientSchema,
  subject: z.string(),
  html: z.string().optional(),
  text: z.string().optional(),
  template: z.string().optional(),
  templateData: z.record(z.string(), z.any()).optional(),
  cc: z.array(z.string().email()).optional(),
  bcc: z.array(z.string().email()).optional(),
  replyTo: z.array(z.string().email()).optional(),
  tags: z.array(emailTagSchema).optional(),
});
export type SendEmailInput = z.infer<typeof sendEmailInputSchema>;
export type EmailPayload = SendEmailInput;

// Send email response schema
export const sendEmailResponseSchema = z.object({
  success: z.boolean(),
  messageId: z.string().optional(),
  error: z.string().optional(),
});
export type SendEmailResponse = z.infer<typeof sendEmailResponseSchema>;

// Template specific payload data definitions
export const welcomeEmailDataSchema = z.object({
  userName: z.string(),
  loginUrl: z.string().url().optional(),
  docsUrl: z.string().url().optional(),
});
export type WelcomeEmailData = z.infer<typeof welcomeEmailDataSchema>;

export const verificationEmailDataSchema = z.object({
  userName: z.string().optional(),
  verificationUrl: z.string().url(),
  expiresInHours: z.number().optional(),
});
export type VerificationEmailData = z.infer<typeof verificationEmailDataSchema>;

export const invitationEmailDataSchema = z.object({
  inviterName: z.string(),
  organizationName: z.string(),
  inviteUrl: z.string().url(),
  role: z.string().optional(),
});
export type InvitationEmailData = z.infer<typeof invitationEmailDataSchema>;

export const billingAlertEmailDataSchema = z.object({
  userName: z.string(),
  planName: z.string().optional(),
  usagePercentage: z.number().optional(),
  remainingCredits: z.number().optional(),
  billingUrl: z.string().url().optional(),
});
export type BillingAlertEmailData = z.infer<typeof billingAlertEmailDataSchema>;

export const creditsGrantedEmailDataSchema = z.object({
  userName: z.string(),
  creditsAmount: z.number(),
  grantType: z.string(),
  currentBalance: z.number().optional(),
});
export type CreditsGrantedEmailData = z.infer<
  typeof creditsGrantedEmailDataSchema
>;

export const subscriptionEmailDataSchema = z.object({
  userName: z.string(),
  planName: z.string(),
  action: z.enum(["created", "updated", "cancelled", "renewed"]),
  currentPeriodEnd: z.string().optional(),
  billingUrl: z.string().url().optional(),
});
export type SubscriptionEmailData = z.infer<typeof subscriptionEmailDataSchema>;

// Legacy compatibility export
export function zs(): void {}
