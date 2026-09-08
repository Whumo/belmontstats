import { redirect } from "next/navigation";
import { hasValidAdminSession } from "@/lib/auth/admin-session";
import { Logo } from "@/components/logo";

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
  return (
    <>
      <header className="border-b-2 border-maroon bg-navy px-4 py-3 text-white">
        <Logo size={32} />
      </header>
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">{children}</main>
    </>
  );
}
