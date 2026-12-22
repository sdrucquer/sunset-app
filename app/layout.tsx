import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";
import { CATCH_PROMPT } from "@/lib/install";
import KeepSettings from "@/components/KeepSettings";

// "Sunset" is a working title until the app has a real name.
const SITE = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Sunset",
  description: "Know when to leave to catch a good sunset nearby.",
  appleWebApp: { capable: true, title: "Sunset", statusBarStyle: "black" },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#17111F",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script dangerouslySetInnerHTML={{ __html: CATCH_PROMPT }} />
        <div className="phone">{children}</div>
        <KeepSettings />
        <div className="upright" aria-hidden="true">
          <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#FFC56B" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="8" y="3" width="8" height="14" rx="1.8" /><path d="M4 14.5a8.5 8.5 0 0 0 5 5.6M4 14.5l-1.4 2M4 14.5l2 1.2" /></svg>
          <span className="display">Turn your phone upright</span>
        </div>
      </body>
    </html>
  );
}
