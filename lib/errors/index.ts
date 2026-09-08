/**
 * DES-035: all errors flow through one family. Each subclass is a named
 * "appropriate conversion" (DES-015) carrying the HTTP status and the
 * user-safe message from its contract (contracts/*.md) — never the raw
 * internal `message`, which may contain details unsafe to show a visitor.
 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly httpStatus: number,
    public readonly userMessage: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class InvalidPinError extends AppError {
  constructor() {
    super(
      "PIN did not match or has been revoked",
      403,
      "This link is invalid or expired",
    );
  }
}

export class RateLimitedError extends AppError {
  constructor() {
    super(
      "Rate limit exceeded",
      429,
      "Too many attempts, try again in a few minutes",
    );
  }
}

export class EmptySubmissionError extends AppError {
  constructor() {
    super(
      "Submission contained no statistics",
      400,
      "Enter at least one statistic before submitting",
    );
  }
}

export class StatValidationError extends AppError {
  constructor(
    public readonly field: string,
    detail: string,
  ) {
    super(`Invalid value for stat field "${field}"`, 400, detail);
  }
}

export class TransactionAbortedError extends AppError {
  constructor() {
    super(
      "Database transaction aborted",
      409,
      "Something went wrong saving — nothing was saved, please try again",
    );
  }
}

export class ConnectionError extends AppError {
  constructor() {
    super(
      "Database connection failed",
      503,
      "We're having trouble loading this right now — please try again shortly",
    );
  }
}

export class RecordNotFoundError extends AppError {
  constructor(resource: string) {
    super(
      `${resource} not found`,
      404,
      "The requested item could not be found",
    );
  }
}

/** Share-card generation failed — the button hides itself, no user message shown. */
export class RenderError extends AppError {
  constructor() {
    super("Share-card render failed", 500, "");
  }
}

export class InvalidAdminSecretError extends AppError {
  constructor() {
    super("Admin secret did not match", 401, "Incorrect password");
  }
}

export class AISearchUnavailableError extends AppError {
  constructor() {
    super(
      "AI search provider error or quota exhausted",
      502,
      "Search is temporarily unavailable",
    );
  }
}

/**
 * Maps any thrown error to an API-safe `{ status, body }` pair. Unknown
 * (non-AppError) errors never leak their message to the client (SEC-002/
 * least-surprise) — they're logged by the caller and surfaced as a generic
 * 500 instead.
 */
export function toErrorResponse(error: unknown): {
  status: number;
  body: { error: string; message: string };
} {
  if (error instanceof AppError) {
    return {
      status: error.httpStatus,
      body: { error: error.name, message: error.userMessage },
    };
  }
  return {
    status: 500,
    body: { error: "InternalError", message: "Something went wrong" },
  };
}
