export interface LegacyImageSource {
  type?: "base64" | string;
  media_type?: string;
  data?: string;
}

export interface LegacyTextBlock {
  type: "text";
  text: string;
}

export interface LegacyThinkingBlock {
  type: "thinking";
  thinking: string;
}

export interface LegacyToolUseBlock {
  type: "tool_use" | "server_tool_use";
  id: string;
  name: string;
  input?: Record<string, any>;
}

export interface LegacyToolResultBlock {
  type:
    | "tool_result"
    | "web_search_tool_result"
    | "web_fetch_tool_result"
    | "server_tool_result";
  tool_use_id: string;
  content?: any;
  is_error?: boolean;
}

export interface LegacyImageBlock {
  type: "image";
  source?: LegacyImageSource;
}

export type LegacyContentBlock =
  | LegacyTextBlock
  | LegacyThinkingBlock
  | LegacyToolUseBlock
  | LegacyToolResultBlock
  | LegacyImageBlock
  | Record<string, any>;

export interface LegacyMessage {
  role: "user" | "assistant" | "system" | "tool" | string;
  content: string | LegacyContentBlock[];
  metadata?: Record<string, any>;
  timestamp?: string;
}

export interface V2TextPart {
  type: "text";
  text: string;
}

export interface V2ReasoningPart {
  type: "reasoning";
  text: string;
}

export interface V2ToolCallPart {
  type: "tool-call";
  toolCallId: string;
  toolName: string;
  input: Record<string, any>;
  providerExecuted?: boolean;
}

export interface V2ToolResultPart {
  type: "tool-result";
  toolCallId: string;
  toolName: string;
  output: {
    type: "text" | "error-text";
    value: string;
  };
  providerExecuted?: boolean;
}

export interface V2ImagePart {
  type: "image";
  image: string;
}

export type V2AssistantPart = V2TextPart | V2ReasoningPart | V2ToolCallPart;
export type V2UserPart = V2TextPart | V2ImagePart;

export interface V2SessionMessage {
  role: "user" | "assistant" | "tool" | "system" | string;
  content: string | (V2AssistantPart | V2ToolResultPart | V2UserPart | any)[];
}

export interface SessionContainer {
  metadata?: {
    version?: number;
    [key: string]: any;
  };
  [key: string]: any;
}

/**
 * Builds a mapping of tool call ID -> tool name from assistant messages.
 */
export function buildToolNameMap(
  messages: LegacyMessage[]
): Map<string, string> {
  const toolNameMap = new Map<string, string>();
  for (const msg of messages) {
    if (msg.role === "assistant" && Array.isArray(msg.content)) {
      for (const rawBlock of msg.content) {
        const block = rawBlock as any;
        if (
          block &&
          typeof block === "object" &&
          (block.type === "tool_use" || block.type === "server_tool_use")
        ) {
          toolNameMap.set(block.id, block.name);
        }
      }
    }
  }
  return toolNameMap;
}

/**
 * Extracts string representation from tool result content.
 */
export function extractResultValue(block: { content?: any } | any): string {
  if (typeof block?.content === "string") {
    return block.content;
  }
  return JSON.stringify(block?.content ?? "");
}

/**
 * Checks whether a server tool block represents an error result.
 */
export function isServerToolError(block: { content?: any } | any): boolean {
  return (
    typeof block?.content === "object" &&
    block?.content !== null &&
    "type" in block.content &&
    [
      "web_search_tool_result_error",
      "web_fetch_tool_result_error",
      "web_search_tool_error",
      "web_fetch_tool_error",
    ].includes(block.content.type)
  );
}

/**
 * Converts a legacy user message's content blocks into V2 messages (tool results and/or user message).
 */
export function convertUserMessage(
  blocks: LegacyContentBlock[],
  toolNameMap: Map<string, string>
): V2SessionMessage[] {
  const toolResults: V2ToolResultPart[] = [];
  const userParts: V2UserPart[] = [];

  for (const rawBlock of blocks) {
    const block = rawBlock as any;
    if (block.type === "tool_result") {
      const resultVal = extractResultValue(block);
      toolResults.push({
        type: "tool-result",
        toolCallId: block.tool_use_id,
        toolName: toolNameMap.get(block.tool_use_id) ?? "unknown",
        output: block.is_error
          ? {
              type: "error-text",
              value: resultVal,
            }
          : {
              type: "text",
              value: resultVal,
            },
      });
      continue;
    }

    if (block.type === "image") {
      const image =
        block.source?.type === "base64"
          ? `data:${block.source.media_type};base64,${block.source.data}`
          : (block.source?.data ?? "");
      userParts.push({
        type: "image",
        image,
      });
      continue;
    }

    if (block.type === "text") {
      userParts.push({
        type: "text",
        text: block.text,
      });
    }
  }

  const resultMessages: V2SessionMessage[] = [];
  if (toolResults.length > 0) {
    resultMessages.push({
      role: "tool",
      content: toolResults,
    });
  }

  if (userParts.length > 0) {
    const firstPart = userParts[0];
    const content =
      userParts.length === 1 && firstPart.type === "text"
        ? firstPart.text
        : userParts;
    resultMessages.push({
      role: "user",
      content,
    });
  }

  return resultMessages;
}

