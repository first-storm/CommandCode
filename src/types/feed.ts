import { z } from "zod";
import { CORE_TOOLS, SERVER_TOOLS } from "../../shared/src/constants/tools.ts";
import { parseMcpToolName } from "../mcp/client/connection-manager.ts";
import { isMcpTool } from "../mcp/client/tool-adapter.ts";
import {
  replacePathsInText,
  toRelativePath,
} from "../tools/utils/path-display.ts";
import {
  DEFAULT_MAX_COLLAPSED_FILES,
  DEFAULT_MAX_FEED_LENGTH,
  DEFAULT_MAX_PATH_LENGTH,
  truncateString,
} from "../utils/truncation.ts";

export const FeedImageSchema = z.object({
  id: z.string(),
  timestamp: z.number(),
  type: z.literal("image"),
  source: z.object({
    type: z.enum(["base64", "url"]),
    media_type: z.enum([
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/webp",
    ]),
    data: z.string(),
  }),
});

export type FeedImage = z.infer<typeof FeedImageSchema>;

export const BaseFeedEntrySchema = z.object({
  id: z.string(),
  timestamp: z.number(),
  input: z.string(),
  output: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
  images: z.array(FeedImageSchema).optional().default([]),
});

export type BaseFeedEntry = z.infer<typeof BaseFeedEntrySchema>;

export const UserFeedEntrySchema = BaseFeedEntrySchema.extend({
  role: z.literal("user"),
});

export type UserFeedEntry = z.infer<typeof UserFeedEntrySchema>;

export const AssistantFeedEntrySchema = BaseFeedEntrySchema.extend({
  role: z.literal("assistant"),
});

export type AssistantFeedEntry = z.infer<typeof AssistantFeedEntrySchema>;

export const ToolFeedEntrySchema = BaseFeedEntrySchema.extend({
  role: z.literal("tool"),
  name: z.string(),
  description: z.string().optional(),
});

export type ToolFeedEntry = z.infer<typeof ToolFeedEntrySchema>;

export const BashFeedEntrySchema = BaseFeedEntrySchema.extend({
  role: z.literal("bash"),
  command: z.string(),
});

export type BashFeedEntry = z.infer<typeof BashFeedEntrySchema>;

export const SystemFeedEntrySchema = BaseFeedEntrySchema.extend({
  role: z.literal("system"),
});

export type SystemFeedEntry = z.infer<typeof SystemFeedEntrySchema>;

export const ErrorFeedEntrySchema = BaseFeedEntrySchema.extend({
  role: z.literal("error"),
});

export type ErrorFeedEntry = z.infer<typeof ErrorFeedEntrySchema>;

export const InfoFeedEntrySchema = BaseFeedEntrySchema.extend({
  role: z.literal("info"),
});

export type InfoFeedEntry = z.infer<typeof InfoFeedEntrySchema>;

export const TasteOnboardingFeedEntrySchema = BaseFeedEntrySchema.extend({
  role: z.literal("taste-onboarding"),
});

export type TasteOnboardingFeedEntry = z.infer<typeof TasteOnboardingFeedEntrySchema>;

export const CommandResultFeedEntrySchema = BaseFeedEntrySchema.extend({
  role: z.literal("command-result"),
  hasError: z.boolean().optional(),
  details: z.string().optional(),
});

export type CommandResultFeedEntry = z.infer<typeof CommandResultFeedEntrySchema>;

export const IDEStatusFeedEntrySchema = BaseFeedEntrySchema.extend({
  role: z.literal("ide-status"),
  status: z.enum([
    "connected",
    "installed",
    "up_to_date",
    "needs_reload",
    "not_in_ide",
    "failed",
  ]),
  ide: z.string().nullable(),
  details: z.array(z.string()).optional(),
});

export type IDEStatusFeedEntry = z.infer<typeof IDEStatusFeedEntrySchema>;

export const ReasoningFeedEntrySchema = BaseFeedEntrySchema.extend({
  role: z.literal("reasoning"),
});

