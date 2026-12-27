"use client";

import "./globals.css";
import { StatusPageView } from "@/components/StatusPageView";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="antialiased bg-[#f7f4ee] text-[#1f1b16]">
        <StatusPageView
          status="500"
          onAction={() => reset()}
          secondaryLabel="Go Home"
          secondaryHref="/"
        />
      </body>
    </html>
  );
}
