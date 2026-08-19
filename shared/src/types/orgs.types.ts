import { z } from "zod";

// Member roles
export const orgRoleSchema = z.enum(["owner", "admin", "member", "viewer"]);
export type OrgRole = z.infer<typeof orgRoleSchema>;

export const orgMemberRoleSchema = z.enum(["admin", "member", "viewer"]);
export type OrgMemberRole = z.infer<typeof orgMemberRoleSchema>;

// Invitation status
export const orgInvitationStatusSchema = z.enum([
  "pending",
  "accepted",
  "declined",
  "expired",
  "canceled",
]);
export type OrgInvitationStatus = z.infer<typeof orgInvitationStatusSchema>;

// Organization schemas
export const organizationSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable().optional(),
  login: z.string().min(1),
  description: z.string().nullable().optional(),
  avatarUrl: z.string().nullable().optional(),
  ownerId: z.string().uuid(),
  authId: z.string().uuid().optional(),
  default: z.boolean().default(false),
  location: z.string().nullable().optional(),
  website: z.string().nullable().optional(),
  twitter: z.string().nullable().optional(),
  followerCount: z.number().int().default(0),
  memberCount: z.number().int().optional(),
  createdAt: z.union([z.string(), z.date()]),
  updatedAt: z.union([z.string(), z.date()]).optional(),
});
export type Organization = z.infer<typeof organizationSchema>;

export const createOrgSchema = z.object({
  name: z.string().min(1).max(100),
  login: z
    .string()
    .min(1)
    .max(39)
    .regex(/^[a-zA-Z0-9]+(-[a-zA-Z0-9]+)*$/, "Invalid organization slug"),
  description: z.string().max(500).optional(),
  avatarUrl: z.string().url().optional(),
  location: z.string().max(100).optional(),
  website: z.string().url().optional(),
  twitter: z.string().max(100).optional(),
});
export type CreateOrgInput = z.infer<typeof createOrgSchema>;

export const updateOrgSchema = createOrgSchema.partial();
export type UpdateOrgInput = z.infer<typeof updateOrgSchema>;

// Organization Member schemas
export const orgMemberUserSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  userName: z.string(),
  image: z.string().nullable().optional(),
  avatarUrl: z.string().nullable().optional(),
});
export type OrgMemberUser = z.infer<typeof orgMemberUserSchema>;

export const orgMemberSchema = z.object({
  id: z.string().uuid(),
  orgId: z.string().uuid(),
  userId: z.string().uuid(),
  role: orgRoleSchema,
  createdAt: z.union([z.string(), z.date()]),
  updatedAt: z.union([z.string(), z.date()]).optional(),
  user: orgMemberUserSchema.optional(),
});
export type OrgMember = z.infer<typeof orgMemberSchema>;

export const addOrgMemberSchema = z.object({
  orgId: z.string().uuid(),
  userId: z.string().uuid(),
  role: orgRoleSchema.default("member"),
});
export type AddOrgMemberInput = z.infer<typeof addOrgMemberSchema>;

export const updateOrgMemberSchema = z.object({
  role: orgRoleSchema,
});
export type UpdateOrgMemberInput = z.infer<typeof updateOrgMemberSchema>;

// Organization Invitation schemas
export const orgInvitationSchema = z.object({
  id: z.string().uuid(),
  orgId: z.string().uuid(),
  email: z.string().email(),
  role: orgRoleSchema.default("member"),
  status: orgInvitationStatusSchema.default("pending"),
  token: z.string(),
  invitedBy: z.string().uuid().optional(),
  createdAt: z.union([z.string(), z.date()]),
  expiresAt: z.union([z.string(), z.date()]),
  organization: organizationSchema
    .pick({ id: true, name: true, login: true, avatarUrl: true })
    .optional(),
});
export type OrgInvitation = z.infer<typeof orgInvitationSchema>;

export const sendOrgInvitationSchema = z.object({
  orgId: z.string().uuid().optional(),
  email: z.string().email(),
  role: orgRoleSchema.default("member"),
});
export type SendOrgInvitationInput = z.infer<typeof sendOrgInvitationSchema>;

export const acceptOrgInvitationSchema = z.object({
  token: z.string().min(1),
});
export type AcceptOrgInvitationInput = z.infer<typeof acceptOrgInvitationSchema>;

// Organization Hierarchy
export type OrgHierarchyNode = {
  organization: Organization;
  parentOrgId?: string | null;
  role: OrgRole;
  children?: OrgHierarchyNode[];
  members?: OrgMember[];
};

export const orgHierarchyNodeSchema: z.ZodType<OrgHierarchyNode> = z.lazy(() =>
  z.object({
    organization: organizationSchema,
    parentOrgId: z.string().uuid().nullable().optional(),
    role: orgRoleSchema,
    children: z.array(orgHierarchyNodeSchema).optional(),
    members: z.array(orgMemberSchema).optional(),
  })
) as z.ZodType<OrgHierarchyNode>;

export const orgHierarchySchema = z.object({
  root: orgHierarchyNodeSchema,
  totalMembers: z.number().int().nonnegative().optional(),
  totalSubOrgs: z.number().int().nonnegative().optional(),
});
export type OrgHierarchy = z.infer<typeof orgHierarchySchema>;

// Legacy compatibility export
export function If() {}
