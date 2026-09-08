import { SiteHeader } from "./site-header";

export default function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <SiteHeader />
      <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">{children}</div>
    </>
  );
}