export type ReasoningFeedEntry = z.infer<typeof ReasoningFeedEntrySchema>;

export const FeedItemSchema = z.discriminatedUnion("role", [
  UserFeedEntrySchema,
  AssistantFeedEntrySchema,
  ToolFeedEntrySchema,
  BashFeedEntrySchema,
  SystemFeedEntrySchema,
  ErrorFeedEntrySchema,
  InfoFeedEntrySchema,
  TasteOnboardingFeedEntrySchema,
  CommandResultFeedEntrySchema,
  IDEStatusFeedEntrySchema,
  ReasoningFeedEntrySchema,
]);

export type FeedItem = z.infer<typeof FeedItemSchema>;

export function setPreHookLines(entry: FeedItem, lines: string[]): void {
  if (lines.length === 0) {
    return;
  }
  const metadata = entry.metadata ?? {};
  metadata.preHookLines = lines;
  entry.metadata = metadata;
}

export function setPostHookLines(entry: FeedItem, lines: string[]): void {
  if (lines.length === 0) {
    return;
  }
  const metadata = entry.metadata ?? {};
  metadata.postHookLines = lines;
  entry.metadata = metadata;
}

export function setHookOutcome(entry: FeedItem, outcome: unknown): void {
  const metadata = entry.metadata ?? {};
  metadata.hookOutcome = outcome;
  entry.metadata = metadata;
}

export function createUserEntry(input: string, images?: FeedImage[]): FeedItem {
  return FeedItemSchema.parse({
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    role: "user",
    input,
    images: images || [],
  });
}

export function createInfoEntry(
  input: string,
  metadata?: Record<string, any>,
): FeedItem {
  return FeedItemSchema.parse({
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    role: "info",
    input,
    metadata,
  });
}

export function createAssistantEntry(input: string): FeedItem {
  return FeedItemSchema.parse({
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    role: "assistant",
    input,
  });
}

export function createToolEntry(
  name: string,
  input: string,
  metadata?: Record<string, any>,
): FeedItem {
  return FeedItemSchema.parse({
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    role: "tool",
    name,
    input,
    metadata,
  });
}

export function createBashEntry(command: string): FeedItem {
  return FeedItemSchema.parse({
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    role: "bash",
    command,
    input: `$ ${command}`,
  });
}

export function createSystemEntry(
  input: string,
  metadata?: Record<string, any>,
): FeedItem {
  return FeedItemSchema.parse({
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    role: "system",
    input,
    metadata,
  });
}

export function createErrorEntry(input: string): FeedItem {
  return FeedItemSchema.parse({
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    role: "error",
    input,
  });
}

export function createTasteOnboardingEntry(): FeedItem {
  return FeedItemSchema.parse({
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    role: "taste-onboarding",
    input: "",
  });
}

export function createCommandResultEntry(
  input: string,
  hasError = false,
  details?: string,
): FeedItem {
  return FeedItemSchema.parse({
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    role: "command-result",
    input,
    hasError,
    details,
  });
}

export function createIDEStatusEntry(
  status:
    | "connected"
    | "installed"
    | "up_to_date"
    | "needs_reload"
    | "not_in_ide"
    | "failed",
  ide: string | null,
  details?: string[],
): FeedItem {
  return FeedItemSchema.parse({
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    role: "ide-status",
    input: "",
    status,
    ide,
    details,
  });
}

export function createReasoningEntry(
  input: string,
  options?: { id?: string; status?: string },
): FeedItem {
  return FeedItemSchema.parse({
    id: options?.id ?? crypto.randomUUID(),
    timestamp: Date.now(),
    role: "reasoning",
    input,
    ...(options?.status
      ? {
          metadata: {
            status: options.status,
          },
        }
      : {}),
  });
}

