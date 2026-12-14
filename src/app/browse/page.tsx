"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth, useToast } from "@/context/AppProviders";
import {
  PIZZA_CATEGORIES,
  formatCurrency,
  safeImgSrc,
  type PizzaItem,
} from "@/lib/constants";
import { CloseIcon, SearchIcon } from "@/components/Icons";

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

function BrowsePizzasContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();

  const initialCategory = searchParams.get("category") || "All";
  const initialSearch = searchParams.get("search") || "";

  const [pizzas, setPizzas] = useState<PizzaItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 1,
  });

  const [category, setCategory] = useState<string>(initialCategory);
  const [search, setSearch] = useState<string>(initialSearch);
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [sort, setSort] = useState<string>("newest");
  const [page, setPage] = useState<number>(1);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  // Quick Order Modal state
  const [orderPizza, setOrderPizza] = useState<PizzaItem | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [deliveryAddress, setDeliveryAddress] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "demo">("cod");
  const [placingOrder, setPlacingOrder] = useState<boolean>(false);

  const loadPizzas = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (category !== "All") params.set("category", category);
      if (search.trim()) params.set("search", search.trim());
      if (minPrice.trim()) params.set("minPrice", minPrice.trim());
      if (maxPrice.trim()) params.set("maxPrice", maxPrice.trim());
      if (sort) params.set("sort", sort);
      params.set("page", String(page));
      params.set("limit", "9");

      const res = await apiRequest<{
        data?: PizzaItem[];
        pagination?: PaginationMeta;
      }>(`/api/pizzas?${params.toString()}`);

      setPizzas(res.data || []);
      if (res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to load pizzas.";
      setError(msg);
      setPizzas([]);
    } finally {
      setLoading(false);
    }
  }, [category, search, minPrice, maxPrice, sort, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPizzas();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadPizzas]);

  function resetFilters() {
    setCategory("All");
    setSearch("");
    setMinPrice("");
    setMaxPrice("");
    setSort("newest");
    setPage(1);
  }

  function openQuickOrder(pizza: PizzaItem) {
    if (!user) {
      toast.info("Please sign in to place an order.");
      router.push(`/login?redirect=${encodeURIComponent(`/product/${pizza._id}`)}`);
      return;
    }
    setOrderPizza(pizza);
    setQuantity(1);
    setDeliveryAddress(user.address || "");
    setPhone(user.phone || "");
    setNotes("");
    setPaymentMethod("cod");
  }

  async function submitQuickOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!orderPizza) return;

    if (!deliveryAddress.trim() || !phone.trim()) {
      toast.error("Please enter delivery address and phone number.");
      return;
    }

    try {
      setPlacingOrder(true);
      await apiRequest("/api/orders", {
        method: "POST",
        auth: true,
        body: JSON.stringify({
          items: [{ pizzaId: orderPizza._id, quantity }],
          deliveryAddress: deliveryAddress.trim(),
          phone: phone.trim(),
          notes: notes.trim(),
          paymentMethod,
        }),
      });

      toast.success(`Order placed for ${orderPizza.name}! Track it in Dashboard.`);
      setOrderPizza(null);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to place order.",
      );
    } finally {
      setPlacingOrder(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-red-100 pb-6 dark:border-red-950/60">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600 dark:text-red-400">
            LIVE MARKETPLACE MENU
          </p>
          <h1 className="mt-1 font-serif text-3xl font-extrabold text-stone-900 dark:text-stone-100 sm:text-4xl">
            Browse Fresh Pizzas
          </h1>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
            Only admin-approved artisan pizzas appear here. Filter by category, price, or search by name.
          </p>
        </div>

        <span className="rounded-full bg-red-50 px-4 py-1.5 text-xs font-bold text-red-700 dark:bg-red-950/60 dark:text-red-300">
          {pagination.total} {pagination.total === 1 ? "item" : "items"} available
        </span>
      </div>

      {/* Filter Toolbar */}
      <div className="space-y-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-[#170E0D]">
        <div className="grid gap-3 md:grid-cols-12">
          {/* Search */}
          <div className="relative md:col-span-4">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search pizza by name..."
              className="w-full rounded-xl border border-stone-300 bg-stone-50/70 py-2.5 pl-10 pr-3.5 text-sm text-stone-900 focus:border-red-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
          </div>

          {/* Category */}
          <div className="md:col-span-3">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            >
              <option value="All">All Categories</option>
              {PIZZA_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range */}
          <div className="grid grid-cols-2 gap-2 md:col-span-3">
            <input
              type="number"
              min="0"
              step="0.5"
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Min $"
              className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
            <input
              type="number"
              min="0"
              step="0.5"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Max $"
              className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
          </div>

          {/* Sort */}
          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-stone-300 bg-stone-50/70 px-3 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {["All", ...PIZZA_CATEGORIES].map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-red-600 text-white shadow-xs"
                    : "border border-stone-200 bg-stone-50 text-stone-700 hover:border-red-300 hover:text-red-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 dark:hover:border-red-700"
                }`}
              >
                {cat}
              </button>
            );
          })}
          {(category !== "All" || search || minPrice || maxPrice || sort !== "newest") && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse overflow-hidden rounded-3xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-[#170E0D]"
            >
              <div className="h-48 bg-stone-200 dark:bg-stone-800" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-2/3 rounded bg-stone-200 dark:bg-stone-800" />
                <div className="h-3 w-1/3 rounded bg-stone-200 dark:bg-stone-800" />
                <div className="h-8 w-full rounded-xl bg-stone-200 dark:bg-stone-800" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-900 dark:bg-red-950/40">
          <p className="text-sm font-semibold text-red-700 dark:text-red-300">
            {error}
          </p>
          <button
            type="button"
            onClick={loadPizzas}
            className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      ) : pizzas.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-12 text-center dark:border-stone-800 dark:bg-[#170E0D]">
          <p className="font-serif text-xl font-bold text-stone-900 dark:text-stone-100">
            No matching pizzas found
          </p>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
            Try clearing your search or price filters, or check back after vendors submit and Admin approves new pizzas.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {pizzas.map((pizza) => (
              <article
                key={pizza._id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-red-300 hover:shadow-md dark:border-stone-800 dark:bg-[#170E0D] dark:hover:border-red-800"
              >
                <Link href={`/product/${pizza._id}`} className="relative block h-52 overflow-hidden">
                  <img
                    src={safeImgSrc(pizza.image)}
                    alt={pizza.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                    {pizza.category || "Classic Pizzas"}
                  </span>
                  <span className="absolute bottom-3 right-3 rounded-xl bg-red-600 px-3 py-1 text-sm font-extrabold text-white shadow-sm">
                    {formatCurrency(pizza.price)}
                  </span>
                </Link>

                <div className="flex flex-1 flex-col p-5">
                  <Link href={`/product/${pizza._id}`}>
                    <h2 className="font-serif text-xl font-bold text-stone-900 transition group-hover:text-red-600 dark:text-stone-100 dark:group-hover:text-red-400">
                      {pizza.name}
                    </h2>
                  </Link>
                  <p className="mt-1 text-xs font-medium text-stone-500 dark:text-stone-400">
                    By {pizza.vendorName || "CAMPI'S Partner Kitchen"}
                    {pizza.address ? ` • ${pizza.address}` : ""}
                  </p>
                  {pizza.description && (
                    <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                      {pizza.description}
                    </p>
                  )}

                  <div className="mt-auto flex items-center gap-2.5 pt-5">
                    <Link
                      href={`/product/${pizza._id}`}
                      className="flex-1 rounded-xl border border-stone-300 px-3.5 py-2.5 text-center text-xs font-semibold text-stone-800 transition hover:border-red-400 hover:text-red-600 dark:border-stone-700 dark:text-stone-200 dark:hover:border-red-600 dark:hover:text-red-400"
                    >
                      View Details
                    </Link>
                    <button
                      type="button"
                      onClick={() => openQuickOrder(pizza)}
                      className="flex-1 rounded-xl bg-red-600 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-red-700"
                    >
                      Order Now
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 disabled:opacity-40 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                Previous
              </button>
              <span className="text-xs font-semibold text-stone-600 dark:text-stone-300">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 disabled:opacity-40 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* Quick Order Modal */}
      {orderPizza && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-[#191110]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                  Quick Order
                </p>
                <h3 className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-100">
                  {orderPizza.name}
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Unit price: {formatCurrency(orderPizza.price)} (final total verified on server)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOrderPizza(null)}
                className="rounded-xl p-1.5 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitQuickOrder} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(Math.max(1, Math.min(99, Number(e.target.value) || 1)))
                    }
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                    Estimated Total
                  </label>
                  <div className="mt-1 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-sm font-extrabold text-red-600 dark:border-stone-800 dark:bg-stone-900 dark:text-red-400">
                    {formatCurrency(orderPizza.price * quantity)}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Delivery Address *
                </label>
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House, street, area"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555-0192"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Kitchen Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Extra basil, sliced into 8 pieces"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Order Payment Option (No Real Charge)
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cod")}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                      paymentMethod === "cod"
                        ? "border-red-600 bg-red-50 text-red-700 dark:border-red-500 dark:bg-red-950/50 dark:text-red-300"
                        : "border-stone-200 text-stone-600 dark:border-stone-700 dark:text-stone-300"
                    }`}
                  >
                    Pay on Delivery
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("demo")}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                      paymentMethod === "demo"
                        ? "border-red-600 bg-red-50 text-red-700 dark:border-red-500 dark:bg-red-950/50 dark:text-red-300"
                        : "border-stone-200 text-stone-600 dark:border-stone-700 dark:text-stone-300"
                    }`}
                  >
                    Demo Payment (Test)
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOrderPizza(null)}
                  className="rounded-xl border border-stone-300 px-4 py-2.5 text-xs font-semibold text-stone-700 dark:border-stone-700 dark:text-stone-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={placingOrder}
                  className="rounded-xl bg-red-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {placingOrder ? "Placing Order..." : "Confirm Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BrowsePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-stone-500">
          Loading pizza marketplace...
        </div>
      }
    >
      <BrowsePizzasContent />
    </Suspense>
  );
}
