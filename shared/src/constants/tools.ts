export const CORE_TOOLS = {
  READ_FILE: "read_file",
  EDIT_FILE: "edit_file",
  WRITE_FILE: "write_file",
  READ_DIRECTORY: "read_directory",
  READ_MULTIPLE_FILES: "read_multiple_files",
  GREP: "grep",
  GLOB: "glob",
  SHELL_COMMAND: "shell_command",
  TODO_WRITE: "todo_write",
  QUESTION: "ask_user_question",
  EXPLORE: "explore",
  KILL_SHELL: "kill_shell",
  ENTER_PLAN_MODE: "enter_plan_mode",
  EXIT_PLAN_MODE: "exit_plan_mode",
  DIAGNOSTICS: "diagnostics",
  GET_SELF_KNOWLEDGE: "get_self_knowledge",
} as const;

export type CoreToolName = (typeof CORE_TOOLS)[keyof typeof CORE_TOOLS];

export const SERVER_TOOLS = {
  WEB_SEARCH: "web_search",
  WEB_FETCH: "web_fetch",
} as const;

export type ServerToolName = (typeof SERVER_TOOLS)[keyof typeof SERVER_TOOLS];

export function isWebSearchTool(toolName: string): boolean {
  return toolName === SERVER_TOOLS.WEB_SEARCH;
}

export const SERVER_TOOL_ERROR_TYPES = [
  "web_search_tool_result_error",
  "web_search_tool_error",
  "web_fetch_tool_result_error",
  "web_fetch_tool_error",
] as const;

export type ServerToolErrorType = (typeof SERVER_TOOL_ERROR_TYPES)[number];

export interface ServerToolBlock {
  toolCallId?: string;
  id?: string;
  toolName?: string;
  name?: string;
}

export interface ToolContentBlock {
  type: string;
  providerExecuted?: boolean;
  toolCallId?: string;
  tool_use_id?: string;
  output?: {
    type?: string;
    value?: string;
  };
  content?: {
    type?: string;
    error_code?: string;
  };
}

export interface ServerToolOutputResult {
  message: string;
  isError: boolean;
}

export function getServerToolOutputMessage({
  serverToolBlock,
  contentBlocks,
}: {
  serverToolBlock: ServerToolBlock;
  contentBlocks: ToolContentBlock[];
}): ServerToolOutputResult {
  const toolId = serverToolBlock.toolCallId ?? serverToolBlock.id;
  const toolName = serverToolBlock.toolName ?? serverToolBlock.name ?? "";
  const resultBlock = contentBlocks.find(
    (block) =>
      block.type === "tool-result" &&
      block.providerExecuted &&
      block.toolCallId === toolId,
  );

  if (resultBlock) {
    if (
      resultBlock.output?.type === "error-text" ||
      resultBlock.output?.type === "error-json"
    ) {
      return {
        message: resultBlock.output?.value ?? "Error",
        isError: true,
      };
    }
    if (
      typeof resultBlock.output?.value === "string" &&
      resultBlock.output.value.trim()
    ) {
      return {
        message: isWebSearchTool(toolName)
          ? "Found results"
          : "Content fetched",
        isError: false,
      };
    }
    return {
      message: isWebSearchTool(toolName)
        ? "Found 10 results"
        : "Content fetched",
      isError: false,
    };
  }

  const legacyBlock = contentBlocks.find(
    (block) =>
      (block.type === "web_search_tool_result" ||
        block.type === "web_fetch_tool_result") &&
      block.tool_use_id === toolId,
  );

  if (
    legacyBlock?.content?.type &&
    (SERVER_TOOL_ERROR_TYPES as readonly string[]).includes(
      legacyBlock.content.type,
    )
  ) {
    return {
      message: `Error: ${legacyBlock.content.error_code || "unknown_error"}`,
      isError: true,
    };
  }

  if (isWebSearchTool(toolName)) {
    return {
      message: "Found 10 results",
      isError: false,
    };
  }

  return {
    message: "Content fetched",
    isError: false,
  };
}

export const FILE_MUTATING_TOOLS = [
  "create_file",
  "delete_file",
  CORE_TOOLS.EDIT_FILE,
  CORE_TOOLS.WRITE_FILE,
  CORE_TOOLS.SHELL_COMMAND,
] as const;

export const SHELL_TOOLS = [CORE_TOOLS.SHELL_COMMAND] as const;

// Backward-compatible alias exports
export const mS = CORE_TOOLS;
export const pS = SERVER_TOOLS;
export const gS = isWebSearchTool;
export const hS = SERVER_TOOL_ERROR_TYPES;
export const fS = getServerToolOutputMessage;
export const yS = FILE_MUTATING_TOOLS;
export const wS = SHELL_TOOLS;

// Compatibility no-op initializer
export function CS(): void {}
