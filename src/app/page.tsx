"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth, useToast } from "@/context/AppProviders";
import {
  CATEGORY_CARDS,
  formatCurrency,
  safeImgSrc,
  type PizzaItem,
} from "@/lib/constants";

export default function HomePage() {
  const router = useRouter();
  const { user } = useAuth();
  const toast = useToast();

  const [pizzas, setPizzas] = useState<PizzaItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);

  const [selectedPizzaId, setSelectedPizzaId] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [deliveryAddressInput, setDeliveryAddressInput] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState<string | null>(null);
  const [notes, setNotes] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "demo">("cod");
  const [placingOrder, setPlacingOrder] = useState<boolean>(false);

  const deliveryAddress = deliveryAddressInput ?? user?.address ?? "";
  const phone = phoneInput ?? user?.phone ?? "";

  useEffect(() => {
    let active = true;
    async function fetchMenu() {
      try {
        const query = new URLSearchParams();
        if (selectedCategory !== "All") query.set("category", selectedCategory);
        if (searchTerm.trim()) query.set("search", searchTerm.trim());
        query.set("limit", "6");

        const res = await apiRequest<{ data?: PizzaItem[] }>(
          `/api/pizzas?${query.toString()}`,
        );
        if (!active) return;
        const list = res.data || [];
        setPizzas(list);
        setSelectedPizzaId((prev) =>
          prev && list.some((p) => p._id === prev) ? prev : list[0]?._id || "",
        );
      } catch {
        if (active) setPizzas([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    const timer = setTimeout(fetchMenu, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [selectedCategory, searchTerm]);

  async function handleQuickOrder(e: React.FormEvent) {
    e.preventDefault();

    if (!user) {
      toast.info("Please sign in first to place a pizza order.");
      router.push("/login?redirect=/");
      return;
    }

    if (!selectedPizzaId || !deliveryAddress.trim() || !phone.trim()) {
      toast.error("Please select a pizza and enter delivery address & phone.");
      return;
    }

    try {
      setPlacingOrder(true);
      await apiRequest("/api/orders", {
        method: "POST",
        auth: true,
        body: JSON.stringify({
          items: [
            { pizzaId: selectedPizzaId, quantity: Math.max(1, quantity) },
          ],
          deliveryAddress: deliveryAddress.trim(),
          phone: phone.trim(),
          notes: notes.trim(),
          paymentMethod,
        }),
      });
      toast.success("Order placed! Track it anytime from your Dashboard.");
      setNotes("");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Could not place order.",
      );
    } finally {
      setPlacingOrder(false);
    }
  }

  return (
    <div className="space-y-16">
      {/* 1. FULL-BLEED MENTOR-STYLE HERO BANNER */}
      <section className="relative w-full overflow-hidden border-b border-red-950/30 bg-[#120404] text-white">
        <img
          src={safeImgSrc("/pizza banner image.avif")}
          alt="CAMPI'S PIZZA artisan kitchen banner"
          className="absolute inset-0 h-full w-full scale-110 object-cover object-center opacity-55"
        />

        {/* High-contrast dark & crimson gradient overlay suppressing baked-in background text */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#110303]/95 via-[#2E0707]/88 via-55% to-[#140404]/78"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/75 backdrop-blur-[2px]"
        />

        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-22 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-red-400/35 bg-red-950/70 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-red-200 backdrop-blur-xs">
              CAMPI&apos;S PIZZA • WOOD-FIRED MARKETPLACE
            </span>

            <h1 className="font-serif text-4xl font-extrabold leading-[1.1] tracking-tight text-white drop-shadow-md sm:text-5xl lg:text-6xl">
              Hot crusts, bold flavors, straight to your table.
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-stone-200 sm:text-base">
              Explore neighborhood pizzerias, discover admin-verified artisan pies, and order freshly baked pizzas in seconds — or launch your own pizzeria kitchen on CAMPI&apos;S PIZZA.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/browse"
                className="rounded-xl bg-red-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-red-950/50 transition hover:bg-red-500"
              >
                Browse Live Menu
              </Link>
              <Link
                href={user ? "/dashboard" : "/login?mode=register"}
                className="rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                {user ? "Open Dashboard" : "Join as Vendor"}
              </Link>
            </div>
          </div>

          {/* Right Hero Spotlight Card */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-red-300/20 bg-[#1B0707]/80 p-4 shadow-2xl backdrop-blur-md">
              <img
                src={safeImgSrc("/Classic Pizzas.avif")}
                alt="Handcrafted wood-fired pizza"
                className="h-56 w-full rounded-2xl object-cover sm:h-64"
              />
              <div className="mt-4 flex items-center justify-between gap-4 px-1">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-red-300">
                    Fresh From Partner Ovens
                  </p>
                  <p className="mt-0.5 font-serif text-lg font-bold text-white">
                    Hand-Stretched Artisan Pies
                  </p>
                </div>
                <Link
                  href="/browse"
                  className="shrink-0 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500"
                >
                  Explore →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CATEGORY SHOWCASE */}
      <section className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600 dark:text-red-400">
              CURATED PIZZA SECTIONS
            </p>
            <h2 className="mt-1 font-serif text-3xl font-extrabold text-stone-900 dark:text-stone-100">
              Explore by Craving
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {selectedCategory !== "All" && (
              <button
                type="button"
                onClick={() => setSelectedCategory("All")}
                className="rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                Reset Filter ({selectedCategory})
              </button>
            )}
            <Link
              href="/browse"
              className="text-xs font-bold text-red-600 hover:underline dark:text-red-400"
            >
              View Full Catalog →
            </Link>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_CARDS.map((cat) => {
            const active = selectedCategory === cat.filterValue;
            return (
              <button
                key={cat.title}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.filterValue);
                  document
                    .getElementById("live-menu")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className={`group flex items-center gap-4 rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? "border-red-600 bg-red-50/70 ring-2 ring-red-500/20 dark:border-red-500 dark:bg-red-950/30"
                    : "border-stone-200 bg-white hover:border-red-400 hover:shadow-sm dark:border-stone-800 dark:bg-[#170E0D] dark:hover:border-red-700"
                }`}
              >
                <img
                  src={safeImgSrc(cat.img)}
                  alt={cat.title}
                  className="h-20 w-20 shrink-0 rounded-xl object-cover"
                />
                <div>
                  <h3 className="font-serif text-base font-bold text-stone-900 group-hover:text-red-600 dark:text-stone-100 dark:group-hover:text-red-400">
                    {cat.title}
                  </h3>
                  <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                    {cat.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. LIVE MARKETPLACE PIZZAS + QUICK ORDER */}
      <section
        id="live-menu"
        className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-12"
      >
        <div className="space-y-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-3xl font-extrabold text-stone-900 dark:text-stone-100">
                Approved Pizzas ({pizzas.length})
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Click any approved pizza to view full details or select it for Quick Order.
              </p>
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search pizza by name..."
              className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 sm:w-60"
            />
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-64 animate-pulse rounded-2xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-[#170E0D]"
                />
              ))}
            </div>
          ) : pizzas.length === 0 ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-600 dark:border-stone-800 dark:bg-[#170E0D] dark:text-stone-400">
              No approved pizzas match this filter yet. Premium Vendors can submit new pizzas in Dashboard and Admin can approve them.
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {pizzas.map((pizza) => {
                const isSelected = selectedPizzaId === pizza._id;
                return (
                  <div
                    key={pizza._id}
                    onClick={() => setSelectedPizzaId(pizza._id)}
                    className={`cursor-pointer overflow-hidden rounded-3xl border bg-white transition dark:bg-[#170E0D] ${
                      isSelected
                        ? "border-red-600 ring-2 ring-red-500/20 dark:border-red-500"
                        : "border-stone-200 hover:border-red-400 dark:border-stone-800 dark:hover:border-red-800"
                    }`}
                  >
                    <img
                      src={safeImgSrc(pizza.image)}
                      alt={pizza.name}
                      className="h-44 w-full object-cover"
                    />
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif text-lg font-bold text-stone-900 dark:text-stone-100">
                          {pizza.name}
                        </h3>
                        <span className="rounded-xl bg-red-50 px-2.5 py-1 text-sm font-extrabold text-red-700 dark:bg-red-950/60 dark:text-red-300">
                          {formatCurrency(pizza.price)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                        {pizza.category || "Classic Pizzas"}
                        {pizza.address ? ` • ${pizza.address}` : ""}
                      </p>
                      {pizza.description && (
                        <p className="mt-2 line-clamp-2 text-xs text-stone-600 dark:text-stone-300">
                          {pizza.description}
                        </p>
                      )}
                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
                        <Link
                          href={`/product/${pizza._id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs font-bold text-red-600 hover:underline dark:text-red-400"
                        >
                          View Details →
                        </Link>
                        <span className="text-[11px] font-semibold text-stone-400">
                          {isSelected ? "Selected for Quick Order" : "Click to select"}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-2">
            <Link
              href="/browse"
              className="inline-block rounded-xl border border-red-200 bg-white px-5 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-50 dark:border-red-900/60 dark:bg-[#170E0D] dark:text-red-400 dark:hover:bg-red-950/40"
            >
              Open Full Browse Menu (Price Filter, Sort &amp; Pagination) →
            </Link>
          </div>
        </div>

        {/* Quick Order Box */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-[#170E0D]">
            <h3 className="font-serif text-xl font-bold text-stone-900 dark:text-stone-100">
              Quick Order Checkout
            </h3>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              Fast order placement for signed-in customers. No real payment charged.
            </p>

            <form onSubmit={handleQuickOrder} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Selected Pizza
                </label>
                <select
                  value={selectedPizzaId}
                  onChange={(e) => setSelectedPizzaId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                >
                  {pizzas.length === 0 ? (
                    <option value="">No pizzas available</option>
                  ) : (
                    pizzas.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} ({formatCurrency(p.price)})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Quantity
                </label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={quantity}
                  onChange={(e) =>
                    setQuantity(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Delivery Address *
                </label>
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddressInput(e.target.value)}
                  placeholder="House, street, area"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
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
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="+1 555-0192"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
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
                  placeholder="Extra chili flakes, well baked"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Payment Option (Test / Delivery)
                </label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cod")}
                    className={`rounded-xl border px-2.5 py-2 text-[11px] font-semibold ${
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
                    className={`rounded-xl border px-2.5 py-2 text-[11px] font-semibold ${
                      paymentMethod === "demo"
                        ? "border-red-600 bg-red-50 text-red-700 dark:border-red-500 dark:bg-red-950/50 dark:text-red-300"
                        : "border-stone-200 text-stone-600 dark:border-stone-700 dark:text-stone-300"
                    }`}
                  >
                    Demo Payment (Test)
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={placingOrder || pizzas.length === 0}
                className="w-full rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {placingOrder ? "Placing Order..." : "Place Order Now"}
              </button>
            </form>
          </div>
        </aside>
      </section>

      {/* 4. HOW IT WORKS (3 STEPS) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="rounded-3xl border border-red-100 bg-red-50/50 p-6 dark:border-red-950/60 dark:bg-[#170E0D] sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600 dark:text-red-400">
            SIMPLE WORKFLOW
          </p>
          <h2 className="mt-1 font-serif text-2xl font-extrabold text-stone-900 dark:text-stone-100 sm:text-3xl">
            From Oven to Doorstep
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900/60">
              <span className="text-xs font-bold text-red-600 dark:text-red-400">
                STEP 01
              </span>
              <h3 className="mt-1 font-serif text-lg font-bold text-stone-900 dark:text-stone-100">
                Pick Your Pie
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                Filter categories, price ranges, or search approved pizzas crafted by verified kitchens.
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900/60">
              <span className="text-xs font-bold text-red-600 dark:text-red-400">
                STEP 02
              </span>
              <h3 className="mt-1 font-serif text-lg font-bold text-stone-900 dark:text-stone-100">
                Add Delivery Details
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                Share your address, phone number, and special oven notes. Prices are verified server-side.
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900/60">
              <span className="text-xs font-bold text-red-600 dark:text-red-400">
                STEP 03
              </span>
              <h3 className="mt-1 font-serif text-lg font-bold text-stone-900 dark:text-stone-100">
                Track &amp; Enjoy
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                Follow live status updates inside your role-based dashboard while your pizza arrives hot.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
