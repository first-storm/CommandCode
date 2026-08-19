import {
  COMMAND_CODE_ATTRIBUTES as SHARED_COMMAND_CODE_ATTRIBUTES,
  GEN_AI_ATTRIBUTES as SHARED_GEN_AI_ATTRIBUTES,
  TELEMETRY_LIMITS,
  TRACING_SERVICE_NAME,
} from "../../../shared/src/constants/tracing.ts";

export const AXIOM_TRACES_ENDPOINT = "https://api.axiom.co/v1/traces";
export const AXIOM_TOKEN_PROD = "xaat-818bfed7-bc54-45bc-8bfa-d1198174064a";
export const AXIOM_TOKEN_STAGING = "xaat-fde9e569-4a3c-4994-aa0d-7a632332d220";
export const AXIOM_TOKEN_LOCAL = "xaat-add69148-8f73-4833-921d-bc843285c95f";
export const SERVICE_NAME = TRACING_SERVICE_NAME || "command-code-cli";

export const BUFFER_TIMEOUT_MS = TELEMETRY_LIMITS?.BUFFER_TIMEOUT_MS ?? 2000;
export const MAX_QUEUE_SIZE = TELEMETRY_LIMITS?.MAX_QUEUE_SIZE ?? 512;
export const MAX_EXPORT_BATCH_SIZE = TELEMETRY_LIMITS?.MAX_EXPORT_BATCH_SIZE ?? 128;
export const SCHEDULED_DELAY_MILLIS = TELEMETRY_LIMITS?.SCHEDULED_DELAY_MILLIS ?? 500;
export const EXPORT_TIMEOUT_MILLIS = TELEMETRY_LIMITS?.EXPORT_TIMEOUT_MILLIS ?? 5000;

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
  ...SHARED_GEN_AI_ATTRIBUTES,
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
  ...SHARED_COMMAND_CODE_ATTRIBUTES,
} as const;

export const TELEMETRY_CAPTURE_CONTENT_ENV = "COMMAND_CODE_TELEMETRY_CAPTURE_CONTENT";

export function isContentCaptureEnabled(): boolean {
  const envVal = process.env[TELEMETRY_CAPTURE_CONTENT_ENV];
  return envVal === "1" || envVal === "true";
}

// Backward-compatible alias exports
export const vt = AXIOM_TRACES_ENDPOINT;
export const Ct = AXIOM_TOKEN_PROD;
export const kt = AXIOM_TOKEN_STAGING;
export const Tt = AXIOM_TOKEN_LOCAL;
export const _t = SERVICE_NAME;
export const xt = BUFFER_TIMEOUT_MS;
export const At = MAX_QUEUE_SIZE;
export const Pt = MAX_EXPORT_BATCH_SIZE;
export const It = SCHEDULED_DELAY_MILLIS;
export const Nt = EXPORT_TIMEOUT_MILLIS;
export const Mt = GEN_AI_ATTRIBUTES;
export const Rt = COMMAND_CODE_ATTRIBUTES;
export const $t = TELEMETRY_CAPTURE_CONTENT_ENV;

export const __name = (e: any, value: string) =>
  Object.defineProperty(e, "name", {
    value,
    configurable: true,
  });

// Compatibility no-op initializer
export function wn(): void {}
