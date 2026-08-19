import { z } from "zod";

export const INTERNAL_TEAM_FLAG = "--co";
export const INTERNAL_TEAM_DISABLE_FLAG = "--xco";

export const HEADERS = {
  INTERNAL_TEAM_FLAG_HEADER: `x-${INTERNAL_TEAM_FLAG.replace("--", "")}-flag`,
  OAUTH_TOKEN: "x-oauth-token",
  OAUTH_PROVIDER: "x-oauth-provider",
  PROJECT_SLUG: "x-project-slug",
  TASTE_LEARNING: "x-taste-learning",
  TASTE_USAGE: "x-taste-usage",
  CLI_ENVIRONMENT: "x-cli-environment",
  CLI_VERSION: "x-command-code-version",
  OSS_PRIMARY_PROVIDER: "x-oss-primary-provider",
  SESSION_ID: "x-session-id",
  SYSTEM_PROMPT_BREAKDOWN: "x-system-prompt-breakdown",
  CMD_ZDR: "x-cmd-zdr",
} as const;

export const API_ENDPOINTS = {
  V1: {
    CHAT_COMPLETIONS: "/provider/v1/chat/completions",
    MODELS: "/provider/v1/models",
    MESSAGES: "/provider/v1/messages",
  },
  ALPHA: {
    GENERATE: "/alpha/generate",
    WHOAMI: "/alpha/whoami",
    NAMESPACES: "/alpha/namespaces",
    AGENT: {
      GENERATE: "/alpha/agent/generate",
    },
    SANDBOX: {
      START: "/alpha/sandbox/start",
      STREAM: "/alpha/sandbox/stream",
      STATUS: "/alpha/sandbox/status",
      STOP: "/alpha/sandbox/stop",
      SESSIONS: "/alpha/sandbox/sessions",
    },
    SHARE: {
      CREATE: "/alpha/share/create",
      DELETE: "/alpha/share/delete",
      DATA: "/alpha/share/data",
      APPEND: "/alpha/share/append",
      CONNECT: "/alpha/share/connect",
    },
    DEVREL_THREAD: {
      CREATE: "/alpha/devrel-thread/create",
      DELETE: "/alpha/devrel-thread/delete",
      DATA: "/alpha/devrel-thread/data",
      UPDATE: "/alpha/devrel-thread/update",
    },
    TASTE: {
      GET: "/alpha/taste/:projectSlug",
      UPDATE: "/alpha/taste/:projectSlug/update",
      DELETE: "/alpha/taste/:projectSlug",
      LEARN: "/alpha/learn",
    },
    BILLING: {
      CREDITS: "/alpha/billing/credits",
      SUBSCRIPTIONS: "/alpha/billing/subscriptions",
    },
    USAGE: {
      SUMMARY: "/alpha/usage/summary",
    },
    LIFECYCLE_EVENTS: {
      TRACK: "/alpha/lifecycle-events",
    },
    COURSES_LEAD: "/alpha/courses-lead",
    CONVERSIONS: {
      TRACK: "/alpha/conversions/track",
    },
    CONSENT: {
      SET: "/alpha/consent/set",
    },
  },
  BETA: {
    TASTE: {
      PACKAGES: {
        UPLOAD: "/beta/taste/packages/:namespace",
        LIST: "/beta/taste/packages",
        GET: "/beta/taste/packages/:namespace/:packageName",
        FILES: "/beta/taste/packages/:namespace/:packageName/files",
        DOWNLOAD: "/beta/taste/packages/:namespace/:packageName/download",
        DELETE: "/beta/taste/packages/:namespace/:packageName",
      },
    },
  },
  INTERNAL: {
    ADMIN: {
      USERS: "/internal/admin/users",
      GRANT_CREDITS: "/internal/admin/grant-credits",
      ORGS: "/internal/admin/orgs",
      GRANT_ORG_CREDITS: "/internal/admin/grant-org-credits",
      ENTITY_TYPE: "/internal/admin/entity-type",
      BAN_USER: "/internal/admin/ban-user",
      BAN_ORG: "/internal/admin/ban-org",
      UNBAN_USER: "/internal/admin/unban-user",
      UNBAN_ORG: "/internal/admin/unban-org",
      DELETE_USER: "/internal/admin/delete-user",
      DELETE_ORG: "/internal/admin/delete-org",
      MIGRATE: {
        PLAN_IDS: "/internal/admin/migrations/plan-ids",
      },
    },
    PROFILE: {
      GET: "/internal/profile/:login",
      PACKAGES: "/internal/profile/:login/packages",
      PACKAGE_GET: "/internal/profile/:login/packages/:packageName",
      PACKAGE_DOWNLOAD:
        "/internal/profile/:login/packages/:packageName/download",
      FOLLOWERS: "/internal/profile/:login/followers",
      FOLLOWING: "/internal/profile/:login/following",
    },
    API_KEYS: {
      CREATE: "/internal/api-keys/create",
      LIST: "/internal/api-keys/list",
      DELETE: "/internal/api-keys/delete",
    },
    FINGERPRINT: {
      RECORD: "/internal/fingerprint/record",
    },
    BILLING: {
      CREDITS: {
        GET: "/internal/billing/credits",
      },
      CUSTOMERS: {
        GET: "/internal/billing/customers",
        UPSERT: "/internal/billing/customers",
        SETUP_INTENT: "/internal/billing/customers/setup-intent",
        PAYMENT_METHOD: "/internal/billing/customers/payment-method",
        SET_DEFAULT_PAYMENT_METHOD:
          "/internal/billing/customers/payment-method/set-default",
        INVOICES: "/internal/billing/customers/invoices",
      },
      CHECKOUT_ELIGIBILITY: "/internal/billing/checkout/eligibility",
      SUBSCRIPTIONS: {
        GET: "/internal/billing/subscriptions",
      },
      WEBHOOK: "/internal/billing/webhook",
    },
    ORGS: {
      LIST: "/internal/orgs",
      GET: "/internal/orgs/:login",
      CREATE: "/internal/orgs",
      UPDATE: "/internal/orgs/:id",
      DELETE: "/internal/orgs/:id",
      AVATAR: "/internal/orgs/:id/avatar",
      MEMBERS: {
        LIST: "/internal/orgs/:id/members",
        ADD: "/internal/orgs/:id/members",
        UPDATE: "/internal/orgs/:id/members/:userId",
        REMOVE: "/internal/orgs/:id/members/:userId",
      },
      INVITATIONS: {
        LIST: "/internal/orgs/:id/invitations",
        SEND: "/internal/orgs/:id/invitations",
        ACCEPT: "/internal/invitations/:token/accept",
        CANCEL: "/internal/invitations/:id",
      },
      FOLLOW: "/internal/orgs/:orgId/follow",
      FOLLOWERS: "/internal/orgs/:orgId/followers",
    },
    USER: {
      SETTINGS: "/internal/user/settings",
      AVATAR: "/internal/user/avatar",
      FOLLOW: "/internal/users/:userId/follow",
      FOLLOWERS: "/internal/users/:userId/followers",
      FOLLOWING: "/internal/users/:userId/following",
    },
    USAGE: {
      LIST: "/internal/usage",
      SUMMARY: "/internal/usage/summary",
      CHARTS: "/internal/usage/charts",
    },
    TASTE: {
      PACKAGES: {
        LIST: "/internal/taste/packages",
        BATCH: "/internal/taste/packages",
        GET: "/internal/taste/packages/:namespace/:packageName",
        FILES: "/internal/taste/packages/:namespace/:packageName/files",
        DOWNLOAD: "/internal/taste/packages/:namespace/:packageName/download",
        DELETE: "/internal/taste/packages/:namespace/:packageName",
        UPDATE: "/internal/taste/packages/:namespace/:packageName/update",
        STAR: "/internal/taste/packages/:namespace/:packageName/star",
        PIN: "/internal/taste/packages/:namespace/:packageName/pin",
      },
    },
  },
} as const;

