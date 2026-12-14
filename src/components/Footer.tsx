import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-red-100 bg-white/80 dark:border-red-950/60 dark:bg-[#130A09]">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="font-serif text-lg font-extrabold text-stone-900 dark:text-stone-100">
            CAMPI&apos;S PIZZA
          </p>
          <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
            Role-based artisan pizza marketplace. Fresh oven pies, local vendors, fast doorstep tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-stone-600 dark:text-stone-300">
          <Link href="/" className="hover:text-red-600 dark:hover:text-red-400">
            Home
          </Link>
          <Link
            href="/browse"
            className="hover:text-red-600 dark:hover:text-red-400"
          >
            Browse Pizzas
          </Link>
          <Link
            href="/dashboard"
            className="hover:text-red-600 dark:hover:text-red-400"
          >
            Dashboard
          </Link>
          <Link
            href="/login"
            className="hover:text-red-600 dark:hover:text-red-400"
          >
            Account
          </Link>
        </div>
      </div>
    </footer>
  );
}
