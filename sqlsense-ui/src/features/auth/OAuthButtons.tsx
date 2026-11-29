"use client";

import { useEffect, useState } from "react";
import { getOAuthStartPath, OAuthProvider } from "@/features/auth/oauthClient";

interface OAuthButtonsProps {
  mode: "sign-in" | "sign-up";
  disabled?: boolean;
}

const PROVIDERS: Array<{ id: OAuthProvider; label: string }> = [
  { id: "github", label: "GITHUB" },
  { id: "google", label: "GOOGLE" },
];

export function OAuthButtons({ mode, disabled = false }: OAuthButtonsProps) {
  const [activeProvider, setActiveProvider] = useState<OAuthProvider | null>(
    null,
  );
  const verb = mode === "sign-in" ? "SIGN IN" : "SIGN UP";

  useEffect(() => {
    const handlePageShow = () => setActiveProvider(null);
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  const handleSocialAuth = (provider: OAuthProvider) => {
    setActiveProvider(provider);
    window.location.assign(getOAuthStartPath(provider));
  };

  return (
    <div className="space-y-3">
      {PROVIDERS.map(provider => {
        const isBusy = disabled || activeProvider !== null;
        const isCurrent = activeProvider === provider.id;

        return (
          <button
            key={provider.id}
            suppressHydrationWarning
            type="button"
            disabled={isBusy}
            onClick={() => handleSocialAuth(provider.id)}
            className="border-4 border-black bg-white text-black font-bold uppercase text-sm px-6 py-3 w-full transition-transform duration-150 ease-out cursor-pointer disabled:opacity-50"
            style={{ boxShadow: "8px 8px 0px #111111" }}
            onMouseEnter={e => {
              if (!isBusy) {
                (e.currentTarget as HTMLElement).style.boxShadow =
                  "4px 4px 0px #111111";
              }
            }}
            onMouseLeave={e => {
              if (!isBusy) {
                (e.currentTarget as HTMLElement).style.boxShadow =
                  "8px 8px 0px #111111";
              }
            }}
          >
            {isCurrent
              ? `REDIRECTING TO ${provider.label}...`
              : `${verb} WITH ${provider.label}`}
          </button>
        );
      })}
    </div>
  );
}
