import { z } from "zod";

// Sandbox status
export const sandboxSessionStatusSchema = z.enum([
  "pending",
  "setting_up",
  "cloning",
  "running",
  "completed",
  "failed",
  "cancelled",
  "timed_out",
]);
export type SandboxSessionStatus = z.infer<typeof sandboxSessionStatusSchema>;

// Port forwarding configuration
export const portProtocolSchema = z.enum(["tcp", "udp", "http", "https"]);
export type PortProtocol = z.infer<typeof portProtocolSchema>;

export const portForwardConfigSchema = z.object({
  port: z.number().int().min(1).max(65535),
  targetPort: z.number().int().min(1).max(65535).optional(),
  containerPort: z.number().int().min(1).max(65535).optional(),
  protocol: portProtocolSchema.default("http"),
  name: z.string().optional(),
  publicUrl: z.string().url().optional(),
  isPublic: z.boolean().default(false).optional(),
});
export type PortForwardConfig = z.infer<typeof portForwardConfigSchema>;

// Execution limits
export const sandboxExecutionLimitsSchema = z.object({
  maxDurationSeconds: z.number().int().positive().default(3600).optional(),
  maxCpuCores: z.number().positive().default(2).optional(),
  maxMemoryGib: z.number().positive().default(4).optional(),
  maxDiskGib: z.number().positive().default(20).optional(),
  maxProcesses: z.number().int().positive().default(100).optional(),
  maxNetworkBandwidthMbps: z.number().positive().optional(),
  timeoutMinutes: z.number().int().positive().optional(),
});
export type SandboxExecutionLimits = z.infer<
  typeof sandboxExecutionLimitsSchema
>;

// Sandbox container environment config
export const sandboxEnvironmentConfigSchema = z.object({
  image: z.string().default("node:20"),
  workdir: z.string().default("/workspace").optional(),
  workingDirectory: z.string().optional(),
  env: z.record(z.string(), z.string()).default({}).optional(),
  environment: z.record(z.string(), z.string()).optional(),
  ports: z.array(portForwardConfigSchema).default([]).optional(),
  portForwarding: z.array(portForwardConfigSchema).optional(),
  limits: sandboxExecutionLimitsSchema.optional(),
  setupCommands: z.array(z.string()).optional(),
  mountPaths: z.array(z.string()).optional(),
});
export type SandboxEnvironmentConfig = z.infer<
  typeof sandboxEnvironmentConfigSchema
>;

// Sandbox Session requests and responses
export const startSandboxRequestSchema = z.object({
  repoUrl: z.string().min(1),
  branch: z.string().default("main"),
  prompt: z.string().min(1),
  orgId: z.string().uuid().nullable().optional(),
  environment: sandboxEnvironmentConfigSchema.optional(),
  env: z.record(z.string(), z.string()).optional(),
  ports: z.array(portForwardConfigSchema).optional(),
  limits: sandboxExecutionLimitsSchema.optional(),
  snapshotVersion: z.string().optional(),
});
export type StartSandboxRequest = z.infer<typeof startSandboxRequestSchema>;

export const sandboxSessionSchema = z.object({
  id: z.string().uuid(),
  ownerUserId: z.string().uuid(),
  ownerOrgId: z.string().uuid().nullable().optional(),
  doId: z.string().nullable().optional(),
  status: sandboxSessionStatusSchema,
  repoUrl: z.string(),
  branch: z.string(),
  prompt: z.string(),
  sandboxId: z.string().nullable().optional(),
  snapshotVersion: z.string().nullable().optional(),
  sandboxCpu: z.union([z.number(), z.string()]).nullable().optional(),
  sandboxMemoryGib: z.union([z.number(), z.string()]).nullable().optional(),
  sandboxDiskGib: z.union([z.number(), z.string()]).nullable().optional(),
  ports: z.array(portForwardConfigSchema).optional(),
  sandboxReadyAt: z.union([z.string(), z.date()]).nullable().optional(),
  startedAt: z.union([z.string(), z.date()]).nullable().optional(),
  completedAt: z.union([z.string(), z.date()]).nullable().optional(),
  createdAt: z.union([z.string(), z.date()]),
  updatedAt: z.union([z.string(), z.date()]).optional(),
  error: z.string().nullable().optional(),
});
export type SandboxSession = z.infer<typeof sandboxSessionSchema>;

export const sandboxStatusResponseSchema = z.object({
  success: z.boolean(),
  session: sandboxSessionSchema.optional(),
  data: sandboxSessionSchema.optional(),
  error: z.string().optional(),
});
export type SandboxStatusResponse = z.infer<typeof sandboxStatusResponseSchema>;

export const stopSandboxRequestSchema = z.object({
  sessionId: z.string().uuid(),
});
export type StopSandboxRequest = z.infer<typeof stopSandboxRequestSchema>;

export const sandboxStreamEventSchema = z.object({
  type: z.enum(["stdout", "stderr", "status", "error", "ready", "exit"]),
  timestamp: z.string(),
  data: z.unknown(),
  sessionId: z.string().optional(),
});
export type SandboxStreamEvent = z.infer<typeof sandboxStreamEventSchema>;

// Legacy compatibility export
export function jf() {}
