"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth, useToast } from "@/context/AppProviders";
import {
  formatCurrency,
  formatDate,
  type AuthUser,
  type PaymentRecord,
} from "@/lib/constants";
import { CheckCircleIcon, CrownIcon } from "@/components/Icons";

export default function PaymentSuccessView() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") || "";
  const { setUser, refreshUser } = useAuth();
  const toast = useToast();

  const [verifying, setVerifying] = useState(true);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");
  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const attemptedRef = useRef<string>("");

  const runVerification = useCallback(async () => {
    if (!sessionId) {
      setError("Missing Stripe session_id in URL.");
      setVerifying(false);
      return;
    }

    try {
      setVerifying(true);
      setError("");

      const res = await apiRequest<{
        success: boolean;
        alreadyVerified?: boolean;
        message?: string;
        user?: AuthUser;
        payment?: PaymentRecord;
      }>("/api/stripe/verify-payment", {
        method: "POST",
        auth: true,
        body: JSON.stringify({ sessionId }),
      });

      if (res.user) {
        setUser(res.user);
      } else {
        await refreshUser();
      }

      setPayment(res.payment || null);
      setVerified(true);
      toast.success(
        res.alreadyVerified
          ? "Vendor Premium is already active!"
          : "Vendor Premium activated! You can now add pizzas.",
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not verify payment with Stripe.";
      setError(msg);
      setVerified(false);
    } finally {
      setVerifying(false);
    }
  }, [sessionId, setUser, refreshUser, toast]);

  useEffect(() => {
    if (attemptedRef.current === sessionId && sessionId) return;
    attemptedRef.current = sessionId;
    runVerification();
  }, [sessionId, runVerification]);

  return (
    <div className="mx-auto max-w-xl px-4 py-14">
      <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-lg dark:border-stone-800 dark:bg-[#170E0D]">
        {verifying ? (
          <>
            <div className="mx-auto flex h-16 w-16 animate-pulse items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
              <CrownIcon className="h-8 w-8" />
            </div>
            <h1 className="mt-5 font-serif text-2xl font-extrabold text-stone-900 dark:text-stone-100">
              Verifying Your Payment...
            </h1>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
              Confirming your Stripe Checkout session securely on our Express
              server.
            </p>
          </>
        ) : verified ? (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircleIcon className="h-9 w-9" />
            </div>
            <h1 className="mt-5 font-serif text-3xl font-extrabold text-stone-900 dark:text-stone-100">
              Vendor Premium Activated!
            </h1>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">
              Your account has been upgraded to{" "}
              <span className="font-bold text-red-600 dark:text-red-400">
                CAMPI&apos;S PIZZA Premium Vendor
              </span>
              . You can create and manage pizza listings immediately.
            </p>

            {payment && (
              <div className="mt-6 space-y-2 rounded-2xl border border-stone-200 bg-stone-50 p-4 text-left text-xs dark:border-stone-800 dark:bg-stone-900/60">
                <div className="flex justify-between gap-2">
                  <span className="text-stone-500 dark:text-stone-400">
                    Amount Paid
                  </span>
                  <span className="font-bold text-stone-900 dark:text-stone-100">
                    {formatCurrency(payment.amount, payment.currency)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-stone-500 dark:text-stone-400">
                    Verified On
                  </span>
                  <span className="font-semibold text-stone-800 dark:text-stone-200">
                    {formatDate(payment.verifiedAt)}
                  </span>
                </div>
                <div>
                  <span className="block text-stone-500 dark:text-stone-400">
                    Stripe Session ID
                  </span>
                  <span className="mt-0.5 block break-all font-mono text-[11px] text-stone-700 dark:text-stone-300">
                    {payment.sessionId}
                  </span>
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/dashboard?tab=add-product"
                className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                Add Your First Pizza
              </Link>
              <Link
                href="/dashboard?tab=premium"
                className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                Go to Dashboard
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-2xl font-bold text-red-600 dark:bg-red-950/60 dark:text-red-300">
              !
            </div>
            <h1 className="mt-5 font-serif text-2xl font-extrabold text-stone-900 dark:text-stone-100">
              Payment Verification Failed
            </h1>
            <p className="mt-2 text-sm text-red-700 dark:text-red-300">
              {error}
            </p>
            <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
              Make sure you are signed in with the Vendor account that started
              checkout.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              {sessionId && (
                <button
                  type="button"
                  onClick={runVerification}
                  className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700"
                >
                  Retry Verification
                </button>
              )}
              <Link
                href="/dashboard?tab=premium"
                className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                Back to Dashboard
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
