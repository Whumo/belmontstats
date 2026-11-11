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

/** FR-031/FR-047: the 4 auto-synced sports have no from-scratch entry — only a stats_synced game is ever editable. */
export class EntryNotEligibleError extends AppError {
  constructor() {
    super(
      "This game's status does not allow stat entry",
      403,
      "This game cannot be edited",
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

export class EmptyNameError extends AppError {
  constructor() {
    super("Roster entry name was empty", 400, "Name required");
  }
}

export class InvalidGradeError extends AppError {
  constructor() {
    super("Grade must be 9-12", 400, "Grade must be 9-12");
  }
}

export class EmptyOpponentError extends AppError {
  constructor() {
    super("Opponent name was empty", 400, "Opponent name is required");
  }
}

export class DuplicateGameError extends AppError {
  constructor() {
    super(
      "A game already exists for this team, date, and opponent",
      409,
      "A game already exists for this team, date, and opponent",
    );
  }
}

export class InvalidClassYearError extends AppError {
  constructor(min: number, max: number) {
    super(
      `Class year must be between ${min} and ${max}`,
      400,
      `Enter a graduation year between ${min} and ${max}`,
    );
  }
}

export class InvalidSportError extends AppError {
  constructor() {
    super(
      "Sport/gender combination not in schoolConfig",
      400,
      "That sport/gender combination isn't configured yet",
    );
  }
}

export class DuplicateTeamError extends AppError {
  constructor() {
    super(
      "A team for this sport/gender/season already exists",
      409,
      "This team already exists for that season",
    );
  }
}

export class SyncInProgressError extends AppError {
  constructor() {
    super(
      "A sync for this source is already running",
      409,
      "A sync for this source is already running — try again in a moment",
    );
  }
}

export class SourceUnreachableError extends AppError {
  constructor(sourceName: string) {
    super(
      `Could not reach ${sourceName}`,
      502,
      `Couldn't reach ${sourceName} — try again later`,
    );
  }
}

export class SourceParseError extends AppError {
  constructor(sourceName: string) {
    super(
      `${sourceName}'s page format could not be parsed`,
      502,
      `${sourceName}'s page format has changed and couldn't be read`,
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
