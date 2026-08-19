import { z } from "zod";

// Template variable definition
export const templateVariableSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  type: z
    .enum(["string", "number", "boolean", "array", "object"])
    .default("string"),
  required: z.boolean().default(true),
  defaultValue: z.any().optional(),
});
export type TemplateVariable = z.infer<typeof templateVariableSchema>;

// Prompt template schema
export const promptTemplateSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  description: z.string().optional(),
  template: z.string().min(1),
  variables: z.array(templateVariableSchema).default([]),
  systemPrompt: z.string().optional(),
  model: z.string().optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().int().positive().optional(),
  tags: z.array(z.string()).optional(),
  category: z.string().optional(),
  version: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  createdAt: z.union([z.string(), z.date()]).optional(),
  updatedAt: z.union([z.string(), z.date()]).optional(),
});
export type PromptTemplate = z.infer<typeof promptTemplateSchema>;

export const createPromptTemplateSchema = promptTemplateSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type CreatePromptTemplateInput = z.infer<
  typeof createPromptTemplateSchema
>;

export const updatePromptTemplateSchema = createPromptTemplateSchema.partial();
export type UpdatePromptTemplateInput = z.infer<
  typeof updatePromptTemplateSchema
>;

// System prompt section configuration
export const systemPromptSectionSchema = z.object({
  name: z.string().min(1),
  content: z.string(),
  priority: z.number().int().default(0),
  enabled: z.boolean().default(true),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
export type SystemPromptSection = z.infer<typeof systemPromptSectionSchema>;

// System prompt token breakdown
export const systemPromptBreakdownSchema = z.object({
  systemPrompt: z.number().int().nonnegative(),
  tools: z.number().int().nonnegative().optional(),
  rules: z.number().int().nonnegative().optional(),
  context: z.number().int().nonnegative().optional(),
  skills: z.number().int().nonnegative().optional(),
  totalTokens: z.number().int().nonnegative().optional(),
});
export type SystemPromptBreakdown = z.infer<typeof systemPromptBreakdownSchema>;

// System prompt configuration
export const systemPromptConfigSchema = z.object({
  id: z.string().optional(),
  name: z.string().optional(),
  role: z.string().optional(),
  basePrompt: z.string(),
  sections: z.array(systemPromptSectionSchema).default([]),
  variables: z.record(z.string(), z.string()).optional(),
  mode: z
    .enum([
      "agent",
      "learning",
      "custom-agent",
      "custom-agent-create",
      "title-gen",
      "tool-desc",
      "compact",
      "api",
    ])
    .optional(),
  breakdown: systemPromptBreakdownSchema.optional(),
  dynamicContext: z.boolean().default(true).optional(),
  appendDateTime: z.boolean().default(true).optional(),
  maxTokens: z.number().int().positive().optional(),
});
export type SystemPromptConfig = z.infer<typeof systemPromptConfigSchema>;

// Template rendering input and output
export const renderTemplateInputSchema = z.object({
  templateId: z.string().optional(),
  template: z.string().optional(),
  variables: z.record(z.string(), z.any()),
});
export type RenderTemplateInput = z.infer<typeof renderTemplateInputSchema>;

export const renderTemplateOutputSchema = z.object({
  renderedPrompt: z.string(),
  systemPrompt: z.string().optional(),
  model: z.string().optional(),
  estimatedTokens: z.number().int().nonnegative().optional(),
});
export type RenderTemplateOutput = z.infer<typeof renderTemplateOutputSchema>;

// Legacy compatibility export
export function xf() {}
