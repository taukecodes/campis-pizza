"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiRequest, setToken } from "@/lib/api";
import { useAuth, useToast } from "@/context/AppProviders";
import type { AuthUser } from "@/lib/constants";
import ImageUploader from "@/components/ImageUploader";

type SignupRole = "user" | "vendor";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser, refreshUser } = useAuth();
  const toast = useToast();

  const initialRegister = searchParams.get("mode") === "register";
  const redirectTarget = searchParams.get("redirect");

  const [isRegister, setIsRegister] = useState(initialRegister);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<SignupRole>("user");
  const [profileImage, setProfileImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function redirectAfterAuth(userRole?: string) {
    if (redirectTarget && redirectTarget.startsWith("/")) {
      router.push(redirectTarget);
      return;
    }
    const normalized = (userRole || "").toLowerCase();
    if (normalized === "admin" || normalized === "vendor") {
      router.push("/dashboard");
    } else {
      router.push("/browse");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim() || (isRegister && !name.trim())) {
      setError("Please fill in all required fields.");
      return;
    }

    if (isRegister && password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    try {
      setLoading(true);
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
            role,
            image: profileImage.trim(),
          }
        : {
            email: email.trim().toLowerCase(),
            password,
          };

      const res = await apiRequest<{
        token?: string;
        role?: string;
        user?: AuthUser;
      }>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!res.token) {
        throw new Error("Authentication succeeded, but token was missing.");
      }

      setToken(res.token);
      if (res.user) {
        setUser(res.user);
      } else {
        await refreshUser();
      }

      toast.success(
        isRegister
          ? "Account created! Welcome to CAMPI'S PIZZA."
          : "Welcome back to CAMPI'S PIZZA!",
      );

      redirectAfterAuth(res.role || res.user?.role || role);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Authentication failed.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl border border-red-100 bg-white p-7 shadow-lg dark:border-red-950/60 dark:bg-[#170E0D] sm:p-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-red-600 dark:text-red-400">
          CAMPI&apos;S PIZZA ACCOUNT
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-stone-900 dark:text-stone-100">
          {isRegister ? "Create an Account" : "Welcome Back"}
        </h1>
        <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
          {isRegister
            ? "Join as a pizza lover or open your pizzeria kitchen."
            : "Sign in to order handcrafted pizzas or manage your kitchen."}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Account Type *
                </label>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole("user")}
                    className={`rounded-2xl border px-3.5 py-3 text-left transition ${
                      role === "user"
                        ? "border-red-600 bg-red-50 text-stone-900 ring-2 ring-red-500/20 dark:border-red-500 dark:bg-red-950/40 dark:text-stone-100"
                        : "border-stone-200 bg-stone-50/70 text-stone-600 hover:border-red-300 dark:border-stone-800 dark:bg-stone-900/50 dark:text-stone-300"
                    }`}
                  >
                    <p className="text-xs font-bold">Customer (User)</p>
                    <p className="mt-0.5 text-[11px] opacity-80">
                      Browse &amp; order pizzas
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole("vendor")}
                    className={`rounded-2xl border px-3.5 py-3 text-left transition ${
                      role === "vendor"
                        ? "border-red-600 bg-red-50 text-stone-900 ring-2 ring-red-500/20 dark:border-red-500 dark:bg-red-950/40 dark:text-stone-100"
                        : "border-stone-200 bg-stone-50/70 text-stone-600 hover:border-red-300 dark:border-stone-800 dark:bg-stone-900/50 dark:text-stone-300"
                    }`}
                  >
                    <p className="text-xs font-bold">Vendor Kitchen</p>
                    <p className="mt-0.5 text-[11px] opacity-80">
                      List pizzas &amp; fulfill orders
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Marco Rossi"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>

              <ImageUploader
                label="Profile Photo (Optional)"
                value={profileImage}
                onChange={setProfileImage}
                helperText="Uploaded securely via server to ImgBB (JPG, PNG, WEBP, GIF up to 5 MB)"
                shape="circle"
              />
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
              Password *
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : isRegister
                ? "Create Account"
                : "Sign In"}
          </button>
        </form>

        <div className="mt-6 border-t border-stone-200 pt-4 text-center text-sm text-stone-600 dark:border-stone-800 dark:text-stone-400">
          {isRegister ? "Already have an account?" : "New to CAMPI'S PIZZA?"}{" "}
          <button
            type="button"
            onClick={() => {
              setIsRegister((prev) => !prev);
              setError("");
            }}
            className="font-semibold text-red-600 hover:underline dark:text-red-400"
          >
            {isRegister ? "Sign In" : "Create Account"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-12 text-center text-sm text-stone-500">
          Loading account page...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