export const API_ENDPOINT_PATTERNS = {
  ALPHA: {
    TASTE: {
      GET: new RegExp("/alpha/taste/[a-z0-9-]+"),
      UPDATE: new RegExp("/alpha/taste/[a-z0-9-]+/update"),
      DELETE: new RegExp("/alpha/taste/[a-z0-9-]+/rules/[a-z0-9-]+"),
      LIST: new RegExp("/alpha/taste/[a-z0-9-]+/rules"),
    },
    PACKAGES: {
      FILES: new RegExp("/alpha/v1/taste/packages/[a-zA-Z0-9_-]+/files"),
      GET: new RegExp("/alpha/v1/taste/packages/[a-zA-Z0-9_-]+"),
      DOWNLOAD: new RegExp("/alpha/v1/taste/packages/[a-zA-Z0-9_-]+/download"),
    },
  },
  BETA: {
    TASTE_PACKAGES: {
      UPLOAD: new RegExp("^/beta/taste/packages/[a-zA-Z0-9_-]+$"),
      FILES: new RegExp(
        "/beta/taste/packages/[a-zA-Z0-9_-]+/[a-zA-Z0-9_-]+/files",
      ),
      GET: new RegExp("/beta/taste/packages/[a-zA-Z0-9_-]+/[a-zA-Z0-9_-]+"),
      DOWNLOAD: new RegExp(
        "/beta/taste/packages/[a-zA-Z0-9_-]+/[a-zA-Z0-9_-]+/download",
      ),
    },
  },
  INTERNAL: {
    ORGS: {
      GET: new RegExp("/internal/orgs/[a-zA-Z0-9_-]+"),
      FOLLOW: new RegExp("/internal/orgs/[a-zA-Z0-9-]+/follow"),
      FOLLOWERS: new RegExp("/internal/orgs/[a-zA-Z0-9-]+/followers"),
    },
    USER: {
      FOLLOW: new RegExp("/internal/users/[a-zA-Z0-9-]+/follow"),
      FOLLOWERS: new RegExp("/internal/users/[a-zA-Z0-9-]+/followers"),
      FOLLOWING: new RegExp("/internal/users/[a-zA-Z0-9-]+/following"),
    },
    TASTE: {
      PACKAGES: {
        GET: new RegExp(
          "/internal/taste/packages/[a-zA-Z0-9_-]+/[a-zA-Z0-9_-]+",
        ),
        FILES: new RegExp(
          "/internal/taste/packages/[a-zA-Z0-9_-]+/[a-zA-Z0-9_-]+/files",
        ),
        DOWNLOAD: new RegExp(
          "/internal/taste/packages/[a-zA-Z0-9_-]+/[a-zA-Z0-9_-]+/download",
        ),
        UPDATE: new RegExp(
          "/internal/taste/packages/[a-zA-Z0-9_-]+/[a-zA-Z0-9_-]+/update",
        ),
        STAR: new RegExp(
          "/internal/taste/packages/[a-zA-Z0-9_-]+/[a-zA-Z0-9_-]+/star",
        ),
        PIN: new RegExp(
          "/internal/taste/packages/[a-zA-Z0-9_-]+/[a-zA-Z0-9_-]+/pin",
        ),
      },
    },
  },
} as const;

