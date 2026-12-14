"use client";

import Link from "next/link";

export default function PaymentCancelView() {
  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <div className="rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-lg dark:border-amber-900/50 dark:bg-[#170E0D]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-3xl font-bold text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
          !
        </div>

        <h1 className="mt-5 font-serif text-3xl font-extrabold text-stone-900 dark:text-stone-100">
          Upgrade Cancelled
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
          Your Vendor Premium checkout was cancelled. No charges were made, and your account remains active as a standard vendor.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/dashboard?tab=premium"
            className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            Return to Premium Upgrade
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
