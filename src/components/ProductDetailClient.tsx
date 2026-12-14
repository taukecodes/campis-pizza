"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";
import { useAuth, useToast } from "@/context/AppProviders";
import {
  formatCurrency,
  safeImgSrc,
  type PizzaItem,
} from "@/lib/constants";

interface ProductDetailClientProps {
  id: string;
}

export default function ProductDetailClient({ id }: ProductDetailClientProps) {
  const { user } = useAuth();
  const toast = useToast();

  const [pizza, setPizza] = useState<PizzaItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [quantity, setQuantity] = useState(1);
  const [deliveryAddressInput, setDeliveryAddressInput] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "demo">("cod");
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderPlacedId, setOrderPlacedId] = useState("");

  const deliveryAddress = deliveryAddressInput ?? user?.address ?? "";
  const phone = phoneInput ?? user?.phone ?? "";

  useEffect(() => {
    let active = true;
    async function loadPizza() {
      try {
        const res = await apiRequest<{ data: PizzaItem }>(`/api/pizzas/${id}`, {
          auth: true,
        });
        if (active) {
          setPizza(res.data || null);
          setError("");
        }
      } catch (err: unknown) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load pizza details.",
          );
          setPizza(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    if (id) loadPizza();
    return () => {
      active = false;
    };
  }, [id]);

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!pizza) return;

    if (!user) {
      toast.info("Please sign in first to place an order.");
      return;
    }

    if (pizza.status !== "approved") {
      toast.error("Only approved pizzas can be ordered.");
      return;
    }

    if (!deliveryAddress.trim() || !phone.trim()) {
      toast.error("Delivery address and phone number are required.");
      return;
    }

    try {
      setPlacingOrder(true);
      const res = await apiRequest<{ data?: { _id?: string } }>("/api/orders", {
        method: "POST",
        auth: true,
        body: JSON.stringify({
          items: [{ pizzaId: pizza._id, quantity }],
          deliveryAddress: deliveryAddress.trim(),
          phone: phone.trim(),
          notes: notes.trim(),
          paymentMethod,
        }),
      });
      setOrderPlacedId(res.data?._id || "placed");
      toast.success("Order placed successfully!");
      setNotes("");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Could not place order.",
      );
    } finally {
      setPlacingOrder(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid animate-pulse gap-8 lg:grid-cols-12">
          <div className="h-96 rounded-3xl bg-stone-200 dark:bg-stone-800 lg:col-span-7" />
          <div className="h-96 rounded-3xl bg-stone-200 dark:bg-stone-800 lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (error || !pizza) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-red-200 bg-white p-8 shadow-sm dark:border-red-900/60 dark:bg-[#170E0D]">
          <h1 className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-100">
            Pizza Not Available
          </h1>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
            {error || "This pizza could not be found or is awaiting approval."}
          </p>
          <Link
            href="/browse"
            className="mt-6 inline-block rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            Back to Browse Pizzas
          </Link>
        </div>
      </div>
    );
  }

  const vendorName =
    pizza.vendor?.name || pizza.vendorName || "CAMPI'S Partner Kitchen";
  const vendorImage = pizza.vendor?.image || "";
  const vendorLocation = pizza.address || pizza.vendor?.address || "";
  const previewSubtotal = Number(pizza.price) * quantity;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/browse"
          className="text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
        >
          ← Back to All Pizzas
        </Link>

        {pizza.status !== "approved" && (
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase text-amber-800 dark:bg-amber-950 dark:text-amber-200">
            Preview Status: {pizza.status}
          </span>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Product Image & Details */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-[#170E0D]">
            <img
              src={safeImgSrc(pizza.image)}
              alt={pizza.name}
              className="h-80 w-full object-cover sm:h-[420px]"
            />
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-[#170E0D]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700 dark:bg-red-950/60 dark:text-red-300">
                  {pizza.category}
                </span>
                <h1 className="mt-2 font-serif text-3xl font-extrabold text-stone-900 dark:text-stone-100">
                  {pizza.name}
                </h1>
              </div>

              <p className="rounded-2xl bg-red-600 px-4 py-2 text-xl font-extrabold text-white">
                {formatCurrency(pizza.price)}
              </p>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
              {pizza.description ||
                "Freshly stone-baked pizza prepared to order with rich tomato sauce, melted mozzarella, and crisp hand-stretched dough."}
            </p>

            {/* Vendor Info Card */}
            <div className="mt-6 flex items-center gap-3.5 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 dark:border-stone-800 dark:bg-stone-900/50">
              {vendorImage ? (
                <img
                  src={safeImgSrc(vendorImage)}
                  alt={vendorName}
                  className="h-12 w-12 rounded-full border border-red-300 object-cover"
                />
              ) : (
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-base font-bold text-white">
                  {vendorName.charAt(0).toUpperCase()}
                </span>
              )}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                  Prepared By
                </p>
                <p className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  {vendorName}
                </p>
                {vendorLocation && (
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {vendorLocation}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Order Placement Panel */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-stone-200 bg-white p-6 shadow-md dark:border-stone-800 dark:bg-[#170E0D]">
            <h2 className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-100">
              Order This Pizza
            </h2>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              Totals are calculated securely on our Express backend from live catalog pricing.
            </p>

            {!user ? (
              <div className="mt-6 space-y-4 rounded-2xl border border-red-200 bg-red-50/70 p-5 text-center dark:border-red-900/60 dark:bg-red-950/30">
                <p className="text-sm font-semibold text-stone-800 dark:text-stone-100">
                  Sign in required to place an order
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-300">
                  Log in or register a free customer account to track deliveries in real time.
                </p>
                <Link
                  href={`/login?redirect=${encodeURIComponent(`/product/${pizza._id}`)}`}
                  className="inline-block w-full rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700"
                >
                  Login to Order
                </Link>
              </div>
            ) : (
              <form onSubmit={handlePlaceOrder} className="mt-5 space-y-4">
                {/* Quantity */}
                <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5 dark:border-stone-800 dark:bg-stone-900/50">
                  <div>
                    <p className="text-xs font-bold text-stone-800 dark:text-stone-200">
                      Quantity
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      {formatCurrency(pizza.price)} each
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300 bg-white font-bold text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={quantity}
                      onChange={(e) =>
                        setQuantity(
                          Math.max(1, Math.min(99, Number(e.target.value) || 1)),
                        )
                      }
                      className="w-14 rounded-lg border border-stone-300 bg-white py-1 text-center text-sm font-bold text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300 bg-white font-bold text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                    >
                      +
                    </button>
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
                    onChange={(e) => setDeliveryAddressInput(e.target.value)}
                    placeholder="Street, apartment, city"
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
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
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                    Kitchen Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Well baked crust, extra chili flakes..."
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                    Payment Mode (No Real Charge for Customer Orders)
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

                <div className="flex items-center justify-between border-t border-stone-200 pt-4 dark:border-stone-800">
                  <span className="text-sm font-semibold text-stone-700 dark:text-stone-300">
                    Estimated Subtotal
                  </span>
                  <span className="text-xl font-extrabold text-red-600 dark:text-red-400">
                    {formatCurrency(previewSubtotal)}
                  </span>
                </div>

                {orderPlacedId && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100">
                    <p className="font-bold">Order confirmed!</p>
                    <Link
                      href="/dashboard?tab=orders"
                      className="mt-1 inline-block font-semibold underline"
                    >
                      View &amp; track in Dashboard →
                    </Link>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={placingOrder || pizza.status !== "approved"}
                  className="w-full rounded-xl bg-red-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-50"
                >
                  {placingOrder
                    ? "Placing Order..."
                    : pizza.status !== "approved"
                      ? "Awaiting Admin Approval"
                      : "Place Pizza Order"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