export const INTERNAL_PROFILE_PATTERNS = {
  INTERNAL: {
    PROFILE: {
      GET: new RegExp("/internal/profile/[a-zA-Z0-9_-]+"),
      PACKAGES: new RegExp("/internal/profile/[a-zA-Z0-9_-]+/packages"),
      FOLLOWING: new RegExp("/internal/profile/[a-zA-Z0-9_-]+/following"),
      FOLLOWERS: new RegExp("/internal/profile/[a-zA-Z0-9_-]+/followers"),
      PACKAGE_GET: new RegExp(
        "/internal/profile/[a-zA-Z0-9_-]+/packages/[a-zA-Z0-9_-]+",
      ),
      PACKAGE_DOWNLOAD: new RegExp(
        "/internal/profile/[a-zA-Z0-9_-]+/packages/[a-zA-Z0-9_-]+/download",
      ),
    },
  },
} as const;

export const COPILOT_HEADERS = {
  "User-Agent": "GitHubCopilotChat/0.35.0",
  "Editor-Version": "vscode/1.107.0",
  "Editor-Plugin-Version": "copilot-chat/0.35.0",
  "Copilot-Integration-Id": "vscode-chat",
} as const;

export const MODEL_PROVIDERS = {
  ANTHROPIC: "anthropic",
  OPENAI: "openai",
  BASETEN: "baseten",
  VERCEL_AI_GATEWAY: "vercel-ai-gateway",
  CLOUDFLARE_AI_GATEWAY: "cloudflare-ai-gateway",
  OPENROUTER: "openrouter",
} as const;

export type ModelProvider =
  (typeof MODEL_PROVIDERS)[keyof typeof MODEL_PROVIDERS];

export const SUPPORTED_OSS_PROVIDERS = [
  MODEL_PROVIDERS.VERCEL_AI_GATEWAY,
  MODEL_PROVIDERS.BASETEN,
  MODEL_PROVIDERS.CLOUDFLARE_AI_GATEWAY,
  MODEL_PROVIDERS.OPENROUTER,
] as const;

export const DEFAULT_OSS_PROVIDER = SUPPORTED_OSS_PROVIDERS[0];

export const PREMIUM_VERCEL_GATEWAY_MODELS = new Set<string>([
  "google/gemini-3.5-flash",
  "google/gemini-3.1-flash-lite",
]);

export interface ModelPricing {
  id: string;
  provider: string;
  category: "premium" | "opensource";
  promptCost: number;
  completionCost: number;
  cacheWrite5mCost: number;
  cacheWrite1hCost: number;
  cacheHitCost: number;
}

