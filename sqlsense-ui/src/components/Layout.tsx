"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { InstallAppButton } from "@/components/InstallAppButton";
import { NetworkStatusStrip } from "@/components/NetworkStatusStrip";
import { useAuth } from "@/features/auth/AuthContext";

interface LayoutProps {
  children: React.ReactNode;
  currentPage?: string;
}

export default function Layout({ children, currentPage }: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, signOut } = useAuth();

  const navItems = [
    { label: "Workbench", path: "/" },
    { label: "Examples", path: "/examples" },
    { label: "Practice", path: "/practice" },
    { label: "Dashboard", path: "/dashboard" },
    { label: "History", path: "/history" },
    { label: "About", path: "/about" },
  ];

  const isActive = (path: string) => currentPage === path;

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-[#1f1b16] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[rgba(31,27,22,0.1)] bg-[#fdfbf7]/95 backdrop-blur-sm">
        <div className="container flex items-center justify-between h-16">
          {/* Logo */}
          <Link
            href="/"
            aria-label="SQLSense home"
            className="flex items-center hover:opacity-85 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/40 rounded-md px-1 -ml-1"
          >
            <Image
              src="/logo.png"
              alt="SQLSense"
              width={154}
              height={28}
              unoptimized
              priority
              className="h-6 sm:h-7 w-auto"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1"
          >
            {navItems.map(item => (
              <Link
                key={item.path}
                href={item.path}
                className={`h-9 px-2.5 lg:px-3.5 inline-flex items-center rounded-lg text-[14px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/40 ${
                  isActive(item.path)
                    ? "bg-[#efe9df] text-[#1f1b16]"
                    : "text-[#5e554a] hover:text-[#1f1b16] hover:bg-[#efe9df]/60"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Desktop Install & Auth Actions */}
          <div className="hidden md:flex items-center gap-2">
            <InstallAppButton />
            {user ? (
              <>
                <Link
                  href="/account"
                  title="Account settings, email OTP & account deletion"
                  className={`font-mono text-xs px-2.5 py-1.5 rounded-md max-w-[160px] lg:max-w-[200px] truncate border transition-colors duration-150 ${
                    isActive("/account")
                      ? "bg-[#1d4ed8] text-white border-[#1d4ed8]"
                      : "text-[#5e554a] bg-[#efe9df] border-[rgba(31,27,22,0.08)] hover:border-[#1d4ed8] hover:text-[#1d4ed8]"
                  }`}
                >
                  {user.email || user.fullName}
                </Link>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="btn-secondary h-9 px-3.5 text-[14px]"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="h-9 px-3 inline-flex items-center text-[14px] font-medium text-[#5e554a] hover:text-[#1f1b16] transition-colors duration-150 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/40"
                >
                  Sign in
                </Link>
                <Link href="/sign-up" className="btn-primary h-9 px-3.5 text-[14px]">
                  Sign up
                </Link>
              </>
            )}
          </div>

          {/* Mobile Install & Menu Actions */}
          <div className="flex items-center gap-1.5 md:hidden">
            <InstallAppButton compact />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(prev => !prev)}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[#5e554a] hover:text-[#1f1b16] hover:bg-[#efe9df]/70 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/40"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Menu className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[rgba(31,27,22,0.1)] bg-[#fdfbf7]"
          >
            <div className="container py-4 flex flex-col gap-1">
              {navItems.map(item => (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`h-10 px-3 flex items-center rounded-lg text-[14px] font-medium transition-colors duration-150 ${
                    isActive(item.path)
                      ? "bg-[#efe9df] text-[#1f1b16]"
                      : "text-[#5e554a] hover:text-[#1f1b16] hover:bg-[#efe9df]/60"
                  }`}
                >
                  {item.label}
                </Link>
              ))}

              <div className="mt-3 pt-3 border-t border-[rgba(31,27,22,0.1)] flex flex-col gap-2">
                <InstallAppButton className="w-full h-10 text-[14px]" />
                {user ? (
                  <>
                    <Link
                      href="/account"
                      onClick={() => setMobileMenuOpen(false)}
                      className={`px-3 py-2 rounded-lg font-mono text-xs break-all border transition-colors ${
                        isActive("/account")
                          ? "bg-[#1d4ed8] text-white border-[#1d4ed8]"
                          : "bg-[#efe9df]/60 text-[#5e554a] border-[rgba(31,27,22,0.08)] hover:text-[#1f1b16]"
                      }`}
                    >
                      {user.email || user.fullName} — Account settings
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        signOut();
                        setMobileMenuOpen(false);
                      }}
                      className="btn-secondary h-10 px-4 text-[14px] w-full"
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/sign-in"
                      onClick={() => setMobileMenuOpen(false)}
                      className="h-10 px-3 flex items-center justify-center rounded-lg text-[14px] font-medium text-[#5e554a] hover:text-[#1f1b16] hover:bg-[#efe9df]/60 transition-colors duration-150"
                    >
                      Sign in
                    </Link>
                    <Link
                      href="/sign-up"
                      onClick={() => setMobileMenuOpen(false)}
                      className="btn-primary h-10 px-4 text-[14px] w-full"
                    >
                      Sign up
                    </Link>
                  </>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>

      <NetworkStatusStrip />

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-[rgba(31,27,22,0.1)] bg-[#fdfbf7] mt-auto">
        <div className="container py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-[rgba(31,27,22,0.08)]">
            <div>
              <div className="mb-3">
                <Image
                  src="/logo.png"
                  alt="SQLSense"
                  width={132}
                  height={24}
                  unoptimized
                  className="h-6 w-auto"
                />
              </div>
              <p className="text-[14px] text-[#5e554a] leading-relaxed max-w-xs">
                Browser-side SQL explanation workbench for reading SELECT
                queries, execution order, and optimization checks.
              </p>
            </div>

            <div>
              <h4 className="text-[13px] font-medium text-[#7b7266] mb-3">
                Navigation
              </h4>
              <ul className="space-y-2 text-[14px] text-[#5e554a]">
                <li>
                  <Link
                    href="/"
                    className="hover:text-[#1f1b16] transition-colors duration-150"
                  >
                    Workbench
                  </Link>
                </li>
                <li>
                  <Link
                    href="/examples"
                    className="hover:text-[#1f1b16] transition-colors duration-150"
                  >
                    Examples
                  </Link>
                </li>
                <li>
                  <Link
                    href="/practice"
                    className="hover:text-[#1f1b16] transition-colors duration-150"
                  >
                    Practice (300)
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard"
                    className="hover:text-[#1f1b16] transition-colors duration-150"
                  >
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link
                    href="/about"
                    className="hover:text-[#1f1b16] transition-colors duration-150"
                  >
                    About
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy"
                    className="hover:text-[#1f1b16] transition-colors duration-150"
                  >
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms"
                    className="hover:text-[#1f1b16] transition-colors duration-150"
                  >
                    Terms
                  </Link>
                </li>
                <li>
                  <Link
                    href="/status"
                    className="hover:text-[#1f1b16] transition-colors duration-150"
                  >
                    System states
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-[13px] font-medium text-[#7b7266] mb-3">
                Author
              </h4>
              <p className="text-[14px] font-medium text-[#1f1b16]">
                Prosun Banerjee
              </p>
              <p className="text-[13px] text-[#5e554a] mt-1">
                <a
                  href="mailto:prosunbanerjee8@gmail.com"
                  className="hover:text-[#1d4ed8] transition-colors duration-150"
                >
                  prosunbanerjee8@gmail.com
                </a>
              </p>
              <div className="flex items-center gap-4 mt-3 text-[13px] text-[#5e554a]">
                <a
                  href="https://probanjee.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#1f1b16] transition-colors duration-150"
                >
                  Portfolio
                </a>
                <a
                  href="https://github.com/probanjee"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#1f1b16] transition-colors duration-150"
                >
                  GitHub
                </a>
                <a
                  href="https://www.linkedin.com/in/prosun-banerjee-545942293/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#1f1b16] transition-colors duration-150"
                >
                  LinkedIn
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-[13px] text-[#7b7266]">
            <p>&copy; 2026 SQLSense. MIT License.</p>
            <p>
              I know guys, this isn't a bug. It's just my dark mode addiction
              taking a day off
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
