import React from "react";
import {
  MODELS,
  getModelCategory,
} from "../../../shared/src/constants.ts";
import {
  createBashEntry,
  createErrorEntry,
  createInfoEntry,
  getRandomLLMStatus,
  FeedItem,
} from "../../types/feed.ts";
import { getAuthKey } from "../../utils/auth/auth-file.ts";
import { clearConsole } from "../../utils/clear-console.ts";
import { getAuthenticatedEntity } from "../../utils/get-entity.ts";
import {
  clearModelOverride,
  setSelectedModel,
} from "../../utils/user-config.ts";

export type SubmitRole = "user" | "bash" | string;
export type SubmitResult = "completed" | "skipped" | "queued" | "error" | "interrupted";

export interface QueuedMessage {
  input: string;
  displayMessage?: string;
  isAutomated?: boolean;
  hiddenMessages?: string[];
}

export interface GetBillingLinkOptions {
  billingLink?: string;
  setBillingLink: (link: string) => void;
}

export interface ApplyPremiumCreditsFallbackOptions {
  contextEngineRef: React.RefObject<any>;
}

export interface HandleSubmitOptions {
  role?: SubmitRole;
  input: string;
  images?: any[];
  ideContext?: any;
  ideHint?: any;
  displayMessage?: string;
  isAutomated?: boolean;
  hiddenMessages?: string[];
  feed: FeedItem[];
  setFeed: React.Dispatch<React.SetStateAction<FeedItem[]>> | ((feed: FeedItem[] | ((prev: FeedItem[]) => FeedItem[])) => void);
  isCmdCodeBusy: boolean;
  setIsCmdCodeBusy: (busy: boolean) => void;
  setQueuedMessages: React.Dispatch<React.SetStateAction<QueuedMessage[]>> | ((fn: (prev: QueuedMessage[]) => QueuedMessage[]) => void);
  setStatus: (status: string) => void;
  setInteractionTokens: (tokens: number) => void;
  updateStatus?: any;
  setUpdateStatus?: (status: any) => void;
  billingLink?: string;
  setBillingLink: (link: string) => void;
  currentModel?: string;
  premiumCreditsExhausted?: boolean;
  setPremiumCreditsExhausted?: (exhausted: boolean) => void;
  setCurrentModel?: (model: string) => void;
  contextEngineRef: React.RefObject<any>;
  isSubmittingRef: React.MutableRefObject<boolean>;
  setInput: (input: string) => void;
  setStaticKey: React.Dispatch<React.SetStateAction<number>> | ((fn: (prev: number) => number) => void);
  executeBash: (
    command: string,
    onFeedUpdate: (feed: FeedItem[]) => void,
    onComplete: () => void,
  ) => Promise<void>;
}

/**
 * Checks if the given model ID belongs to a premium tier.
 */
export function isModelPremium(modelId: string): boolean {
  const model = Object.values(MODELS).find((m) => m.id === modelId);
  return (
    !!model &&
    getModelCategory({
      provider: model.provider,
      model: modelId,
    }) === "premium"
  );
}

/**
 * Automatically falls back to the standard Kimi K2 model when premium credits are exhausted.
 */
export function applyPremiumCreditsFallback({
  contextEngineRef,
}: ApplyPremiumCreditsFallbackOptions): string {
  const fallbackModelId = MODELS.KIMI_K2_5.id;
  clearModelOverride();
  setSelectedModel({
    model: fallbackModelId,
  });
  contextEngineRef.current
    ?.getSessionManager()
    .saveSessionMeta({
      model: fallbackModelId,
    })
    .catch(() => {});
  return fallbackModelId;
}

/**
 * Resolves the billing link for the authenticated user or organization.
 */
export async function getBillingLink({
  billingLink,
  setBillingLink,
}: GetBillingLinkOptions): Promise<string | undefined> {
  if (billingLink) {
    return billingLink;
  }
  try {
    const authKey = await getAuthKey();
    if (!authKey) {
      return;
    }
    const entity = await getAuthenticatedEntity();
    if (authKey.startsWith("user_")) {
      const link = `https://commandcode.ai/${entity.user.userName}/settings/billing`;
      setBillingLink(link);
      return link;
    }
    if (entity.org) {
      const link = `https://commandcode.ai/${entity.org.login}/settings/billing`;
      setBillingLink(link);
      return link;
    }
  } catch {
    return "https://commandcode.ai/settings/billing";
  }
}

/**
 * Main submission handler for terminal prompt input, supporting bash execution,
 * queued messages, slash command execution, and AI context engine dispatch.
 */