export const MODEL_PRICING: Record<string, ModelPricing[]> = {
  [MODEL_PROVIDERS.ANTHROPIC]: [
    {
      id: "anthropic:claude-sonnet-4-20250514",
      provider: "Anthropic",
      category: "premium",
      promptCost: 3,
      completionCost: 15,
      cacheWrite5mCost: 3.75,
      cacheWrite1hCost: 6,
      cacheHitCost: 0.3,
    },
    {
      id: "anthropic:claude-sonnet-4-5-20250929",
      provider: "Anthropic",
      category: "premium",
      promptCost: 3,
      completionCost: 15,
      cacheWrite5mCost: 3.75,
      cacheWrite1hCost: 6,
      cacheHitCost: 0.3,
    },
    {
      id: "anthropic:claude-opus-4-5-20251101",
      provider: "Anthropic",
      category: "premium",
      promptCost: 5,
      completionCost: 25,
      cacheWrite5mCost: 6.25,
      cacheWrite1hCost: 10,
      cacheHitCost: 0.5,
    },
    {
      id: "anthropic:claude-sonnet-4-6",
      provider: "Anthropic",
      category: "premium",
      promptCost: 3,
      completionCost: 15,
      cacheWrite5mCost: 3.75,
      cacheWrite1hCost: 6,
      cacheHitCost: 0.3,
    },
    {
      id: "anthropic:claude-opus-4-7",
      provider: "Anthropic",
      category: "premium",
      promptCost: 5,
      completionCost: 25,
      cacheWrite5mCost: 6.25,
      cacheWrite1hCost: 10,
      cacheHitCost: 0.5,
    },
    {
      id: "anthropic:claude-opus-4-6",
      provider: "Anthropic",
      category: "premium",
      promptCost: 5,
      completionCost: 25,
      cacheWrite5mCost: 6.25,
      cacheWrite1hCost: 10,
      cacheHitCost: 0.5,
    },
    {
      id: "anthropic:claude-haiku-4-5-20251001",
      provider: "Anthropic",
      category: "premium",
      promptCost: 1,
      completionCost: 5,
      cacheWrite5mCost: 1.25,
      cacheWrite1hCost: 2,
      cacheHitCost: 0.1,
    },
  ],
  [MODEL_PROVIDERS.OPENAI]: [
    {
      id: "openai:gpt-5.5",
      provider: "OpenAI",
      category: "premium",
      promptCost: 5,
      completionCost: 30,
      cacheWrite5mCost: 0,
      cacheWrite1hCost: 0,
      cacheHitCost: 0.5,
    },
    {
      id: "openai:gpt-5.4",
      provider: "OpenAI",
      category: "premium",
      promptCost: 2.5,
      completionCost: 15,
      cacheWrite5mCost: 0,
      cacheWrite1hCost: 0,
      cacheHitCost: 0.25,
    },
    {
      id: "openai:gpt-5.3-codex",
      provider: "OpenAI",
      category: "premium",
      promptCost: 2,
      completionCost: 8,
      cacheWrite5mCost: 0,
      cacheWrite1hCost: 0,
      cacheHitCost: 0.5,
    },
    {
      id: "openai:gpt-5.4-mini",
      provider: "OpenAI",
      category: "premium",
      promptCost: 0.75,
      completionCost: 4.5,
      cacheWrite5mCost: 0,
      cacheWrite1hCost: 0,
      cacheHitCost: 0.075,
    },
  ],
  [MODEL_PROVIDERS.BASETEN]: [
    {
      id: "baseten:zai-org/GLM-5",
      provider: "Baseten",
      category: "opensource",
      promptCost: 0.95,
      completionCost: 3.15,
      cacheWrite5mCost: 0,
      cacheWrite1hCost: 0,
      cacheHitCost: 0,
    },
    {
      id: "baseten:moonshotai/Kimi-K2.5",
      provider: "Baseten",
      category: "opensource",
      promptCost: 0.6,
      completionCost: 3,
      cacheWrite5mCost: 0,
      cacheWrite1hCost: 0,
      cacheHitCost: 0,
    },
    {
      id: "baseten:moonshotai/Kimi-K2.6",
      provider: "Baseten",
      category: "opensource",
      promptCost: 0.95,
      completionCost: 4,
      cacheWrite5mCost: 0,
      cacheWrite1hCost: 0,
      cacheHitCost: 0.16,
    },
    {
      id: "baseten:MiniMaxAI/MiniMax-M2.5",
      provider: "Baseten",
      category: "opensource",
      promptCost: 0.5,
      completionCost: 2,
      cacheWrite5mCost: 0,
      cacheWrite1hCost: 0,
      cacheHitCost: 0,
    },
  ],
  [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: [],
  [MODEL_PROVIDERS.OPENROUTER]: [],
};

export interface PlanCreditConfig {
  premium: number;
  opensource: number;
  total: number;
}

export const PLAN_CREDITS: Record<string, PlanCreditConfig> = {
  "individual-go": {
    premium: 0,
    opensource: 10,
    total: 10,
  },
  "individual-pro": {
    premium: 15,
    opensource: 15,
    total: 30,
  },
  "individual-max": {
    premium: 100,
    opensource: 50,
    total: 150,
  },
  "individual-ultra": {
    premium: 200,
    opensource: 100,
    total: 300,
  },
  "teams-pro": {
    premium: 40,
    opensource: 0,
    total: 40,
  },
} as const;

export const PLAN_DISPLAY_NAMES: Record<string, string> = {
  "individual-go": "Go",
  "individual-pro": "Pro",
  "individual-max": "Max",
  "individual-ultra": "Ultra",
  "teams-pro": "Teams Pro",
} as const;

export interface PlanCategoryConfig {
  allowedCategories: Array<"premium" | "opensource">;
  blockedModels?: string[];
}

export const PLAN_CONFIGS: Record<string, PlanCategoryConfig> = {
  "individual-go": {
    allowedCategories: ["opensource"],
  },
  "individual-pro": {
    allowedCategories: ["premium", "opensource"],
    blockedModels: [
      "anthropic:claude-opus-4-7",
      "anthropic:claude-opus-4-6",
      "anthropic:claude-opus-4-5-20251101",
    ],
  },
  "individual-max": {
    allowedCategories: ["premium", "opensource"],
  },
  "individual-ultra": {
    allowedCategories: ["premium", "opensource"],
  },
  "teams-pro": {
    allowedCategories: ["premium", "opensource"],
  },
} as const;

export const PLAN_HIERARCHY = [
  "individual-go",
  "individual-pro",
  "individual-max",
  "individual-ultra",
  "teams-pro",
] as const;

export const USAGE_ALERT_THRESHOLDS = [50, 75, 90] as const;

export const ORG_ROLES = z.enum(["owner", "admin", "member"]);

export const TASTE_ACTIONS = {
  LEARN_TASTE: "learn-taste",
  TASTE: "taste",
  TERMINAL_SETUP: "terminal-setup",
} as const;

export const PROMPT_LIMITS = {
  MAX_PROMPT_TOKENS: 25000,
  MAX_PROMPT_CHARS: 100000,
  DB_PROMPT_MAX_WORDS: 10,
} as const;

export const SPEC_CHAT_COMPLETE = "chatComplete";
export const SPEC_RESPONSES = "responses";

export interface ModelDefinition {
  id: string;
  provider: string;
  spec: string;
  label: string;
  name: string;
  description: string;
  reasoning?: boolean;
  reasoningEfforts?: string[];
  contextWindow?: number;
  vendorLabel?: string;
}

export const MODELS: Record<string, ModelDefinition> = {
  SONNET_4_6: {
    id: "claude-sonnet-4-6",
    provider: MODEL_PROVIDERS.ANTHROPIC,
    spec: SPEC_CHAT_COMPLETE,
    label: "Claude Sonnet 4.6",
    name: "Claude Sonnet 4.6",
    description: "best combo of speed & intelligence (recommended)",
    reasoningEfforts: ["low", "medium", "high", "xhigh", "max"],
    contextWindow: 1000000,
  },
  OPUS_4_7: {
    id: "claude-opus-4-7",
    provider: MODEL_PROVIDERS.ANTHROPIC,
    spec: SPEC_CHAT_COMPLETE,
    label: "Claude Opus 4.7",
    name: "Claude Opus 4.7",
    description: "most intelligent for agents and coding",
    reasoning: true,
    reasoningEfforts: ["low", "medium", "high", "xhigh", "max"],
    contextWindow: 1000000,
  },
  HAIKU_4_5: {
    id: "claude-haiku-4-5-20251001",
    provider: MODEL_PROVIDERS.ANTHROPIC,
    spec: SPEC_CHAT_COMPLETE,
    label: "Claude Haiku 4.5",
    name: "Claude Haiku 4.5",
    description: "fastest & most compact, great for quick tasks",
    contextWindow: 200000,
  },
  GPT_5_5: {
    id: "gpt-5.5",
    provider: MODEL_PROVIDERS.OPENAI,
    spec: SPEC_RESPONSES,
    label: "GPT-5.5",
    name: "GPT-5.5",
    description: "latest frontier model for general complex work",
    reasoning: true,
    reasoningEfforts: ["low", "medium", "high", "xhigh"],
  },
  GPT_5_4: {
    id: "gpt-5.4",
    provider: MODEL_PROVIDERS.OPENAI,
    spec: SPEC_RESPONSES,
    label: "GPT-5.4",
    name: "GPT-5.4",
    description: "frontier model for general complex work",
    reasoning: true,
    reasoningEfforts: ["low", "medium", "high", "xhigh"],
    contextWindow: 400000,
  },
  GPT_5_3_CODEX: {
    id: "gpt-5.3-codex",
    provider: MODEL_PROVIDERS.OPENAI,
    spec: SPEC_RESPONSES,
    label: "GPT-5.3 Codex",
    name: "GPT-5.3 Codex",
    description: "frontier coding model",
    reasoning: true,
    reasoningEfforts: ["low", "medium", "high", "xhigh"],
    contextWindow: 400000,
  },
  GPT_5_4_MINI: {
    id: "gpt-5.4-mini",
    provider: MODEL_PROVIDERS.OPENAI,
    spec: SPEC_RESPONSES,
    label: "GPT-5.4 Mini",
    name: "GPT-5.4 Mini",
    description: "fast, cost-effective model for everyday tasks",
    reasoning: true,
    reasoningEfforts: ["low", "medium", "high"],
    contextWindow: 400000,
  },
  KIMI_K2_6: {
    id: "moonshotai/Kimi-K2.6",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "Kimi K2.6",
    name: "Kimi K2.6",
    description: "long-horizon coding with vision",
    contextWindow: 256000,
  },
  KIMI_K2_5: {
    id: "moonshotai/Kimi-K2.5",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "Kimi K2.5",
    name: "Kimi K2.5",
    description: "multimodal frontend coding",
    contextWindow: 256000,
  },
  GLM_5_1: {
    id: "zai-org/GLM-5.1",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "GLM-5.1",
    name: "GLM-5.1",
    description: "long-horizon autonomous coding agent",
  },
  GLM_5: {
    id: "zai-org/GLM-5",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "GLM-5",
    name: "GLM-5",
    description: "multi-mode thinking & long-range planning",
    contextWindow: 200000,
  },
  MINIMAX_M2_7: {
    id: "MiniMaxAI/MiniMax-M2.7",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "MiniMax M2.7",
    name: "MiniMax M2.7",
    description: "end-to-end software engineering agent",
  },
  MINIMAX_M2_5: {
    id: "MiniMaxAI/MiniMax-M2.5",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "MiniMax M2.5",
    name: "MiniMax M2.5",
    description: "cross-platform full-stack agentic dev",
    contextWindow: 200000,
  },
  DEEPSEEK_V4_PRO: {
    id: "deepseek/deepseek-v4-pro",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "DeepSeek V4 Pro",
    name: "DeepSeek V4 Pro",
    description: "hybrid-attention long-context reasoning",
    reasoning: true,
    reasoningEfforts: ["high", "max"],
    contextWindow: 1000000,
  },
  DEEPSEEK_V4_FLASH: {
    id: "deepseek/deepseek-v4-flash",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "DeepSeek V4 Flash",
    name: "DeepSeek V4 Flash",
    description: "fast hybrid-attention reasoning",
    reasoning: true,
    reasoningEfforts: ["high", "max"],
    contextWindow: 1000000,
  },
  QWEN_3_6_MAX_PREVIEW: {
    id: "Qwen/Qwen3.6-Max-Preview",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "Qwen 3.6 Max Preview",
    name: "Qwen 3.6 Max Preview",
    description: "vibe coding & efficient agent execution",
    reasoning: true,
  },
  QWEN_3_6_PLUS: {
    id: "Qwen/Qwen3.6-Plus",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "Qwen 3.6 Plus",
    name: "Qwen 3.6 Plus",
    description: "agentic coding & reasoning",
    reasoning: true,
  },
  QWEN_3_7_MAX: {
    id: "Qwen/Qwen3.7-Max",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "Qwen 3.7 Max",
    name: "Qwen 3.7 Max",
    description: "frontier coding & long-horizon agent execution",
    reasoning: true,
    contextWindow: 1000000,
  },
  STEP_3_5_FLASH: {
    id: "stepfun/Step-3.5-Flash",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "Step 3.5 Flash",
    name: "Step 3.5 Flash",
    description: "fast sparse-MoE agentic reasoning",
    reasoning: true,
    contextWindow: 1000000,
  },
  XIAOMI_MIMO_V2_5_PRO: {
    id: "xiaomi/mimo-v2.5-pro",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "MiMo V2.5 Pro",
    name: "MiMo V2.5 Pro",
    description: "high-capability long-context agentic coding",
    contextWindow: 1000000,
  },
  XIAOMI_MIMO_V2_5: {
    id: "xiaomi/mimo-v2.5",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "MiMo V2.5",
    name: "MiMo V2.5",
    description: "efficient long-context agentic coding",
    contextWindow: 1000000,
  },
  GEMINI_3_5_FLASH: {
    id: "google/gemini-3.5-flash",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "Gemini 3.5 Flash",
    name: "Gemini 3.5 Flash",
    description: "Pro-level coding proficiency, parallel agentic execution",
    vendorLabel: "Google",
    reasoning: true,
    reasoningEfforts: ["low", "medium", "high"],
    contextWindow: 1000000,
  },
  GEMINI_3_1_FLASH_LITE: {
    id: "google/gemini-3.1-flash-lite",
    provider: DEFAULT_OSS_PROVIDER,
    spec: SPEC_CHAT_COMPLETE,
    label: "Gemini 3.1 Flash Lite",
    name: "Gemini 3.1 Flash Lite",
    description: "high-volume workhorse model with implicit caching",
    vendorLabel: "Google",
    reasoning: true,
    reasoningEfforts: ["low", "medium", "high"],
    contextWindow: 1000000,
  },
} as const;

export interface OssModelMapping {
  canonicalId: string;
  providers: Record<string, string>;
}

export const OSS_MODEL_MAPPINGS: OssModelMapping[] = [
  {
    canonicalId: "zai-org/GLM-5",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "zai/glm-5",
      [MODEL_PROVIDERS.BASETEN]: "zai-org/GLM-5",
    },
  },
  {
    canonicalId: "zai-org/GLM-5.1",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "zai/glm-5.1",
    },
  },
  {
    canonicalId: "moonshotai/Kimi-K2.5",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "moonshotai/kimi-k2.5",
      [MODEL_PROVIDERS.BASETEN]: "moonshotai/Kimi-K2.5",
      [MODEL_PROVIDERS.CLOUDFLARE_AI_GATEWAY]: "workers-ai/@cf/moonshotai/kimi-k2.5",
    },
  },
  {
    canonicalId: "moonshotai/Kimi-K2.6",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "moonshotai/kimi-k2.6",
      [MODEL_PROVIDERS.BASETEN]: "moonshotai/Kimi-K2.6",
      [MODEL_PROVIDERS.CLOUDFLARE_AI_GATEWAY]: "workers-ai/@cf/moonshotai/kimi-k2.6",
    },
  },
  {
    canonicalId: "MiniMaxAI/MiniMax-M2.5",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "minimax/minimax-m2.5",
      [MODEL_PROVIDERS.BASETEN]: "MiniMaxAI/MiniMax-M2.5",
    },
  },
  {
    canonicalId: "deepseek/deepseek-v4-pro",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "deepseek/deepseek-v4-pro",
    },
  },
  {
    canonicalId: "deepseek/deepseek-v4-flash",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "deepseek/deepseek-v4-flash",
    },
  },
  {
    canonicalId: "Qwen/Qwen3.6-Max-Preview",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "alibaba/qwen-3.6-max-preview",
    },
  },
  {
    canonicalId: "Qwen/Qwen3.6-Plus",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "alibaba/qwen3.6-plus",
    },
  },
  {
    canonicalId: "Qwen/Qwen3.7-Max",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "alibaba/qwen3.7-max",
    },
  },
  {
    canonicalId: "MiniMaxAI/MiniMax-M2.7",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "minimax/minimax-m2.7",
    },
  },
  {
    canonicalId: "stepfun/Step-3.5-Flash",
    providers: {
      [MODEL_PROVIDERS.OPENROUTER]: "stepfun/step-3.5-flash",
    },
  },
  {
    canonicalId: "xiaomi/mimo-v2.5-pro",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "xiaomi/mimo-v2.5-pro",
    },
  },
  {
    canonicalId: "xiaomi/mimo-v2.5",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "xiaomi/mimo-v2.5",
    },
  },
  {
    canonicalId: "google/gemini-3.5-flash",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "google/gemini-3.5-flash",
    },
  },
  {
    canonicalId: "google/gemini-3.1-flash-lite",
    providers: {
      [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "google/gemini-3.1-flash-lite",
    },
  },
];

