export const LICENSE_NAME = "CommandCode License";
export const LICENSE_SPDX = "Proprietary";

export const LICENSE_KEY_PREFIX = "cc_lic_";

export const LICENSE_STATUS = {
  ACTIVE: "active",
  EXPIRED: "expired",
  INVALID: "invalid",
  REVOKED: "revoked",
  SUSPENDED: "suspended",
  GRACE_PERIOD: "grace_period",
} as const;

export type LicenseStatus =
  (typeof LICENSE_STATUS)[keyof typeof LICENSE_STATUS];

export const LICENSE_VERIFICATION_CONSTANTS = {
  GRACE_PERIOD_DAYS: 7,
  HEARTBEAT_INTERVAL_MS: 1000 * 60 * 60 * 24, // 24 hours
  OFFLINE_CACHE_VALIDITY_MS: 1000 * 60 * 60 * 24 * 3, // 3 days
  CLOCK_SKEW_TOLERANCE_MS: 1000 * 60 * 5, // 5 minutes
  KEY_MIN_LENGTH: 16,
  KEY_MAX_LENGTH: 128,
} as const;

export const LICENSE_TIERS = {
  FREE: "free",
  INDIVIDUAL_GO: "individual-go",
  INDIVIDUAL_PRO: "individual-pro",
  INDIVIDUAL_MAX: "individual-max",
  INDIVIDUAL_ULTRA: "individual-ultra",
  TEAMS_PRO: "teams-pro",
  ENTERPRISE: "enterprise",
} as const;

export type LicenseTier =
  (typeof LICENSE_TIERS)[keyof typeof LICENSE_TIERS];

export interface LicenseVerificationResult {
  valid: boolean;
  status: LicenseStatus;
  tier?: LicenseTier;
  expiresAt?: string | null;
  message?: string;
}

export function isValidLicenseKeyFormat(key: string): boolean {
  if (!key || typeof key !== "string") {
    return false;
  }
  return (
    key.startsWith(LICENSE_KEY_PREFIX) &&
    key.length >= LICENSE_VERIFICATION_CONSTANTS.KEY_MIN_LENGTH &&
    key.length <= LICENSE_VERIFICATION_CONSTANTS.KEY_MAX_LENGTH
  );
}

// Backward-compatible alias export & no-op initializer
export function Zf(): void {}
