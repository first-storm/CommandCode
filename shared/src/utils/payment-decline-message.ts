export const PAYMENT_DECLINE_REASONS: Record<string, string> = {
  insufficient_funds:
    "The transaction was declined due to insufficient funds. Please use a different card or check your account balance.",
  lost_card:
    "The card has been reported lost. Please use a different payment method.",
  stolen_card:
    "The card has been reported stolen. Please use a different payment method.",
  expired_card:
    "The card has expired. Please update your card expiration date or use another payment method.",
  incorrect_cvc:
    "The CVC/CVV security code is incorrect. Please re-enter your card security code.",
  processing_error:
    "An error occurred while processing your card. Please try again in a few moments.",
  incorrect_number:
    "The card number entered is invalid. Please check the card number and try again.",
  card_declined:
    "Your card was declined by your bank. Please check with your bank or try a different payment method.",
  do_not_honor:
    "Your bank declined this transaction. Please contact your bank or use a different card.",
  transaction_not_allowed:
    "This transaction is not allowed for your card type. Please try a different card.",
  currency_not_supported:
    "The currency is not supported by your payment card. Please use a card that supports USD transactions.",
  card_velocity_exceeded:
    "You have exceeded the balance or transaction limit on your card. Please contact your bank.",
  fraudulent:
    "The payment was flagged by fraud prevention systems. Please contact support or use another payment method.",
  generic_decline:
    "Your payment could not be processed. Please verify your billing details or try a different card.",
  pickup_card:
    "Your bank requested that this card not be used. Please use a different card.",
  restricted_card:
    "Your card has restrictions preventing this charge. Please contact your card issuer.",
  try_again_later:
    "The payment network is temporarily unavailable. Please try again shortly.",
};

export interface FormatPaymentDeclineOptions {
  declineCode?: string | null;
  rawMessage?: string | null;
  defaultMessage?: string;
}

export function formatPaymentDeclineMessage(
  declineCodeOrOptions?: string | FormatPaymentDeclineOptions | null,
  rawMessage?: string | null,
): string {
  let declineCode: string | undefined;
  let raw: string | undefined;
  let defaultMsg =
    "Your payment was declined. Please check your card details or try a different payment method.";

  if (typeof declineCodeOrOptions === "string") {
    declineCode = declineCodeOrOptions;
    raw = rawMessage ?? undefined;
  } else if (declineCodeOrOptions && typeof declineCodeOrOptions === "object") {
    declineCode = declineCodeOrOptions.declineCode ?? undefined;
    raw = declineCodeOrOptions.rawMessage ?? undefined;
    if (declineCodeOrOptions.defaultMessage) {
      defaultMsg = declineCodeOrOptions.defaultMessage;
    }
  }

  if (declineCode && PAYMENT_DECLINE_REASONS[declineCode.toLowerCase()]) {
    return PAYMENT_DECLINE_REASONS[declineCode.toLowerCase()];
  }

  if (raw && raw.trim().length > 0) {
    return raw.trim();
  }

  return defaultMsg;
}

export function isRetryableDecline(declineCode?: string | null): boolean {
  if (!declineCode) {
    return true;
  }
  const nonRetryable = new Set([
    "lost_card",
    "stolen_card",
    "fraudulent",
    "pickup_card",
    "restricted_card",
  ]);
  return !nonRetryable.has(declineCode.toLowerCase());
}

// Backward-compatible alias export & no-op initializer
export function Wf(): void {}