export const MODEL_ALIASES: Record<string, string> = {
  "claude-sonnet-4-20250514": MODELS.SONNET_4_6.id,
  "claude-sonnet-4-5-20250929": MODELS.SONNET_4_6.id,
  "claude-opus-4-5-20251101": MODELS.OPUS_4_7.id,
  "claude-opus-4-6": MODELS.OPUS_4_7.id,
  "claude-haiku-4-5": MODELS.HAIKU_4_5.id,
};

export const DEFAULT_MODEL_ID = MODELS.KIMI_K2_5.id;

export const PROVIDER_DISPLAY_NAMES: Record<string, string> = {
  [MODEL_PROVIDERS.ANTHROPIC]: "Anthropic",
  [MODEL_PROVIDERS.OPENAI]: "OpenAI",
  [MODEL_PROVIDERS.BASETEN]: "Open Source",
  [MODEL_PROVIDERS.VERCEL_AI_GATEWAY]: "Open Source",
};

export const PROVIDER_DISPLAY_ORDER = [
  "Anthropic",
  "OpenAI",
  "Google",
  "Open Source",
] as const;

export interface AuthProviderConfig {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  supportedModelProviders: string[];
  requiresAuth: boolean;
  visibleInCoMode: boolean;
  visibleInNormalMode: boolean;
  showProviderLabelInSelector: boolean;
}

