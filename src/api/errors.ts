export interface APIErrorOptions {
  message?: string;
  cause?: Error;
}

export class APIError extends Error {
  status?: number;
  headers?: Record<string, string | string[] | undefined>;
  error?: any;
  code?: string;
  param?: string;
  type?: string;
  request_id?: string;

  constructor(
    status?: number,
    error?: any,
    message?: string,
    headers?: Record<string, string | string[] | undefined>,
  ) {
    super(APIError.makeMessage(status, error, message));
    this.name = this.constructor.name;
    this.status = status;
    this.headers = headers;
    this.request_id = headers?.["lb-request-id"] as string | undefined;
    this.error = error;
    this.code = error?.code;
    if (error?.status != null) {
      this.status = error.status;
    }
  }

  static makeMessage(status?: number, error?: any, message?: string): string {
    const errorMsg = error?.message
      ? typeof error.message === "string"
        ? error.message
        : JSON.stringify(error.message)
      : error
        ? JSON.stringify(error)
        : message;

    if (status && errorMsg) {
      return `${status} ${errorMsg}`;
    }
    if (status) {
      return `${status} status code (no body)`;
    }
    return errorMsg || "(no status code or body)";
  }

  static generate(
    status?: number,
    errorBody?: any,
    message?: string,
    headers?: Record<string, string | string[] | undefined>,
  ): APIError {
    if (!status) {
      return new APIConnectionError({
        cause: errorBody instanceof Error ? errorBody : undefined,
      });
    }

    const error = errorBody?.error ?? errorBody;

    switch (status) {
      case 400:
        return new BadRequestError(status, error, message, headers);
      case 401:
        return new AuthenticationError(status, error, message, headers);
      case 403:
        return new PermissionDeniedError(status, error, message, headers);
      case 404:
        return new NotFoundError(status, error, message, headers);
      case 409:
        return new ConflictError(status, error, message, headers);
      case 422:
        return new UnprocessableEntityError(status, error, message, headers);
      case 429:
        return new RateLimitError(status, error, message, headers);
      default:
        if (status >= 500) {
          return new InternalServerError(status, error, message, headers);
        }
        return new APIError(status, error, message, headers);
    }
  }
}

export class APIConnectionError extends APIError {
  override status = undefined;

  constructor({ message, cause }: APIErrorOptions = {}) {
    super(undefined, undefined, message || "Connection error.", undefined);
    if (cause) {
      this.cause = cause;
    }
  }
}

export class BadRequestError extends APIError {
  override status = 400;
}

export class AuthenticationError extends APIError {
  override status = 401;
}

export class PermissionDeniedError extends APIError {
  override status = 403;
}

export class NotFoundError extends APIError {
  override status = 404;
}

export class ConflictError extends APIError {
  override status = 409;
}

export class UnprocessableEntityError extends APIError {
  override status = 422;
}

export class RateLimitError extends APIError {
  override status = 429;
}

export class InternalServerError extends APIError {}

// Backward compatibility exports
export const Ts = APIError;
export const _s = APIConnectionError;
export const xs = BadRequestError;
export const As = AuthenticationError;
export const Ps = PermissionDeniedError;
export const Is = NotFoundError;
export const Ns = ConflictError;
export const Ms = UnprocessableEntityError;
export const Rs = RateLimitError;
export const $s = InternalServerError;
export function Fs(): void {}
