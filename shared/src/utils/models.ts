import { an, cn, dn, ln, mn, Yt } from "../constants.ts";

export type ReasoningEffort = "low" | "medium" | "high" | "xhigh" | "max";

export interface ModelDefinition {
  id: string;
  provider: string;
  spec: string;
  label: string;
  name: string;
  description: string;
  reasoning?: boolean;
  reasoningEfforts?: ReasoningEffort[];
  contextWindow?: number;
  vendorLabel?: string;
}

export type ModelOption = ModelDefinition;

export interface ModelPricing {
  id: string;
  provider: string;
  category: "premium" | "opensource";
  promptCost: number;
  completionCost: number;
  cacheWrite5mCost?: number;
  cacheWrite1hCost?: number;
  cacheHitCost?: number;
}

export interface OssModelMapping {
  canonicalId: string;
  providers: Record<string, string>;
}

export interface ModelGroup {
  label: string;
  models: ModelDefinition[];
}

export const DEFAULT_CONTEXT_WINDOW = 200000;
export const DEFAULT_CONTEXT_LIMIT = DEFAULT_CONTEXT_WINDOW;
export const Br = DEFAULT_CONTEXT_WINDOW;

export const DATE_SUFFIX_REGEX = /[-@]\d{8}$/;
export const zr = DATE_SUFFIX_REGEX;

export const WORKERS_AI_PREFIX = "workers-ai/@cf/";
export const Hr = WORKERS_AI_PREFIX;

/**
 * Returns supported reasoning efforts for a given model ID, or null if not supported.
 */
export function getSupportedEfforts(modelId: string): ReasoningEffort[] | null {
  return findModelById(modelId)?.reasoningEfforts ?? null;
}

/**
 * Checks whether a given model supports reasoning effort configuration.
 */
export function modelSupportsReasoningEffort(modelId: string): boolean {
  return getSupportedEfforts(modelId) !== null;
}

/**
 * Retrieves the context window token limit for a model.
 */
export function getContextLimit(modelId: string): number {
  const canonicalId = getCanonicalModelId(modelId);
  return findModelById(canonicalId)?.contextWindow ?? DEFAULT_CONTEXT_WINDOW;
}

/**
 * Alias for getContextLimit.
 */
export function getModelContextLimit(modelId: string): number {
  return getContextLimit(modelId);
}

/**
 * Finds a model definition by its exact ID from the registered models catalog.
 */
export function findModelById(modelId: string): ModelDefinition | undefined {
  return Object.values(an as Record<string, ModelDefinition>).find(
    (m) => m.id === modelId
  );
}

/**
 * Finds a model definition by its ID or canonical alias.
 */
export function findModel(modelId: string): ModelDefinition | undefined {
  const canonicalId = getCanonicalModelId(modelId);
  return findModelById(canonicalId) ?? findModelById(modelId);
}

/**
 * Returns all available model definitions.
 */
export function getAllModelOptions(): ModelDefinition[] {
  return Object.values(an as Record<string, ModelDefinition>);
}

/**
 * Gets the display group label for a model (e.g. "Anthropic", "OpenAI", "Google", "Open Source").
 */
export function getModelGroupLabel(model: ModelDefinition): string {
  return (
    model.vendorLabel ??
    (dn as Record<string, string>)[model.provider] ??
    model.provider
  );
}

/**
 * Groups models by their vendor/provider label in display order.
 */
export function groupModelsByDisplayOrder(
  models: ModelDefinition[]
): ModelGroup[] {
  const groupMap = new Map<string, ModelDefinition[]>();
  for (const model of models) {
    const label = getModelGroupLabel(model);
    const list = groupMap.get(label) ?? [];
    list.push(model);
    groupMap.set(label, list);
  }

  const orderedLabels = [
    ...(mn as unknown as string[]).filter((l) => groupMap.has(l)),
    ...[...groupMap.keys()].filter(
      (l) => !(mn as unknown as string[]).includes(l)
    ),
  ];

  return orderedLabels.map((label) => ({
    label,
    models: groupMap.get(label) ?? [],
  }));
}