export const AUTH_PROVIDERS: Record<string, AuthProviderConfig> = {
  "command-code": {
    id: "command-code",
    label: "Command Code",
    shortLabel: "cmd",
    description: "recommended",
    supportedModelProviders: [
      MODEL_PROVIDERS.ANTHROPIC,
      MODEL_PROVIDERS.OPENAI,
      MODEL_PROVIDERS.BASETEN,
      MODEL_PROVIDERS.VERCEL_AI_GATEWAY,
    ],
    requiresAuth: false,
    visibleInCoMode: true,
    visibleInNormalMode: true,
    showProviderLabelInSelector: true,
  },
  anthropic: {
    id: "anthropic",
    label: "Anthropic",
    shortLabel: "anth",
    description: "Claude Pro/Max",
    supportedModelProviders: [MODEL_PROVIDERS.ANTHROPIC],
    requiresAuth: true,
    visibleInCoMode: true,
    visibleInNormalMode: false,
    showProviderLabelInSelector: false,
  },
  "github-copilot": {
    id: "github-copilot",
    label: "GitHub Copilot",
    shortLabel: "copilot",
    description: "Copilot subscription",
    supportedModelProviders: [
      MODEL_PROVIDERS.ANTHROPIC,
      MODEL_PROVIDERS.OPENAI,
    ],
    requiresAuth: true,
    visibleInCoMode: true,
    visibleInNormalMode: false,
    showProviderLabelInSelector: true,
  },
  codex: {
    id: "codex",
    label: "ChatGPT (Codex)",
    shortLabel: "codex",
    description: "ChatGPT Pro/Plus subscription",
    supportedModelProviders: [MODEL_PROVIDERS.OPENAI],
    requiresAuth: true,
    visibleInCoMode: true,
    visibleInNormalMode: false,
    showProviderLabelInSelector: false,
  },
};

