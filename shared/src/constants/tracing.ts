export const TRACING_DATASET = "command_code_cli_tracing";
export const AXIOM_DATASET = "command_code_cli_tracing";
export const TRACING_SERVICE_NAME = "command-code-cli";

export const GEN_AI_ATTRIBUTES = {
  PROVIDER_NAME: "gen_ai.provider.name",
  OPERATION_NAME: "gen_ai.operation.name",
  CONVERSATION_ID: "gen_ai.conversation.id",
  CAPABILITY_NAME: "gen_ai.capability.name",
  STEP_NAME: "gen_ai.step.name",
  TOOL_NAME: "gen_ai.tool.name",
  REQUEST_MODEL: "gen_ai.request.model",
  REQUEST_MAX_TOKENS: "gen_ai.request.max_tokens",
  REQUEST_TEMPERATURE: "gen_ai.request.temperature",
  REQUEST_TOP_P: "gen_ai.request.top_p",
  RESPONSE_MODEL: "gen_ai.response.model",
  RESPONSE_ID: "gen_ai.response.id",
  RESPONSE_FINISH_REASONS: "gen_ai.response.finish_reasons",
  USAGE_INPUT_TOKENS: "gen_ai.usage.input_tokens",
  USAGE_OUTPUT_TOKENS: "gen_ai.usage.output_tokens",
  USAGE_CACHED_INPUT_TOKENS: "gen_ai.usage.cached_input_tokens",
} as const;

export const COMMAND_CODE_ATTRIBUTES = {
  ORG_LOGIN: "cmd.org.login",
  ORG_ID: "cmd.org.id",
  COMMAND_NAME: "cmd.command.name",
  COMMAND_ARGS: "cmd.command.args",
  SESSION_PROJECT_HASH: "cmd.session.project_hash",
  SESSION_BRANCH_HASH: "cmd.session.branch_hash",
  ITERATION_NUMBER: "cmd.iteration.number",
  ITERATION_OUTCOME: "cmd.iteration.outcome",
  ITERATION_TERMINAL_ERROR_TYPE: "cmd.iteration.terminal_error_type",
  ITERATION_TERMINAL_ERROR_MESSAGE: "cmd.iteration.terminal_error_message",
  ITERATION_INITIAL_MESSAGE_COUNT: "cmd.iteration.initial_message_count",
  PAYLOAD_MESSAGE_COUNT: "cmd.payload.message_count",
  PAYLOAD_USER_MESSAGE_COUNT: "cmd.payload.user_message_count",
  PAYLOAD_ASSISTANT_MESSAGE_COUNT: "cmd.payload.assistant_message_count",
  PAYLOAD_TOOL_MESSAGE_COUNT: "cmd.payload.tool_message_count",
  PAYLOAD_ASSISTANT_WITH_TOOL_USE_COUNT:
    "cmd.payload.assistant_with_tool_use_count",
  PAYLOAD_TOOL_USE_COUNT: "cmd.payload.tool_use_count",
  PAYLOAD_TOOL_RESULT_COUNT: "cmd.payload.tool_result_count",
  PAYLOAD_ORPHAN_TOOL_USE_COUNT: "cmd.payload.orphan_tool_use_count",
  PAYLOAD_ORPHAN_TOOL_RESULT_COUNT: "cmd.payload.orphan_tool_result_count",
  PAYLOAD_LAST_MESSAGE_ROLE: "cmd.payload.last_message_role",
  API_ATTEMPT_NUMBER: "cmd.api.attempt.number",
  API_ATTEMPT_DELAY_MS_BEFORE: "cmd.api.attempt.delay_ms_before",
  API_ATTEMPT_STATUS: "cmd.api.attempt.status",
  API_ATTEMPT_HTTP_STATUS: "cmd.api.attempt.http_status",
  API_ATTEMPT_IS_RETRYABLE: "cmd.api.attempt.is_retryable",
  API_ATTEMPT_ERROR_TYPE: "cmd.api.attempt.error_type",
  API_ATTEMPT_ERROR_MESSAGE: "cmd.api.attempt.error_message",
  SANITIZE_UNMATCHED_COUNT: "cmd.sanitize.unmatched_count",
  SANITIZE_TOOL_NAMES: "cmd.sanitize.tool_names",
  SANITIZE_NEXT_MESSAGE_ROLE: "cmd.sanitize.next_message_role",
  ERROR_FINGERPRINT: "cmd.error.fingerprint",
  ERROR_COMPONENT: "cmd.error.component",
  ERROR_HEADING: "cmd.error.heading",
  ERROR_CODE: "cmd.error.code",
} as const;

export const TELEMETRY_LIMITS = {
  MAX_QUEUE_SIZE: 512,
  MAX_EXPORT_BATCH_SIZE: 128,
  SCHEDULED_DELAY_MILLIS: 500,
  EXPORT_TIMEOUT_MILLIS: 5000,
  BUFFER_TIMEOUT_MS: 2000,
} as const;

// Backward-compatible alias exports
export const Et = TRACING_DATASET;

// Compatibility no-op initializer
export function Ft(): void {}
