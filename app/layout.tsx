import type { Metadata } from "next";
import { schoolConfig } from "@/config/school.config";
import { TelemetryBeacon } from "@/components/telemetry-beacon";
import { AppToaster } from "@/components/app-toaster";
import "./globals.css";

export const metadata: Metadata = {
  title: `${schoolConfig.name} Varsity Sports Hub`,
  description: `Schedules, box scores, and stats for ${schoolConfig.name} varsity sports.`,
};

const THEME_SCRIPT = `
(function() {
  try {
    var stored = localStorage.getItem('theme');
    var isDark = stored === 'dark' || (!stored && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <TelemetryBeacon />
        {children}
        <AppToaster />
      </body>
    </html>
  );
}
