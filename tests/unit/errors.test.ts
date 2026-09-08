import { describe, expect, it } from "vitest";
import {
  AISearchUnavailableError,
  ConnectionError,
  EmptySubmissionError,
  InvalidAdminSecretError,
  InvalidPinError,
  RateLimitedError,
  RecordNotFoundError,
  RenderError,
  StatValidationError,
  TransactionAbortedError,
  toErrorResponse,
} from "@/lib/errors";

describe("toErrorResponse", () => {
  it.each([
    [new InvalidPinError(), 403, "This link is invalid or expired"],
    [
      new RateLimitedError(),
      429,
      "Too many attempts, try again in a few minutes",
    ],
    [
      new EmptySubmissionError(),
      400,
      "Enter at least one statistic before submitting",
    ],
    [
      new StatValidationError("goals", "Goals must be 0 or more"),
      400,
      "Goals must be 0 or more",
    ],
    [
      new TransactionAbortedError(),
      409,
      "Something went wrong saving — nothing was saved, please try again",
    ],
    [
      new ConnectionError(),
      503,
      "We're having trouble loading this right now — please try again shortly",
    ],
    [
      new RecordNotFoundError("Game"),
      404,
      "The requested item could not be found",
    ],
    [new InvalidAdminSecretError(), 401, "Incorrect password"],
    [new AISearchUnavailableError(), 502, "Search is temporarily unavailable"],
  ])(
    "maps %o to status %i with the contract's user message",
    (error, status, message) => {
      const { status: mappedStatus, body } = toErrorResponse(error);
      expect(mappedStatus).toBe(status);
      expect(body.message).toBe(message);
      expect(body.error).toBe(error.name);
    },
  );

  it("hides RenderError's message (button just disappears, no user-facing text)", () => {
    const { status, body } = toErrorResponse(new RenderError());
    expect(status).toBe(500);
    expect(body.message).toBe("");
  });

  it("never leaks an unknown error's internal message", () => {
    const { status, body } = toErrorResponse(
      new Error("stack trace with secrets"),
    );
    expect(status).toBe(500);
    expect(body.message).toBe("Something went wrong");
    expect(body.message).not.toContain("secrets");
  });
});
