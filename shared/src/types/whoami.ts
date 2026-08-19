import { z } from "zod";
import { orgRoleSchema } from "./orgs.types.ts";

// User profile schema
export const userProfileSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  emailVerified: z.boolean().default(false),
  userName: z.string(),
  image: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  role: z.string().default("user"),
  banned: z.boolean().default(false).optional(),
  banReason: z.string().nullable().optional(),
  banExpires: z.union([z.string(), z.date()]).nullable().optional(),
  info: z.string().nullable().optional(),
  authId: z.string().uuid().optional(),
  location: z.string().nullable().optional(),
  website: z.string().nullable().optional(),
  twitter: z.string().nullable().optional(),
  company: z.string().nullable().optional(),
  followerCount: z.number().int().default(0),
  followingCount: z.number().int().default(0),
  termsAcceptedAt: z.union([z.string(), z.date()]).nullable().optional(),
  createdAt: z.union([z.string(), z.date()]).optional(),
  updatedAt: z.union([z.string(), z.date()]).optional(),
  metadata: z.record(z.string(), z.unknown()).default({}).optional(),
});
export type UserProfile = z.infer<typeof userProfileSchema>;

// User organization membership schema
export const userOrgMembershipSchema = z.object({
  id: z.string().uuid(),
  orgId: z.string().uuid(),
  name: z.string().nullable().optional(),
  login: z.string(),
  role: orgRoleSchema,
  avatarUrl: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  default: z.boolean().default(false),
  createdAt: z.union([z.string(), z.date()]).optional(),
});
export type UserOrgMembership = z.infer<typeof userOrgMembershipSchema>;

// Whoami Credits information
export const whoamiCreditsSchema = z.object({
  freeCredits: z.number(),
  monthlyCredits: z.number(),
  purchasedCredits: z.number(),
  availableCredits: z.number(),
  creditThreshold: z.number(),
  belowThreshold: z.boolean(),
  premiumMonthlyCredits: z.number().optional(),
  opensourceMonthlyCredits: z.number().optional(),
  planId: z.string().nullable().optional(),
});
export type WhoamiCredits = z.infer<typeof whoamiCreditsSchema>;

// Whoami response payload schema
export const whoamiResponseSchema = z.object({
  user: userProfileSchema,
  orgs: z.array(userOrgMembershipSchema).default([]),
  organizations: z.array(userOrgMembershipSchema).optional(),
  activeOrg: userOrgMembershipSchema.nullable().optional(),
  credits: whoamiCreditsSchema.optional(),
  session: z
    .object({
      id: z.string().optional(),
      expiresAt: z.union([z.string(), z.date()]).optional(),
    })
    .optional(),
});
export type WhoamiResponse = z.infer<typeof whoamiResponseSchema>;
export type WhoamiPayload = WhoamiResponse;

// Legacy compatibility export
export function js() {}
