import type { Metadata } from "next";
import { schoolConfig } from "@/config/school.config";
import "./globals.css";

export const metadata: Metadata = {
  title: `${schoolConfig.name} Varsity Sports Hub`,
  description: `Schedules, box scores, and stats for ${schoolConfig.name} varsity sports.`,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
