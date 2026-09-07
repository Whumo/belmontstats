import { headers } from "next/headers";

/** Vercel sets x-forwarded-for on every request; used for rate-limit keys and audit trail IP capture. */
export async function getClientIp(): Promise<string> {
  const headerList = await headers();
  const forwardedFor = headerList.get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() ?? "unknown";
}