export interface ModelGroup {
  providerId: string;
  label: string;
  models: ModelDefinition[];
}

export function getModelCategory({
  provider,
  model,
}: {
  provider: string;
  model: string;
}): "premium" | "opensource" | null {
  if (provider === MODEL_PROVIDERS.VERCEL_AI_GATEWAY) {
    if (PREMIUM_VERCEL_GATEWAY_MODELS.has(model)) {
      return "premium";
    }
    return "opensource";
  }
  if (
    provider === MODEL_PROVIDERS.CLOUDFLARE_AI_GATEWAY ||
    provider === MODEL_PROVIDERS.OPENROUTER
  ) {
    return "opensource";
  }
  const pricingList = MODEL_PRICING[provider];
  if (!pricingList) {
    return null;
  }
  const fullId = `${provider}:${model}`;
  const match = pricingList.find((item) => item.id === fullId);
  return match?.category ?? null;
}

export function getPlanDisplayName(plan: string): string {
  return plan
    .replace("individual-", "")
    .replace("teams-", "Teams ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function getMinimumPlanForModel({
  fullModelId,
  category,
}: {
  fullModelId: string;
  category: "premium" | "opensource" | string;
}): string | null {
  for (const planName of PLAN_HIERARCHY) {
    const config = PLAN_CONFIGS[planName];
    if (!config) {
      continue;
    }
    const isCategoryAllowed = config.allowedCategories.includes(
      category as "premium" | "opensource",
    );
    const isBlocked = config.blockedModels?.includes(fullModelId) ?? false;
    if (isCategoryAllowed && !isBlocked) {
      return planName;
    }
  }
  return null;
}

