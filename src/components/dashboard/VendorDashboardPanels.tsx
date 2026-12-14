"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";
import { useAuth, useToast } from "@/context/AppProviders";
import {
  PIZZA_CATEGORIES,
  formatCurrency,
  formatDate,
  safeImgSrc,
  type OrderRecord,
  type PizzaItem,
} from "@/lib/constants";
import ConfirmModal from "@/components/ConfirmModal";
import ImageUploader from "@/components/ImageUploader";
import { CloseIcon, CrownIcon } from "@/components/Icons";
import { StatCard, StatusBadge } from "@/components/dashboard/DashboardShared";

interface StripePriceConfig {
  configured: boolean;
  message?: string;
  price?: {
    id: string;
    amount: number;
    currency: string;
    productName: string;
  } | null;
}

export function VendorOverviewPanel({
  products,
  orders,
  onNavigate,
}: {
  products: PizzaItem[];
  orders: OrderRecord[];
  onNavigate: (tab: string) => void;
}) {
  const { user } = useAuth();
  const approvedCount = products.filter((p) => p.status === "approved").length;
  const pendingCount = products.filter((p) => p.status === "pending").length;
  const pendingOrders = orders.filter((o) => o.status === "pending").length;

  return (
    <div className="space-y-6">
      {/* Premium Status Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 rounded-3xl border p-5 ${
          user?.premium
            ? "border-amber-300 bg-gradient-to-r from-amber-50 to-red-50 dark:border-amber-800/60 dark:from-amber-950/30 dark:to-red-950/30"
            : "border-red-200 bg-red-50/80 dark:border-red-900/60 dark:bg-red-950/30"
        }`}
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-600 text-white shadow-xs">
            <CrownIcon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-bold text-stone-900 dark:text-stone-100">
              {user?.premium
                ? "Vendor Premium Active"
                : "Upgrade Required to Add Products"}
            </p>
            <p className="text-xs text-stone-600 dark:text-stone-300">
              {user?.premium
                ? "Unlimited pizza listings unlocked. New or edited products are reviewed by Admin."
                : "Activate one-time Vendor Premium via Stripe Checkout to start publishing pizzas."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onNavigate(user?.premium ? "add-product" : "premium")
          }
          className="rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-red-700"
        >
          {user?.premium ? "+ Add New Pizza" : "Upgrade to Premium"}
        </button>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="My Pizzas"
          value={products.length}
          subtext={`${approvedCount} approved • ${pendingCount} pending`}
          accent="red"
        />
        <StatCard label="Approved Menu" value={approvedCount} accent="emerald" />
        <StatCard
          label="Incoming Orders"
          value={orders.length}
          subtext={`${pendingOrders} awaiting action`}
          accent="amber"
        />
        <StatCard label="Pending Orders" value={pendingOrders} accent="stone" />
      </div>
    </div>
  );
}

export function VendorPremiumPanel() {
  const { user } = useAuth();
  const toast = useToast();
  const [config, setConfig] = useState<StripePriceConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [startingCheckout, setStartingCheckout] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadConfig() {
      try {
        const res = await apiRequest<StripePriceConfig>("/api/stripe/config");
        if (active) setConfig(res);
      } catch {
        if (active) setConfig(null);
      } finally {
        if (active) setLoadingConfig(false);
      }
    }
    loadConfig();
    return () => {
      active = false;
    };
  }, []);

  async function handleStartUpgrade() {
    try {
      setStartingCheckout(true);
      const res = await apiRequest<{ url?: string }>(
        "/api/stripe/create-checkout-session",
        {
          method: "POST",
          auth: true,
        },
      );
      if (!res.url) {
        throw new Error("Stripe Checkout URL was not returned.");
      }
      window.location.href = res.url;
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not start Stripe Checkout.",
      );
      setStartingCheckout(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="rounded-3xl border border-stone-200 bg-white p-7 shadow-xs dark:border-stone-800 dark:bg-[#170E0D]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-red-700 dark:bg-red-950/60 dark:text-red-300">
              <CrownIcon className="h-3.5 w-3.5" />
              Vendor Membership
            </span>
            <h2 className="mt-3 font-serif text-3xl font-extrabold text-stone-900 dark:text-stone-100">
              {user?.premium
                ? "Vendor Premium is Active"
                : "Unlock CAMPI'S Vendor Premium"}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
              {user?.premium
                ? "Thank you for upgrading! Your kitchen has lifetime permission to publish, edit, and manage pizza products."
                : "One-time upgrade via Stripe Checkout. No recurring fees, no webhooks — verified directly with Stripe API upon return."}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 text-xs dark:border-stone-800 dark:bg-stone-900/50 sm:grid-cols-2">
          <div>
            <p className="font-bold text-stone-800 dark:text-stone-200">
              Included Benefits
            </p>
            <ul className="mt-2 space-y-1.5 text-stone-600 dark:text-stone-400">
              <li>• Create unlimited pizza menu items</li>
              <li>• Upload crisp menu photography via ImgBB</li>
              <li>• Receive &amp; fulfill customer orders live</li>
            </ul>
          </div>
          <div>
            <p className="font-bold text-stone-800 dark:text-stone-200">
              One-Time Price
            </p>
            {loadingConfig ? (
              <p className="mt-2 text-stone-500">Checking Stripe price...</p>
            ) : config?.configured && config.price ? (
              <div className="mt-2">
                <p className="font-serif text-2xl font-extrabold text-red-600 dark:text-red-400">
                  {formatCurrency(config.price.amount, config.price.currency)}
                </p>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  {config.price.productName} • One-time payment
                </p>
              </div>
            ) : (
              <p className="mt-2 text-amber-700 dark:text-amber-300">
                {config?.message ||
                  "Configure STRIPE_PRICE_ID in server/.env to enable Stripe Checkout."}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6">
          {user?.premium ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/40">
              <div>
                <p className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
                  Premium Unlocked
                </p>
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  Activated: {formatDate(user.premiumActivatedAt)} • Duplicate purchases blocked
                </p>
              </div>
              <span className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white">
                ACTIVE
              </span>
            </div>
          ) : (
            <button
              type="button"
              disabled={startingCheckout}
              onClick={handleStartUpgrade}
              className="w-full rounded-xl bg-red-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-50 sm:w-auto"
            >
              {startingCheckout
                ? "Redirecting to Stripe Checkout..."
                : "Upgrade to Vendor Premium"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function VendorAddProductPanel({
  onCreated,
  onGoToPremium,
}: {
  onCreated: () => Promise<void>;
  onGoToPremium: () => void;
}) {
  const { user } = useAuth();
  const toast = useToast();

  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>(PIZZA_CATEGORIES[0]);
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState(user?.address || "");
  const [image, setImage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!user?.premium) {
    return (
      <div className="max-w-xl rounded-3xl border border-amber-200 bg-white p-8 shadow-xs dark:border-amber-900/60 dark:bg-[#170E0D]">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
          <CrownIcon className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-serif text-2xl font-bold text-stone-900 dark:text-stone-100">
          Vendor Premium Required
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
          Only Premium Vendors can create and publish pizza items to CAMPI&apos;S PIZZA. Complete the one-time Stripe upgrade to unlock unlimited product creation.
        </p>
        <button
          type="button"
          onClick={onGoToPremium}
          className="mt-5 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700"
        >
          Go to Premium Upgrade
        </button>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericPrice = Number(price);
    if (!name.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      toast.error("Please enter a valid pizza name and positive price.");
      return;
    }

    try {
      setSubmitting(true);
      await apiRequest("/api/pizzas", {
        method: "POST",
        auth: true,
        body: JSON.stringify({
          name: name.trim(),
          category,
          price: numericPrice,
          description: description.trim(),
          address: address.trim(),
          image: image.trim(),
        }),
      });
      toast.success("Pizza submitted! Awaiting Admin approval.");
      setName("");
      setPrice("");
      setDescription("");
      setImage("");
      await onCreated();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Could not create product.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl rounded-3xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-[#170E0D]">
      <h2 className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-100">
        Add New Pizza Listing
      </h2>
      <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
        All new submissions start with status <strong>pending</strong> until an Admin approves them.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
              Pizza Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Smoky Diavola Wood-Fired"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            >
              {PIZZA_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
              Price (USD) *
            </label>
            <input
              type="number"
              required
              min="0.5"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="16.99"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
              Kitchen / Neighborhood Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Downtown Little Italy"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
            Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="San Marzano tomato base, spicy calabrese salami, fior di latte, wild oregano..."
            className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
          />
        </div>

        <ImageUploader
          label="Pizza Photo"
          value={image}
          onChange={setImage}
          shape="banner"
          allowManualUrl
          helperText="Upload a dish photo via ImgBB or paste an image URL"
        />

        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Pizza for Approval"}
        </button>
      </form>
    </div>
  );
}

export function VendorProductsPanel({
  products,
  loading,
  onReload,
  onGoToAdd,
}: {
  products: PizzaItem[];
  loading: boolean;
  onReload: () => Promise<void>;
  onGoToAdd: () => void;
}) {
  const { user } = useAuth();
  const toast = useToast();

  const [editing, setEditing] = useState<PizzaItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editImage, setEditImage] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openEditModal(pizza: PizzaItem) {
    setEditing(pizza);
    setEditName(pizza.name);
    setEditCategory(pizza.category || PIZZA_CATEGORIES[0]);
    setEditPrice(String(pizza.price));
    setEditDesc(pizza.description || "");
    setEditAddress(pizza.address || "");
    setEditImage(pizza.image || "");
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const numericPrice = Number(editPrice);
    if (!editName.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      toast.error("Please enter valid name and price.");
      return;
    }

    try {
      setSavingEdit(true);
      await apiRequest(`/api/pizzas/${editing._id}`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({
          name: editName.trim(),
          category: editCategory,
          price: numericPrice,
          description: editDesc.trim(),
          address: editAddress.trim(),
          image: editImage.trim(),
        }),
      });
      toast.success("Product updated and submitted for Admin re-approval.");
      setEditing(null);
      await onReload();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update product.",
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;
    try {
      setDeleting(true);
      await apiRequest(`/api/pizzas/${deleteId}`, {
        method: "DELETE",
        auth: true,
      });
      toast.info("Product deleted.");
      setDeleteId(null);
      await onReload();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Could not delete product.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-100">
            My Pizza Products ({products.length})
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Editing an approved product resets its status to pending for Admin re-approval.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToAdd}
          className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
        >
          + Add Product
        </button>
      </div>

      {loading ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#170E0D]">
          Loading your products...
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center dark:border-stone-800 dark:bg-[#170E0D]">
          <p className="text-sm text-stone-600 dark:text-stone-400">
            You haven&apos;t added any pizzas yet.
          </p>
          <button
            type="button"
            onClick={onGoToAdd}
            className="mt-4 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-semibold text-white"
          >
            Create First Pizza
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((pizza) => (
            <div
              key={pizza._id}
              className="flex flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-[#170E0D]"
            >
              <img
                src={safeImgSrc(pizza.image)}
                alt={pizza.name}
                className="h-44 w-full object-cover"
              />
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-serif text-lg font-bold text-stone-900 dark:text-stone-100">
                    {pizza.name}
                  </h3>
                  <StatusBadge status={pizza.status} />
                </div>

                <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                  {pizza.category} •{" "}
                  <strong className="text-red-600 dark:text-red-400">
                    {formatCurrency(pizza.price)}
                  </strong>
                </p>

                {pizza.rejectionReason && pizza.status === "rejected" && (
                  <p className="mt-2 rounded-xl bg-red-50 p-2 text-[11px] text-red-700 dark:bg-red-950/60 dark:text-red-300">
                    Admin Note: {pizza.rejectionReason}
                  </p>
                )}

                <div className="mt-auto flex items-center gap-2 pt-4">
                  <Link
                    href={`/product/${pizza._id}`}
                    className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                  >
                    Preview
                  </Link>
                  {user?.premium && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(pizza)}
                        className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteId(pizza._id)}
                        className="ml-auto rounded-xl bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:bg-red-950/50 dark:text-red-300"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Product Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-[#191110]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-bold text-stone-900 dark:text-stone-100">
                  Edit Pizza Listing
                </h3>
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  Saving resets product status to pending for Admin re-approval.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl p-1.5 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveEdit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Name *
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                    Category
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                  >
                    {PIZZA_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                    Price (USD) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0.5"
                    step="0.01"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Address
                </label>
                <input
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                />
              </div>

              <ImageUploader
                label="Pizza Image"
                value={editImage}
                onChange={setEditImage}
                shape="banner"
                allowManualUrl
              />

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700 dark:border-stone-700 dark:text-stone-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-xl bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {savingEdit ? "Saving..." : "Save & Resubmit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Delete Pizza Listing?"
        description="This permanently removes the product from your kitchen menu."
        confirmLabel="Delete Product"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

export function VendorOrdersPanel({
  orders,
  loading,
  onReload,
}: {
  orders: OrderRecord[];
  loading: boolean;
  onReload: () => Promise<void>;
}) {
  const toast = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);

  async function updateStatus(orderId: string, status: string) {
    try {
      setBusyId(orderId);
      await apiRequest(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ status }),
      });
      toast.success(`Order updated to ${status}.`);
      setCancelTargetId(null);
      await onReload();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Could not update order status.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-100">
          Incoming Orders ({orders.length})
        </h2>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          Orders containing your kitchen&apos;s pizzas. Accept, mark completed, or cancel when needed.
        </p>
      </div>

      {loading ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#170E0D]">
          Loading incoming orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#170E0D]">
          No incoming customer orders yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const final =
              order.status === "cancelled" || order.status === "completed";
            return (
              <div
                key={order._id}
                className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-[#170E0D]"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-[11px] text-stone-500 dark:text-stone-400">
                      Order #{order._id} • {formatDate(order.createdAt)}
                    </p>
                    <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
                      {order.customerName} ({order.customerEmail})
                    </p>
                    <div className="mt-2 space-y-0.5 text-xs text-stone-700 dark:text-stone-300">
                      {order.items.map((item, idx) => (
                        <p key={`${order._id}-${idx}`}>
                          • {item.name} × {item.quantity} —{" "}
                          {formatCurrency(item.price * item.quantity)}
                        </p>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <StatusBadge status={order.status} />
                    <span className="text-lg font-extrabold text-red-600 dark:text-red-400">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-stone-100 pt-3.5 text-xs text-stone-600 dark:border-stone-800 dark:text-stone-400">
                  <div className="space-y-1">
                    <p>
                      <strong className="text-stone-800 dark:text-stone-200">
                        Address:
                      </strong>{" "}
                      {order.deliveryAddress}
                    </p>
                    <p>
                      <strong className="text-stone-800 dark:text-stone-200">
                        Phone:
                      </strong>{" "}
                      {order.phone}
                    </p>
                    {order.notes && (
                      <p>
                        <strong className="text-stone-800 dark:text-stone-200">
                          Notes:
                        </strong>{" "}
                        {order.notes}
                      </p>
                    )}
                  </div>

                  {!final && (
                    <div className="flex flex-wrap items-center gap-2">
                      {order.status === "pending" && (
                        <button
                          type="button"
                          disabled={busyId === order._id}
                          onClick={() => updateStatus(order._id, "accepted")}
                          className="rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                        >
                          Accept Order
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === order._id}
                        onClick={() => updateStatus(order._id, "completed")}
                        className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        Mark Completed
                      </button>
                      <button
                        type="button"
                        disabled={busyId === order._id}
                        onClick={() => setCancelTargetId(order._id)}
                        className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTargetId)}
        title="Cancel Customer Order?"
        description="Are you sure you want to cancel this incoming order?"
        confirmLabel="Yes, Cancel Order"
        loading={Boolean(busyId)}
        onConfirm={() => {
          if (cancelTargetId) updateStatus(cancelTargetId, "cancelled");
        }}
        onCancel={() => setCancelTargetId(null)}
      />
    </div>
  );
}
