import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { StartupLoader3D } from "@/components/StartupLoader3D";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/features/auth/AuthContext";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#1f1b16",
};

export const metadata: Metadata = {
  title: "SQLSense — Read SQL queries in plain English",
  description:
    "Parse SELECT queries locally in your browser into plain-English explanations, clause breakdowns, logical execution order, and optimization checks.",
  applicationName: "SQLSense",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SQLSense",
  },
  openGraph: {
    title: "SQLSense — Read SQL queries in plain English",
    description:
      "Parse SELECT queries locally in your browser into plain-English explanations, clause breakdowns, logical execution order, and optimization checks.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${ibmPlexSans.variable} ${ibmPlexMono.variable}`}
    >
      <body className="antialiased">
        <AuthProvider>
          <TooltipProvider>
            <StartupLoader3D />
            <Toaster />
            {children}
          </TooltipProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
