"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth, useTheme, useToast } from "@/context/AppProviders";
import { safeImgSrc } from "@/lib/constants";
import {
  CloseIcon,
  CrownIcon,
  MenuIcon,
  MoonIcon,
  SunIcon,
} from "@/components/Icons";

const DEFAULT_LOGO = encodeURI("/pizza logo.jpg");

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarFailedSrc, setAvatarFailedSrc] = useState<string>("");

  const rawAvatar = user?.image?.trim() ? safeImgSrc(user.image, "") : "";
  const showAvatarImg = Boolean(rawAvatar && avatarFailedSrc !== rawAvatar);

  const initials = (user?.name || user?.email || "U")
    .trim()
    .charAt(0)
    .toUpperCase();

  function handleLogout() {
    logout();
    setMobileOpen(false);
    toast.info("Signed out successfully.");
    router.push("/login");
  }

  const navLinks = [
    { href: "/", label: "Home", active: pathname === "/" },
    {
      href: "/browse",
      label: "Browse Pizzas",
      active: pathname?.startsWith("/browse") || pathname?.startsWith("/product"),
    },
    ...(user
      ? [
          {
            href: "/dashboard",
            label: "Dashboard",
            active: pathname?.startsWith("/dashboard"),
          },
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-red-100 bg-white/92 backdrop-blur-md dark:border-red-950/60 dark:bg-[#140B0A]/92">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand Logo + Title */}
        <Link href="/" className="flex items-center gap-3">
          <img
            src={DEFAULT_LOGO}
            alt="CAMPI'S PIZZA Logo"
            className="h-11 w-11 rounded-xl border border-red-200 object-cover shadow-xs dark:border-red-900/60 sm:h-12 sm:w-12"
          />
          <div>
            <span className="block font-serif text-lg font-extrabold tracking-tight text-stone-900 dark:text-stone-100 sm:text-xl">
              CAMPI&apos;S PIZZA
            </span>
            <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-red-600 dark:text-red-400">
              Artisan Pizza Market
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-5 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm font-semibold transition ${
                link.active
                  ? "text-red-600 dark:text-red-400"
                  : "text-stone-700 hover:text-red-600 dark:text-stone-300 dark:hover:text-red-400"
              }`}
            >
              {link.label}
            </Link>
          ))}

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            title={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 transition hover:border-red-300 hover:text-red-600 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-red-800 dark:hover:text-red-400"
          >
            {theme === "dark" ? (
              <SunIcon className="h-4 w-4 text-amber-400" />
            ) : (
              <MoonIcon className="h-4 w-4" />
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard"
                className="flex items-center gap-2.5 rounded-full border border-red-200/80 bg-red-50/50 py-1 pl-1 pr-3 transition hover:border-red-500 dark:border-red-900/60 dark:bg-red-950/30 dark:hover:border-red-500"
              >
                {showAvatarImg ? (
                  <img
                    src={rawAvatar}
                    alt={user.name || "Profile"}
                    onError={() => setAvatarFailedSrc(rawAvatar)}
                    className="h-9 w-9 rounded-full border border-red-300 object-cover dark:border-red-800"
                  />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white">
                    {initials}
                  </span>
                )}
                <div className="text-left">
                  <div className="flex items-center gap-1.5">
                    <p className="max-w-28 truncate text-xs font-bold leading-tight text-stone-900 dark:text-stone-100">
                      {user.name || "Member"}
                    </p>
                    {user.role === "vendor" && user.premium && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                        <CrownIcon className="h-2.5 w-2.5" />
                        PRO
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
                    {user.role}
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-700 dark:bg-stone-800 dark:hover:bg-stone-700"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                href="/login"
                className="rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-stone-800 transition hover:border-red-500 hover:text-red-600 dark:border-stone-700 dark:text-stone-200 dark:hover:border-red-500 dark:hover:text-red-400"
              >
                Login
              </Link>
              <Link
                href="/login?mode=register"
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-red-700"
              >
                Join Now
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-200"
          >
            {theme === "dark" ? (
              <SunIcon className="h-4 w-4 text-amber-400" />
            ) : (
              <MoonIcon className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-800 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100"
          >
            {mobileOpen ? (
              <CloseIcon className="h-5 w-5" />
            ) : (
              <MenuIcon className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-red-100 bg-white px-4 py-4 dark:border-red-950/60 dark:bg-[#140B0A] md:hidden">
          <div className="flex flex-col gap-3">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-xl px-3 py-2 text-sm font-semibold ${
                  link.active
                    ? "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400"
                    : "text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-900"
                }`}
              >
                {link.label}
              </Link>
            ))}

            {user ? (
              <div className="mt-2 flex items-center justify-between border-t border-stone-200 pt-3 dark:border-stone-800">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5"
                >
                  {showAvatarImg ? (
                    <img
                      src={rawAvatar}
                      alt={user.name || "Profile"}
                      onError={() => setAvatarFailedSrc(rawAvatar)}
                      className="h-9 w-9 rounded-full border border-red-300 object-cover"
                    />
                  ) : (
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white">
                      {initials}
                    </span>
                  )}
                  <div>
                    <p className="text-xs font-bold text-stone-900 dark:text-stone-100">
                      {user.name}
                    </p>
                    <p className="text-[11px] uppercase text-red-600 dark:text-red-400">
                      {user.role}
                      {user.role === "vendor" && user.premium ? " • PRO" : ""}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-stone-800"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-stone-200 pt-3 dark:border-stone-800">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-stone-300 py-2 text-center text-xs font-semibold text-stone-800 dark:border-stone-700 dark:text-stone-200"
                >
                  Login
                </Link>
                <Link
                  href="/login?mode=register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-red-600 py-2 text-center text-xs font-semibold text-white"
                >
                  Join Now
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
