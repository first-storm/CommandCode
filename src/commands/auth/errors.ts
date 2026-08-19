/**
 * Error thrown when user cancels the login process.
 */
export class LoginCancelledError extends Error {
  constructor(message: string = "Login cancelled") {
    super(message);
    this.name = "LoginCancelledError";
  }
}

/**
 * Error thrown when authorization is denied by the user or provider.
 */
export class AuthorizationDeniedError extends Error {
  constructor(message: string = "Authorization denied") {
    super(message);
    this.name = "AuthorizationDeniedError";
  }
}

/**
 * Formats authentication error message for user display.
 */
export function formatAuthError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Unknown authentication error";
}

// Backward-compatible aliases for unrestored files
export {
  LoginCancelledError as iE,
  AuthorizationDeniedError as aE,
};
export function gE(): void {}