/**
 * Returns all model groups organized according to standard display order.
 */
export function getModelGroupsInOrder(): ModelGroup[] {
  return groupModelsByDisplayOrder(getAllModelOptions());
}

/**
 * Resolves a model ID or alias to a known registered model ID if valid.
 */
export function resolveKnownModelId(modelId: string): string | undefined {
  const canonicalId = getCanonicalModelId(modelId);
  if (findModelById(canonicalId)) {
    return canonicalId;
  }
  return undefined;
}

/**
 * Checks if an open-source model mapping entry matches a given query ID.
 */
export function ossEntryMatches(
  entry: OssModelMapping,
  queryId: string
): boolean {
  const queryLower = queryId.toLowerCase();
  return (
    entry.canonicalId.toLowerCase() === queryLower ||
    Object.values(entry.providers).some(
      (p) => typeof p === "string" && p.toLowerCase() === queryLower
    )
  );
}

/**
 * Attempts to resolve a canonical model ID from aliases or OSS model mappings.
 */
export function tryResolveCanonical(modelId: string): string | undefined {
  const normalized = (
    (cn as Record<string, string>)[modelId.toLowerCase()] ?? modelId
  ).toLowerCase();
  const directMatch = Object.values(an as Record<string, ModelDefinition>).find(
    (m) => m.id.toLowerCase() === normalized
  );
  if (directMatch) {
    return directMatch.id;
  }
  const ossMatch = (ln as OssModelMapping[]).find((entry) =>
    ossEntryMatches(entry, normalized)
  );
  return ossMatch?.canonicalId;
}

/**
 * Gets the canonical model ID from any model identifier string (handling prefixes, date suffixes, aliases).
 */
export function getCanonicalModelId(modelId: string): string {
  if (!modelId) {
    return modelId;
  }
  const strippedPrefix = modelId.startsWith(WORKERS_AI_PREFIX)
    ? modelId.slice(WORKERS_AI_PREFIX.length)
    : modelId;
  const canonical = tryResolveCanonical(strippedPrefix);
  if (canonical) {
    return canonical;
  }
  const strippedDate = strippedPrefix.replace(DATE_SUFFIX_REGEX, "");
  if (strippedDate === strippedPrefix) {
    return strippedPrefix;
  }
  return tryResolveCanonical(strippedDate) ?? strippedPrefix;
}

/**
 * Returns the human-readable display name of a model.
 */
export function getModelDisplayName(modelId: string): string {
  const canonicalId = getCanonicalModelId(modelId);
  const model = Object.values(an as Record<string, ModelDefinition>).find(
    (m) => m.id === canonicalId
  );
  return model?.name ?? modelId;
}

/**
 * Formats a model display name.
 */
export function formatModelDisplayName(modelId: string): string {
  return getModelDisplayName(modelId);
}

/**
 * Retrieves pricing metadata for a given model ID and provider.
 */
export function getModelPricing(
  modelId: string,
  provider?: string
): ModelPricing | undefined {
  if (provider && Yt && (Yt as Record<string, ModelPricing[]>)[provider]) {
    const list = (Yt as Record<string, ModelPricing[]>)[provider];
    const match = list.find(
      (p) =>
        p.id === modelId ||
        p.id === `${provider}:${modelId}` ||
        p.id.endsWith(`:${modelId}`)
    );
    if (match) return match;
  }
  if (Yt) {
    for (const pList of Object.values(
      Yt as Record<string, ModelPricing[]>
    )) {
      if (Array.isArray(pList)) {
        const match = pList.find(
          (p) =>
            p.id === modelId ||
            p.id.endsWith(`:${modelId}`) ||
            p.id === getCanonicalModelId(modelId)
        );
        if (match) return match;
      }
    }
  }
  return undefined;
}

/**
 * Legacy initialization stub for backwards compatibility.
 */
export function Xr(): void {}