/**
 * Converts a single assistant content block into assistant part and/or server tool result.
 */
export function convertAssistantBlock(
  rawBlock: LegacyContentBlock,
  toolNameMap: Map<string, string>
): {
  assistantPart?: V2AssistantPart;
  toolResult?: V2ToolResultPart;
} {
  const block = rawBlock as any;
  if (block.type === "text" && block.text) {
    return {
      assistantPart: {
        type: "text",
        text: block.text,
      },
    };
  }

  if (block.type === "thinking" && block.thinking) {
    return {
      assistantPart: {
        type: "reasoning",
        text: block.thinking,
      },
    };
  }

  if (block.type === "tool_use") {
    toolNameMap.set(block.id, block.name);
    return {
      assistantPart: {
        type: "tool-call",
        toolCallId: block.id,
        toolName: block.name,
        input: block.input ?? {},
      },
    };
  }

  if (block.type === "server_tool_use") {
    return {
      assistantPart: {
        type: "tool-call",
        toolCallId: block.id,
        toolName: block.name,
        input: block.input ?? {},
        providerExecuted: true,
      },
    };
  }

  if (
    block.type === "web_search_tool_result" ||
    block.type === "web_fetch_tool_result" ||
    block.type === "server_tool_result"
  ) {
    const resultVal = extractResultValue(block);
    return {
      toolResult: {
        type: "tool-result",
        toolCallId: block.tool_use_id,
        toolName: toolNameMap.get(block.tool_use_id) ?? "unknown",
        output: isServerToolError(block)
          ? {
              type: "error-text",
              value: resultVal,
            }
          : {
              type: "text",
              value: resultVal,
            },
        providerExecuted: true,
      },
    };
  }

  return {};
}

/**
 * Converts legacy assistant content blocks into V2 assistant and tool messages.
 */
export function convertAssistantMessage(
  blocks: LegacyContentBlock[],
  toolNameMap: Map<string, string>
): V2SessionMessage[] {
  const assistantParts: V2AssistantPart[] = [];
  const toolResults: V2ToolResultPart[] = [];

  for (const block of blocks) {
    const { assistantPart, toolResult } = convertAssistantBlock(
      block,
      toolNameMap
    );
    if (assistantPart) {
      assistantParts.push(assistantPart);
    }
    if (toolResult) {
      toolResults.push(toolResult);
    }
  }

  const resultMessages: V2SessionMessage[] = [];
  if (assistantParts.length > 0) {
    const firstPart = assistantParts[0];
    const content =
      assistantParts.length === 1 && firstPart.type === "text"
        ? firstPart.text
        : assistantParts;
    resultMessages.push({
      role: "assistant",
      content,
    });
  }

  if (toolResults.length > 0) {
    resultMessages.push({
      role: "tool",
      content: toolResults,
    });
  }

  return resultMessages;
}

/**
 * Migrates legacy Anthropic format messages to V2 unified session messages.
 */
export function legacyAnthropicToSession(
  messages: LegacyMessage[]
): V2SessionMessage[] {
  const toolNameMap = buildToolNameMap(messages);
  const result: V2SessionMessage[] = [];

  for (const msg of messages) {
    if (typeof msg.content === "string") {
      result.push({
        role: msg.role,
        content: msg.content,
      });
    } else if (Array.isArray(msg.content)) {
      if (msg.role === "assistant") {
        result.push(...convertAssistantMessage(msg.content, toolNameMap));
      } else if (msg.role === "user") {
        result.push(...convertUserMessage(msg.content, toolNameMap));
      } else {
        result.push({
          role: msg.role,
          content: msg.content,
        });
      }
    } else {
      result.push({
        role: msg.role,
        content: msg.content,
      });
    }
  }

  return result;
}

/**
 * Determines whether a session item is in legacy v1 format (lacking metadata.version === 2).
 */
export function isLegacyFormat(item: SessionContainer): boolean {
  return !item.metadata || item.metadata.version !== 2;
}

/**
 * Legacy initialization stub for backwards compatibility.
 */
export function Xf(): void {}