export function createAgentToolEntry({
  name,
  input,
}: {
  name: string;
  input: string;
}): FeedItem {
  const timestamp = Date.now();
  return FeedItemSchema.parse({
    id: crypto.randomUUID(),
    timestamp,
    role: "tool",
    name,
    input,
    output: undefined,
    metadata: {
      isAgent: true,
      status: "running",
      startTime: timestamp,
      tokensUsed: 0,
    },
  });
}

export function updateEntryWithOutput(entry: FeedItem, output: string): FeedItem {
  const updated = {
    ...entry,
    output: replacePathsInText(output),
  };
  return FeedItemSchema.parse(updated);
}

export function formatError(error: string): string {
  if (error.startsWith("Error:")) {
    return error;
  }
  return `Error: ${error}`;
}

export function isErrorEntry(entry: FeedItem): boolean {
  return /^error:/i.test(entry.output ?? "");
}

export function isPendingEntry(entry: FeedItem): boolean {
  return (
    entry.output === undefined &&
    (entry.role === "tool" || entry.role === "bash")
  );
}

export const LLM_STATUS_MESSAGES = [
  "Pondering…",
  "Contemplating…",
  "Reasoning…",
  "Reflecting…",
  "Considering…",
  "Deliberating…",
  "Analyzing…",
  "Evaluating…",
  "Examining…",
  "Inspecting…",
  "Investigating…",
  "Reviewing…",
  "Researching…",
  "Studying…",
  "Exploring…",
  "Mapping…",
  "Tracing…",
  "Parsing…",
  "Processing…",
  "Calculating…",
  "Computing…",
  "Synthesizing…",
  "Planning…",
  "Outlining…",
  "Sketching…",
  "Drafting…",
  "Composing…",
  "Crafting…",
  "Building…",
  "Assembling…",
  "Constructing…",
  "Designing…",
  "Formulating…",
  "Structuring…",
  "Organizing…",
  "Preparing…",
  "Refining…",
  "Polishing…",
  "Honing…",
  "Tuning…",
  "Aligning…",
  "Connecting…",
  "Resolving…",
  "Weaving…",
  "Threading…",
  "Sculpting…",
  "Crystallizing…",
  "Channeling…",
  "Conjuring…",
  "Brewing…",
  "Working…",
  "Cogitating…",
  "Ruminating…",
  "Hypothesizing…",
  "Conceptualizing…",
  "Philosophizing…",
  "Deciphering…",
  "Demystifying…",
  "Articulating…",
  "Illuminating…",
  "Elaborating…",
  "Orchestrating…",
  "Choreographing…",
  "Architecting…",
  "Calibrating…",
  "Materializing…",
  "Visualizing…",
  "Harmonizing…",
  "Contemplificating…",
  "Supercalifragilisting…",
  "Bibbidibobbidibooing…",
  "Abracadabraing…",
  "Hocuspocusing…",
  "Razzmatazzing…",
] as const;

export function getRandomLLMStatus(): string {
  return LLM_STATUS_MESSAGES[
    Math.floor(Math.random() * LLM_STATUS_MESSAGES.length)
  ];
}

export function getToolDisplayName(toolName: string): string {
  switch (toolName) {
    case CORE_TOOLS.READ_FILE:
      return "READ";
    case CORE_TOOLS.EDIT_FILE:
      return "EDIT";
    case CORE_TOOLS.WRITE_FILE:
      return "WRITE";
    case CORE_TOOLS.READ_DIRECTORY:
      return "LIST";
    case CORE_TOOLS.READ_MULTIPLE_FILES:
      return "READ[n]";
    case CORE_TOOLS.GREP:
      return "SEARCH";
    case CORE_TOOLS.SHELL_COMMAND:
      return "SHELL";
    case CORE_TOOLS.TODO_WRITE:
      return "TODOS";
    case SERVER_TOOLS.WEB_SEARCH:
      return "WEB SEARCH";
    case SERVER_TOOLS.WEB_FETCH:
      return "WEB FETCH";
    case CORE_TOOLS.QUESTION:
      return "QUESTION";
    case CORE_TOOLS.EXPLORE:
      return "EXPLORE";
    case CORE_TOOLS.KILL_SHELL:
      return "KILL SHELL";
    case "think":
      return "thinking…";
    default:
      if (isMcpTool(toolName)) {
        const parsed = parseMcpToolName(toolName);
        if (parsed) {
          const formatted = parsed.toolName.replace(/[-_]/g, " ").toUpperCase();
          return `${parsed.serverName}: ${formatted} (MCP)`;
        }
      }
      return toolName.replace(/_/g, " ").toUpperCase();
  }
}

