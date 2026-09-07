import { redirect } from "next/navigation";
import { hasValidAdminSession } from "@/lib/auth/admin-session";

/**
 * Wraps every admin route except /admin/login (a sibling outside this
 * route group) — guarding the login page against itself would infinite-
 * redirect. Route groups don't affect the URL: /admin/games still resolves
 * via app/admin/(protected)/games/page.tsx.
 */
export default async function ProtectedAdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const validSession = await hasValidAdminSession();
  if (!validSession) {
    redirect("/admin/login");
  }
  return <>{children}</>;
}