export function buildModelGroups(mode: "co" | "normal" | string): ModelGroup[] {
  const allModels = Object.values(MODELS);
  const groups: ModelGroup[] = [];
  for (const provider of Object.values(AUTH_PROVIDERS)) {
    const isVisible =
      mode === "co" ? provider.visibleInCoMode : provider.visibleInNormalMode;
    if (!isVisible) {
      continue;
    }
    const matchedModels = allModels.filter((model) =>
      provider.supportedModelProviders.includes(model.provider),
    );
    if (matchedModels.length > 0) {
      groups.push({
        providerId: provider.id,
        label: provider.label,
        models: matchedModels,
      });
    }
  }
  return groups;
}

export const CO_MODE_MODEL_GROUPS = buildModelGroups("co");
export const NORMAL_MODE_MODEL_GROUPS = buildModelGroups("normal");

export const DEFAULT_IGNORE_PATTERNS = [
  "**/node_modules/**",
  "**/dist/**",
  "**/build/**",
  "**/.git/**",
  "**/.svn/**",
  "**/.hg/**",
  "**/coverage/**",
  "**/*.log",
  "**/tmp/**",
  "**/temp/**",
  "**/.DS_Store",
  "**/Thumbs.db",
  "**/*.tmp",
  "**/*.cache",
] as const;

export const PROMPT_COMPACT_CONFIG = {
  TIER_1_THRESHOLD: 0.5,
  TIER_2_THRESHOLD: 0.8,
  TIER_3_THRESHOLD: 0.9,
  TIER_1_KEEP_COUNT: 20,
  TIER_2_KEEP_COUNT: 10,
  KEEP_RECENT_TOKENS: 30000,
} as const;

// Backward-compatible alias exports
export const Ut = INTERNAL_TEAM_FLAG;
export const jt = INTERNAL_TEAM_DISABLE_FLAG;
export const qt = HEADERS;
export const Bt = API_ENDPOINTS;
export const zt = API_ENDPOINT_PATTERNS;
export const Ht = INTERNAL_PROFILE_PATTERNS;
export const Gt = COPILOT_HEADERS;
export const Wt = MODEL_PROVIDERS;
export const Vt = SUPPORTED_OSS_PROVIDERS;
export const Qt = DEFAULT_OSS_PROVIDER;
export const Kt = PREMIUM_VERCEL_GATEWAY_MODELS;
export const Yt = MODEL_PRICING;
export const Jt = PLAN_CREDITS;
export const Xt = PLAN_DISPLAY_NAMES;
export const Zt = PLAN_CONFIGS;
export const en = PLAN_HIERARCHY;
export const tn = USAGE_ALERT_THRESHOLDS;
export const nn = TASTE_ACTIONS;
export const rn = PROMPT_LIMITS;
export const on = SPEC_CHAT_COMPLETE;
export const sn = SPEC_RESPONSES;
export const an = MODELS;
export const ln = OSS_MODEL_MAPPINGS;
export const cn = MODEL_ALIASES;
export const un = DEFAULT_MODEL_ID;
export const dn = PROVIDER_DISPLAY_NAMES;
export const mn = PROVIDER_DISPLAY_ORDER;
export const pn = AUTH_PROVIDERS;
export const gn = CO_MODE_MODEL_GROUPS;
export const hn = NORMAL_MODE_MODEL_GROUPS;
export const fn = DEFAULT_IGNORE_PATTERNS;
export const yn = PROMPT_COMPACT_CONFIG;

// Compatibility no-op initializer
export function bn(): void {}
