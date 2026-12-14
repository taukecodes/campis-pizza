"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { useToast } from "@/context/AppProviders";
import {
  formatCurrency,
  formatDate,
  safeImgSrc,
  type AuthUser,
  type OrderRecord,
  type PaymentRecord,
  type PizzaItem,
} from "@/lib/constants";
import ConfirmModal from "@/components/ConfirmModal";
import { CloseIcon } from "@/components/Icons";
import {
  ProfileSettingsPanel,
  StatCard,
  StatusBadge,
} from "@/components/dashboard/DashboardShared";

export interface AdminStatsSummary {
  totalUsers: number;
  totalVendors: number;
  totalCustomers: number;
  totalAdmins: number;
  premiumVendors: number;
  freeVendors: number;
  totalProducts: number;
  pendingProducts: number;
  approvedProducts: number;
  rejectedProducts: number;
  totalOrders: number;
  pendingOrders: number;
  acceptedOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  completedPayments: number;
  totalPaymentRevenue: number;
}

export function AdminOverviewPanel({
  stats,
  recentPayments,
  onNavigate,
}: {
  stats: AdminStatsSummary | null;
  recentPayments: PaymentRecord[];
  onNavigate: (tab: string) => void;
}) {
  if (!stats) {
    return (
      <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#170E0D]">
        Loading marketplace metrics...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Users"
          value={stats.totalUsers}
          subtext={`${stats.totalCustomers} customers • ${stats.totalVendors} vendors`}
          accent="red"
        />
        <StatCard
          label="Premium Vendors"
          value={stats.premiumVendors}
          subtext={`${stats.freeVendors} standard vendors`}
          accent="amber"
        />
        <StatCard
          label="Pending Approvals"
          value={stats.pendingProducts}
          subtext={`${stats.approvedProducts} approved • ${stats.totalProducts} total`}
          accent="amber"
        />
        <StatCard
          label="Verified Payments"
          value={stats.completedPayments}
          subtext={`Revenue: ${formatCurrency(stats.totalPaymentRevenue)}`}
          accent="emerald"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Orders" value={stats.totalOrders} accent="stone" />
        <StatCard label="Pending Orders" value={stats.pendingOrders} accent="amber" />
        <StatCard label="Completed Orders" value={stats.completedOrders} accent="emerald" />
        <StatCard label="Rejected Pizzas" value={stats.rejectedProducts} accent="stone" />
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate("approvals")}
          className="rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
        >
          Review Pending Products ({stats.pendingProducts})
        </button>
        <button
          type="button"
          onClick={() => onNavigate("users")}
          className="rounded-xl border border-stone-300 px-4 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
        >
          Manage Users
        </button>
        <button
          type="button"
          onClick={() => onNavigate("payments")}
          className="rounded-xl border border-stone-300 px-4 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
        >
          Payment Records ({stats.completedPayments})
        </button>
      </div>

      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-[#170E0D]">
        <h3 className="font-serif text-xl font-bold text-stone-900 dark:text-stone-100">
          Recent Verified Vendor Payments
        </h3>
        {recentPayments.length === 0 ? (
          <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">
            No Vendor Premium payments recorded yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500 dark:border-stone-800 dark:text-stone-400">
                  <th className="py-2.5 pr-4">Vendor Email</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Verified At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {recentPayments.map((pay) => (
                  <tr key={pay._id}>
                    <td className="py-2.5 pr-4 font-semibold text-stone-900 dark:text-stone-100">
                      {pay.email}
                    </td>
                    <td className="py-2.5 pr-4 font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(pay.amount, pay.currency)}
                    </td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge status={pay.status} />
                    </td>
                    <td className="py-2.5 text-stone-500 dark:text-stone-400">
                      {formatDate(pay.verifiedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminUsersDirectoryPanel({
  mode,
}: {
  mode: "all" | "vendors" | "customers";
}) {
  const toast = useToast();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState(
    mode === "vendors" ? "vendor" : mode === "customers" ? "user" : "all",
  );
  const [premiumFilter, setPremiumFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState<AuthUser | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (roleFilter !== "all") params.set("role", roleFilter);
      if (premiumFilter !== "all") params.set("premium", premiumFilter);
      const res = await apiRequest<{ data: AuthUser[] }>(
        `/api/admin/users?${params.toString()}`,
        { auth: true },
      );
      setUsers(res.data || []);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, premiumFilter, toast]);

  useEffect(() => {
    const t = setTimeout(loadUsers, 180);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const heading =
    mode === "vendors"
      ? "All Vendors"
      : mode === "customers"
        ? "All Customers"
        : "All Users";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-100">
            {heading} ({users.length})
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Search by name or email, filter by role or Premium status. Passwords &amp; tokens are never exposed.
          </p>
        </div>
      </div>

      <div className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-[#170E0D] sm:grid-cols-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or email..."
          className="rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
        />

        {mode === "all" && (
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
          >
            <option value="all">All Roles</option>
            <option value="user">Users (Customers)</option>
            <option value="vendor">Vendors</option>
            <option value="admin">Admins</option>
          </select>
        )}

        <select
          value={premiumFilter}
          onChange={(e) => setPremiumFilter(e.target.value)}
          className="rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
        >
          <option value="all">All Tiers (Premium &amp; Normal)</option>
          <option value="premium">Premium Only</option>
          <option value="normal">Normal / Free Only</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-[#170E0D]">
        {loading ? (
          <p className="p-8 text-center text-sm text-stone-500">Loading directory...</p>
        ) : users.length === 0 ? (
          <p className="p-8 text-center text-sm text-stone-500">
            No matching accounts found.
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 dark:border-stone-800 dark:text-stone-400">
                <th className="px-5 py-3.5 font-semibold">Account</th>
                <th className="px-4 py-3.5 font-semibold">Role</th>
                <th className="px-4 py-3.5 font-semibold">Premium</th>
                <th className="px-4 py-3.5 font-semibold">Activity</th>
                <th className="px-4 py-3.5 font-semibold">Joined</th>
                <th className="px-5 py-3.5 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      {u.image ? (
                        <img
                          src={safeImgSrc(u.image)}
                          alt={u.name}
                          className="h-9 w-9 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
                          {(u.name || "U").charAt(0).toUpperCase()}
                        </span>
                      )}
                      <div>
                        <p className="font-bold text-stone-900 dark:text-stone-100">
                          {u.name}
                        </p>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                          {u.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-stone-700 dark:bg-stone-800 dark:text-stone-200">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    {u.premium ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                        Premium
                      </span>
                    ) : (
                      <span className="text-stone-400">Normal</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-stone-600 dark:text-stone-300">
                    {u.role === "vendor"
                      ? `${u.productCount ?? 0} pizzas`
                      : `${u.orderCount ?? 0} orders`}
                  </td>
                  <td className="px-4 py-3.5 text-stone-500 dark:text-stone-400">
                    {formatDate(u.createdAt)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedUser(u)}
                      className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* User Details Modal */}
      {selectedUser && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-[#191110]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {selectedUser.image ? (
                  <img
                    src={safeImgSrc(selectedUser.image)}
                    alt={selectedUser.name}
                    className="h-14 w-14 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600 text-lg font-bold text-white">
                    {selectedUser.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <div>
                  <h3 className="font-serif text-xl font-bold text-stone-900 dark:text-stone-100">
                    {selectedUser.name}
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {selectedUser.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded-xl p-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-5 space-y-2.5 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 text-xs dark:border-stone-800 dark:bg-stone-900/50">
              <div className="flex justify-between">
                <dt className="text-stone-500">User ID</dt>
                <dd className="font-mono text-stone-800 dark:text-stone-200">
                  {selectedUser.id}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Role</dt>
                <dd className="font-bold uppercase text-red-600 dark:text-red-400">
                  {selectedUser.role}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Premium Status</dt>
                <dd className="font-semibold">
                  {selectedUser.premium ? "Active Premium" : "Standard"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Phone</dt>
                <dd>{selectedUser.phone || "—"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Address</dt>
                <dd className="text-right">{selectedUser.address || "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Joined</dt>
                <dd>{formatDate(selectedUser.createdAt)}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminProductsPanel({
  mode,
  onStatsChange,
}: {
  mode: "approvals" | "all";
  onStatsChange: () => Promise<void>;
}) {
  const toast = useToast();
  const [products, setProducts] = useState<PizzaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(
    mode === "approvals" ? "pending" : "all",
  );
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<PizzaItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());
      const res = await apiRequest<{ data: PizzaItem[] }>(
        `/api/pizzas/admin/all?${params.toString()}`,
        { auth: true },
      );
      setProducts(res.data || []);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load products.",
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, toast]);

  useEffect(() => {
    const t = setTimeout(loadProducts, 180);
    return () => clearTimeout(t);
  }, [loadProducts]);

  async function handleReview(
    id: string,
    status: "approved" | "rejected",
    reason = "",
  ) {
    try {
      setBusyId(id);
      await apiRequest(`/api/pizzas/${id}/status`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ status, rejectionReason: reason }),
      });
      toast.success(`Pizza ${status}.`);
      setRejectTarget(null);
      setRejectionReason("");
      await Promise.all([loadProducts(), onStatsChange()]);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update product status.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTargetId) return;
    try {
      setBusyId(deleteTargetId);
      await apiRequest(`/api/pizzas/${deleteTargetId}`, {
        method: "DELETE",
        auth: true,
      });
      toast.info("Product removed.");
      setDeleteTargetId(null);
      await Promise.all([loadProducts(), onStatsChange()]);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete product.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-100">
            {mode === "approvals" ? "Product Approvals" : "All Products"} (
            {products.length})
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Approve vendor submissions to publish them live, or reject with feedback.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-[#170E0D]">
        <div className="flex flex-wrap gap-2">
          {["all", "pending", "approved", "rejected"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === st
                  ? "bg-red-600 text-white"
                  : "border border-stone-200 text-stone-700 hover:border-red-300 dark:border-stone-700 dark:text-stone-300"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search pizza or vendor..."
          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 sm:w-64"
        />
      </div>

      {loading ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#170E0D]">
          Loading products...
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#170E0D]">
          No products in this queue.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {products.map((pizza) => (
            <div
              key={pizza._id}
              className="flex flex-col gap-4 rounded-3xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-[#170E0D] sm:flex-row"
            >
              <img
                src={safeImgSrc(pizza.image)}
                alt={pizza.name}
                className="h-32 w-full shrink-0 rounded-2xl object-cover sm:w-32"
              />
              <div className="flex flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-stone-900 dark:text-stone-100">
                      {pizza.name}
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {pizza.category} •{" "}
                      <strong className="text-red-600 dark:text-red-400">
                        {formatCurrency(pizza.price)}
                      </strong>
                    </p>
                  </div>
                  <StatusBadge status={pizza.status} />
                </div>

                <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
                  Vendor: {pizza.vendorName} ({pizza.vendorEmail})
                </p>

                {pizza.description && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-stone-600 dark:text-stone-300">
                    {pizza.description}
                  </p>
                )}

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                  {pizza.status !== "approved" && (
                    <button
                      type="button"
                      disabled={busyId === pizza._id}
                      onClick={() => handleReview(pizza._id, "approved")}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      Approve
                    </button>
                  )}
                  {pizza.status !== "rejected" && (
                    <button
                      type="button"
                      disabled={busyId === pizza._id}
                      onClick={() => {
                        setRejectTarget(pizza);
                        setRejectionReason("");
                      }}
                      className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === pizza._id}
                    onClick={() => setDeleteTargetId(pizza._id)}
                    className="ml-auto rounded-xl bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:bg-red-950/50 dark:text-red-300"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(rejectTarget)}
        title={`Reject "${rejectTarget?.name || "Product"}"?`}
        description="Rejected items remain hidden from the public marketplace until the vendor edits and resubmits them."
        confirmLabel="Reject Product"
        loading={Boolean(busyId)}
        onConfirm={() => {
          if (rejectTarget) {
            handleReview(rejectTarget._id, "rejected", rejectionReason);
          }
        }}
        onCancel={() => setRejectTarget(null)}
      >
        <input
          type="text"
          value={rejectionReason}
          onChange={(e) => setRejectionReason(e.target.value)}
          placeholder="Optional note for vendor (e.g., unclear image)"
          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
        />
      </ConfirmModal>

      <ConfirmModal
        open={Boolean(deleteTargetId)}
        title="Delete Product?"
        description="This permanently deletes the pizza listing from the database."
        confirmLabel="Delete"
        loading={Boolean(busyId)}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
}

export function AdminOrdersPanel({
  onStatsChange,
}: {
  onStatsChange: () => Promise<void>;
}) {
  const toast = useToast();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());
      const res = await apiRequest<{ data: OrderRecord[] }>(
        `/api/admin/orders?${params.toString()}`,
        { auth: true },
      );
      setOrders(res.data || []);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load orders.",
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, toast]);

  useEffect(() => {
    const t = setTimeout(loadOrders, 180);
    return () => clearTimeout(t);
  }, [loadOrders]);

  async function handleStatusChange(orderId: string, nextStatus: string) {
    try {
      await apiRequest(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ status: nextStatus }),
      });
      toast.success(`Order updated to ${nextStatus}.`);
      await Promise.all([loadOrders(), onStatsChange()]);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Could not update order.",
      );
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-100">
        All Orders ({orders.length})
      </h2>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-[#170E0D]">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer or phone..."
          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 sm:w-64"
        />
      </div>

      <div className="overflow-x-auto rounded-3xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-[#170E0D]">
        {loading ? (
          <p className="p-8 text-center text-sm text-stone-500">Loading orders...</p>
        ) : orders.length === 0 ? (
          <p className="p-8 text-center text-sm text-stone-500">No orders found.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 dark:border-stone-800 dark:text-stone-400">
                <th className="px-5 py-3.5 font-semibold">Customer</th>
                <th className="px-4 py-3.5 font-semibold">Items</th>
                <th className="px-4 py-3.5 font-semibold">Total</th>
                <th className="px-4 py-3.5 font-semibold">Payment</th>
                <th className="px-4 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 text-right font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {orders.map((order) => (
                <tr key={order._id}>
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-stone-900 dark:text-stone-100">
                      {order.customerName}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      {order.customerEmail}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-stone-700 dark:text-stone-300">
                    {order.items
                      .map((i) => `${i.name} × ${i.quantity}`)
                      .join(", ")}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-red-600 dark:text-red-400">
                    {formatCurrency(order.totalAmount)}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge
                      status={
                        order.paymentStatus === "demo_paid"
                          ? "demo_paid"
                          : "unpaid"
                      }
                    />
                  </td>
                  <td className="px-4 py-3.5">
                    <select
                      value={order.status}
                      onChange={(e) =>
                        handleStatusChange(order._id, e.target.value)
                      }
                      className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-800 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
                    >
                      <option value="pending">pending</option>
                      <option value="accepted">accepted</option>
                      <option value="completed">completed</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </td>
                  <td className="px-5 py-3.5 text-right text-stone-500 dark:text-stone-400">
                    {formatDate(order.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function AdminPaymentsPanel() {
  const toast = useToast();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadPayments = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      const res = await apiRequest<{ data: PaymentRecord[] }>(
        `/api/admin/payments?${params.toString()}`,
        { auth: true },
      );
      setPayments(res.data || []);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load payments.",
      );
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    const t = setTimeout(loadPayments, 180);
    return () => clearTimeout(t);
  }, [loadPayments]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-100">
            Vendor Premium Payment Records ({payments.length})
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Independently verified Stripe Checkout one-time payments stored in campis_pizza.payments.
          </p>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search email or session ID..."
          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 sm:w-64"
        />
      </div>

      <div className="overflow-x-auto rounded-3xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-[#170E0D]">
        {loading ? (
          <p className="p-8 text-center text-sm text-stone-500">
            Loading payment records...
          </p>
        ) : payments.length === 0 ? (
          <p className="p-8 text-center text-sm text-stone-500">
            No verified Vendor Premium payments recorded yet.
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 dark:border-stone-800 dark:text-stone-400">
                <th className="px-5 py-3.5 font-semibold">Vendor</th>
                <th className="px-4 py-3.5 font-semibold">Session / Payment Intent</th>
                <th className="px-4 py-3.5 font-semibold">Price ID</th>
                <th className="px-4 py-3.5 font-semibold">Amount</th>
                <th className="px-4 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 text-right font-semibold">Verified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {payments.map((pay) => (
                <tr key={pay._id}>
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-stone-900 dark:text-stone-100">
                      {pay.email}
                    </p>
                    <p className="font-mono text-[10px] text-stone-500">
                      {pay.userId}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[10px] text-stone-600 dark:text-stone-300">
                    <p className="max-w-52 truncate">{pay.sessionId}</p>
                    {pay.paymentIntentId && (
                      <p className="max-w-52 truncate text-stone-400">
                        {pay.paymentIntentId}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[11px] text-stone-600 dark:text-stone-300">
                    {pay.priceId || "—"}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(pay.amount, pay.currency)}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={pay.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right text-stone-500 dark:text-stone-400">
                    {formatDate(pay.verifiedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function AdminSettingsPanel() {
  return (
    <div className="space-y-6">
      <ProfileSettingsPanel />

      <div className="max-w-2xl rounded-3xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-[#170E0D]">
        <h3 className="font-serif text-xl font-bold text-stone-900 dark:text-stone-100">
          Admin Security &amp; Role Promotion Policy
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
          Admin accounts cannot be created from the public signup form. To promote an existing registered user to Admin, update their document directly in MongoDB database{" "}
          <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono dark:bg-stone-800">
            campis_pizza.users
          </code>
          :
        </p>
        <pre className="mt-3 overflow-x-auto rounded-2xl bg-stone-950 p-4 font-mono text-xs text-stone-100">
{`db.users.updateOne(
  { email: "your-admin-email@example.com" },
  { $set: { role: "admin", updatedAt: new Date() } }
)`}
        </pre>
      </div>
    </div>
  );
}