export async function handleSubmit({
  role,
  input,
  images,
  ideContext,
  ideHint,
  displayMessage,
  isAutomated,
  hiddenMessages,
  feed,
  setFeed,
  isCmdCodeBusy,
  setIsCmdCodeBusy,
  setQueuedMessages,
  setStatus,
  setInteractionTokens,
  updateStatus,
  setUpdateStatus,
  billingLink,
  setBillingLink,
  currentModel,
  premiumCreditsExhausted,
  setPremiumCreditsExhausted,
  setCurrentModel,
  contextEngineRef,
  isSubmittingRef,
  setInput,
  setStaticKey,
  executeBash,
}: HandleSubmitOptions): Promise<SubmitResult> {
  if (!input.length) {
    return "skipped";
  }

  if (updateStatus) {
    setUpdateStatus?.(null);
  }

  setInteractionTokens(0);

  // Direct bash command execution
  if (role === "bash") {
    if (isSubmittingRef.current) {
      return "skipped";
    }
    isSubmittingRef.current = true;
    const bashEntry = createBashEntry(input);
    setFeed([...feed, bashEntry]);
    setInput("");
    await executeBash(
      input,
      (newFeed) => {
        setFeed(newFeed);
      },
      () => {
        clearConsole();
        setStaticKey((k) => k + 1);
      },
    );
    isSubmittingRef.current = false;
    return "completed";
  }

  // Queue prompt if agent is currently busy
  if (isCmdCodeBusy) {
    setQueuedMessages((prev) => [
      ...prev,
      {
        input,
        displayMessage,
        isAutomated,
        hiddenMessages,
      },
    ]);
    setInput("");
    return "queued";
  }

  if (isSubmittingRef.current) {
    return "skipped";
  }

  isSubmittingRef.current = true;
  setIsCmdCodeBusy(true);
  setStatus(getRandomLLMStatus());
  setInput("");

  let hasError = false;

  if (premiumCreditsExhausted && currentModel && isModelPremium(currentModel)) {
    hasError = true;
    setStatus("Premium credits exhausted");
    setFeed((prev) => [
      ...prev,
      createInfoEntry(
        "Premium model requests already consumed. Pick a standard model instead.\nRun /upgrade to check plans or /extra to buy on-demand credits",
      ),
    ]);
    setIsCmdCodeBusy(false);
    isSubmittingRef.current = false;
    return "error";
  }

  try {
    if (contextEngineRef.current) {
      const extraOptions =
        isAutomated || hiddenMessages
          ? {
              ...(isAutomated ? { isAutomated: true } : {}),
              ...(hiddenMessages ? { hiddenMessages } : {}),
            }
          : undefined;

      await contextEngineRef.current.sendMessage(
        input,
        images,
        ideContext,
        displayMessage,
        extraOptions,
        ideHint,
      );
      return "completed";
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "An unexpected error occurred";
    const name = err instanceof Error ? err.name : "";
    const code =
      err !== null &&
      typeof err === "object" &&
      "code" in err &&
      typeof (err as Record<string, unknown>).code === "string"
        ? (err as Record<string, unknown>).code
        : "";

    if (
      message === "Interrupted by user" ||
      message.toLowerCase().includes("interrupt") ||
      message.toLowerCase().includes("abort") ||
      name === "InterruptedError" ||
      name === "AbortError" ||
      code === "ECONNABORTED"
    ) {
      hasError = true;
      return "interrupted";
    }

    hasError = true;

    if (message === "Insufficient credits") {
      setStatus("Insufficient credits");
      const billingUrl = await getBillingLink({
        billingLink,
        setBillingLink,
      });
      const errorText = `You have insufficient credits to make this request. Please purchase more credits to continue using Command Code here: ${billingUrl}`;
      setFeed((prev) => [...prev, createErrorEntry(errorText)]);
      return "error";
    }

    if (message === "Premium credits exhausted") {
      setPremiumCreditsExhausted?.(true);
      const fallbackModel = applyPremiumCreditsFallback({
        contextEngineRef,
      });
      setCurrentModel?.(fallbackModel);
      clearConsole();
      setStaticKey((k) => k + 1);
      setStatus("Switched to Kimi K2");
      setFeed((prev) => [
        ...prev,
        createInfoEntry(
          "Auto switched model to Kimi K2. Plan Premium requests used.\n`/upgrade` plan or buy `/extra` on-demand credits",
        ),
      ]);
      return "error";
    }

    if (message.startsWith("Model not in plan:")) {
      const modelDetail = message.slice(19);
      setStatus("Model not available");
      setFeed((prev) => [
        ...prev,
        createInfoEntry(`${modelDetail}\nRun /upgrade to check plans or /extra to buy on-demand credits`),
      ]);
      return "error";
    }

    setStatus("Error");
    setFeed((prev) => [...prev, createErrorEntry(message)]);
    return "error";
  } finally {
    setIsCmdCodeBusy(false);
    if (!hasError) {
      setStatus("Ready...");
    }
    isSubmittingRef.current = false;
  }

  return "skipped";
}

// Backward-compatibility initialization export
export function OE(): void {}