export function formatMcpToolParams(params: Record<string, unknown>): string {
  const entries = Object.entries(params);
  if (entries.length === 0) {
    return "";
  }
  const [firstKey, firstVal] = entries[0];
  const formattedVal =
    typeof firstVal === "string" ? firstVal : (JSON.stringify(firstVal) ?? "");
  const truncated = truncateString({
    text: formattedVal,
    maxChars: DEFAULT_MAX_PATH_LENGTH,
  });
  const suffix = entries.length > 1 ? ` (+${entries.length - 1} more)` : "";
  return `${firstKey}: ${truncated}${suffix}`;
}

export function parseTodosFromOutput(
  output: string,
): Array<{ id: string; content: string; status: string; [key: string]: unknown }> | null {
  try {
    const parsed = JSON.parse(output);
    if (
      Array.isArray(parsed) &&
      parsed.every((item) => item.id && item.content && item.status)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function getToolInputContent(toolName: string, input: any): string {
  try {
    switch (toolName) {
      case CORE_TOOLS.READ_FILE:
      case CORE_TOOLS.WRITE_FILE: {
        const targetPath =
          input.absolutePath || input.file_path || input.filePath || input.path || "file";
        if (input.isTasteFile) {
          return input.tasteCategory || "";
        }
        return toRelativePath(targetPath);
      }
      case CORE_TOOLS.EDIT_FILE: {
        const targetPath =
          input.absolutePath || input.file_path || input.filePath || input.path || "file";
        return toRelativePath(targetPath);
      }
      case CORE_TOOLS.READ_DIRECTORY:
        return toRelativePath(input.path || "directory");
      case CORE_TOOLS.GREP: {
        const targetPath = input.path || "files";
        return `"${input.pattern}" in ${toRelativePath(targetPath)}`;
      }
      case CORE_TOOLS.SHELL_COMMAND: {
        if (input.command) {
          const args =
            Array.isArray(input.args) && input.args.length > 0
              ? ` ${input.args.join(" ")}`
              : typeof input.args === "string" && input.args
                ? ` ${input.args}`
                : "";
          return `${input.command}${args}`;
        }
        return input.command || "";
      }
      case CORE_TOOLS.TODO_WRITE: {
        try {
          const todosStr =
            typeof input.todos === "string" ? input.todos : JSON.stringify(input.todos);
          const parsed = parseTodosFromOutput(todosStr);
          return `${parsed ? parsed.length : 0} items`;
        } catch {
          return "items";
        }
      }
      case CORE_TOOLS.READ_MULTIPLE_FILES: {
        const includes = input.include || [];
        if (!Array.isArray(includes) || includes.length === 0) {
          return "multiple files";
        }
        const formatted = includes
          .slice(0, DEFAULT_MAX_COLLAPSED_FILES)
          .map(toRelativePath)
          .join(", ");
        const remaining = includes.length - DEFAULT_MAX_COLLAPSED_FILES;
        if (remaining > 0) {
          return `${formatted} (+${remaining} more)`;
        }
        return formatted;
      }
      case SERVER_TOOLS.WEB_SEARCH:
        return input.query || "search";
      case SERVER_TOOLS.WEB_FETCH:
        return input.url || "fetch";
      case CORE_TOOLS.QUESTION:
        return "User answered questions";
      case CORE_TOOLS.KILL_SHELL:
        if (input.port) {
          return `Kill port: ${input.port}`;
        }
        if (input.pid) {
          return `Kill PID: ${input.pid}`;
        }
        return "kill process";
      case CORE_TOOLS.ENTER_PLAN_MODE:
      case CORE_TOOLS.EXIT_PLAN_MODE:
        return "";
      case "think":
        if (typeof input?.thought === "string") {
          return input.thought;
        }
        return "";
      default: {
        if (isMcpTool(toolName) && input && typeof input === "object") {
          return formatMcpToolParams(input);
        }
        let messages = input?.messages || [];
        if (typeof messages === "string") {
          try {
            messages = JSON.parse(messages);
          } catch {
            return JSON.stringify(input || {});
          }
        }
        if (
          Array.isArray(messages) &&
          messages.length > 0 &&
          messages[0] &&
          typeof messages[0] === "object" &&
          "content" in messages[0]
        ) {
          const content = messages[0].content;
          if (typeof content === "string") {
            const trimmed = content.trim();
            const dotIdx = trimmed.indexOf(".");
            return truncateString({
              text: dotIdx > 0 ? trimmed.slice(0, dotIdx) : trimmed,
              maxChars: DEFAULT_MAX_FEED_LENGTH,
            });
          }
        }
        return JSON.stringify(input || {});
      }
    }
  } catch {
    return "parameters";
  }
}

export interface ContentBlock {
  type: string;
  text?: string;
  [key: string]: any;
}

export interface BuildOrderedFeedEntriesOptions {
  content: ContentBlock[];
  renderToolCall?: (block: ContentBlock) => FeedItem | null | undefined;
  skipReasoning?: boolean;
}

export function buildOrderedFeedEntries({
  content,
  renderToolCall,
  skipReasoning,
}: BuildOrderedFeedEntriesOptions): FeedItem[] {
  const result: FeedItem[] = [];
  let pendingText = "";

  const flushText = () => {
    const trimmed = pendingText.trim();
    pendingText = "";
    if (trimmed) {
      result.push(createAssistantEntry(trimmed));
    }
  };

  for (const block of content) {
    if (block.type === "text" && block.text) {
      pendingText += block.text;
    } else if (block.type === "reasoning" && block.text) {
      flushText();
      if (!skipReasoning) {
        result.push(createReasoningEntry(block.text));
      }
    } else if (renderToolCall && block.type === "tool-call") {
      const toolEntry = renderToolCall(block);
      if (toolEntry) {
        flushText();
        result.push(toolEntry);
      }
    }
  }

  flushText();
  return result;
}

// Backward compatibility exports
export {
  FeedImageSchema as nb,
  BaseFeedEntrySchema as rb,
  UserFeedEntrySchema as ob,
  AssistantFeedEntrySchema as sb,
  ToolFeedEntrySchema as ib,
  BashFeedEntrySchema as ab,
  SystemFeedEntrySchema as lb,
  ErrorFeedEntrySchema as cb,
  InfoFeedEntrySchema as ub,
  TasteOnboardingFeedEntrySchema as db,
  CommandResultFeedEntrySchema as mb,
  IDEStatusFeedEntrySchema as pb,
  ReasoningFeedEntrySchema as gb,
  FeedItemSchema as hb,
  createUserEntry as fb,
  createInfoEntry as yb,
  createAssistantEntry as wb,
  createToolEntry as Sb,
  createBashEntry as bb,
  createSystemEntry as Eb,
  createErrorEntry as vb,
  createTasteOnboardingEntry as Cb,
  createCommandResultEntry as kb,
  createIDEStatusEntry as Tb,
  createReasoningEntry as _b,
  createAgentToolEntry as xb,
  updateEntryWithOutput as Ab,
  formatError as Pb,
  isErrorEntry as Ib,
  isPendingEntry as Nb,
  LLM_STATUS_MESSAGES as Mb,
  getRandomLLMStatus as Rb,
  getToolDisplayName as $b,
  formatMcpToolParams as Lb,
  getToolInputContent as Db,
  parseTodosFromOutput as Ob,
};

export function jb(): void {}
