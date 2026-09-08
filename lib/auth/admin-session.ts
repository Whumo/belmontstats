import crypto from "node:crypto";
import { cookies } from "next/headers";
import { InvalidAdminSecretError } from "@/lib/errors";
import { constantTimeEqual } from "@/lib/auth/hash";

/**
 * research.md #1: a single admin secret + httpOnly signed session cookie —
 * no session table, since there's exactly one administrator. Rotating
 * ADMIN_SECRET invalidates every existing session at once.
 */
const COOKIE_NAME = "admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function requireAdminSecret(): string {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) {
    throw new Error("ADMIN_SECRET environment variable is required");
  }
  return secret;
}

function sign(payload: string): string {
  return crypto
    .createHmac("sha256", requireAdminSecret())
    .update(payload)
    .digest("hex");
}

/** Verifies `providedSecret` and, on success, issues the session cookie. */
export async function createAdminSession(
  providedSecret: string,
): Promise<void> {
  if (!constantTimeEqual(providedSecret, requireAdminSecret())) {
    throw new InvalidAdminSecretError();
  }
  const issuedAt = Date.now().toString();
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, `${issuedAt}.${sign(issuedAt)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: "/",
  });
}

/** Checked at both the `/admin` layout and each route handler/action (defense in depth). */
export async function hasValidAdminSession(): Promise<boolean> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(COOKIE_NAME)?.value;
  if (!raw) {
    return false;
  }
  const [issuedAt, signature] = raw.split(".");
  if (!issuedAt || !signature) {
    return false;
  }
  const expected = sign(issuedAt);
  if (expected.length !== signature.length) {
    return false;
  }
  const signatureValid = crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expected),
  );
  const ageMs = Date.now() - Number(issuedAt);
  const withinMaxAge = ageMs >= 0 && ageMs <= SESSION_MAX_AGE_SECONDS * 1000;
  return signatureValid && withinMaxAge;
}

export async function destroyAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
