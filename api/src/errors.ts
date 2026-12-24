export type ErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "UNPROCESSABLE"
  | "RATE_LIMITED"
  | "INTERNAL";

const STATUS: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE: 422,
  RATE_LIMITED: 429,
  INTERNAL: 500,
};

export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details: unknown;

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = STATUS[code];
    this.details = details;
  }
}

export const badRequest = (m: string, d?: unknown) => new ApiError("BAD_REQUEST", m, d);
export const unauthorized = (m = "Authentication required.") => new ApiError("UNAUTHORIZED", m);
export const forbidden = (m = "شما مجوز انجام این عملیات را ندارید.") => new ApiError("FORBIDDEN", m);
export const notFound = (m = "Resource not found.") => new ApiError("NOT_FOUND", m);
export const conflict = (m: string) => new ApiError("CONFLICT", m);
export const unprocessable = (m: string, d?: unknown) => new ApiError("UNPROCESSABLE", m, d);
