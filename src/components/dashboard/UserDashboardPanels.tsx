"use client";

import { useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";
import { useToast } from "@/context/AppProviders";
import {
  formatCurrency,
  formatDate,
  type OrderRecord,
} from "@/lib/constants";
import ConfirmModal from "@/components/ConfirmModal";
import { StatCard, StatusBadge } from "@/components/dashboard/DashboardShared";

export function UserOverviewPanel({
  orders,
  loading,
  onNavigate,
}: {
  orders: OrderRecord[];
  loading: boolean;
  onNavigate: (tab: string) => void;
}) {
  const total = orders.length;
  const pending = orders.filter((o) => o.status === "pending").length;
  const accepted = orders.filter(
    (o) => o.status === "accepted" || o.status === "completed",
  ).length;
  const cancelled = orders.filter((o) => o.status === "cancelled").length;
  const recent = orders.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Orders" value={total} accent="red" />
        <StatCard label="Pending" value={pending} accent="amber" />
        <StatCard
          label="Accepted / Completed"
          value={accepted}
          accent="emerald"
        />
        <StatCard label="Cancelled" value={cancelled} accent="stone" />
      </div>

      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-[#170E0D]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-bold text-stone-900 dark:text-stone-100">
              Recent Orders
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Latest activity on your account.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate("orders")}
              className="rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
            >
              View All Orders
            </button>
            <Link
              href="/browse"
              className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
            >
              Order Pizza
            </Link>
          </div>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-stone-500">
            Loading orders...
          </p>
        ) : recent.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-stone-500 dark:text-stone-400">
              You haven&apos;t placed any orders yet.
            </p>
            <Link
              href="/browse"
              className="mt-3 inline-block rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Browse Pizzas
            </Link>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500 dark:border-stone-800 dark:text-stone-400">
                  <th className="py-3 pr-4 font-semibold">Items</th>
                  <th className="py-3 pr-4 font-semibold">Date</th>
                  <th className="py-3 pr-4 font-semibold">Total</th>
                  <th className="py-3 pr-4 font-semibold">Payment</th>
                  <th className="py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800/80">
                {recent.map((order) => (
                  <tr key={order._id}>
                    <td className="py-3 pr-4 font-medium text-stone-900 dark:text-stone-100">
                      {order.items
                        .map((i) => `${i.name} × ${i.quantity}`)
                        .join(", ")}
                    </td>
                    <td className="py-3 pr-4 text-stone-500 dark:text-stone-400">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="py-3 pr-4 font-bold text-red-600 dark:text-red-400">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge
                        status={
                          order.paymentStatus === "demo_paid"
                            ? "demo_paid"
                            : "unpaid"
                        }
                      />
                    </td>
                    <td className="py-3">
                      <StatusBadge status={order.status} />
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

export function UserOrdersPanel({
  orders,
  loading,
  onReload,
}: {
  orders: OrderRecord[];
  loading: boolean;
  onReload: () => Promise<void>;
}) {
  const toast = useToast();
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function confirmCancel() {
    if (!cancelOrderId) return;
    try {
      setBusyId(cancelOrderId);
      await apiRequest(`/api/orders/${cancelOrderId}/status`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ status: "cancelled" }),
      });
      toast.info("Order cancelled.");
      setCancelOrderId(null);
      await onReload();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Could not cancel order.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDemoPay(orderId: string) {
    try {
      setBusyId(orderId);
      await apiRequest(`/api/orders/${orderId}/demo-pay`, {
        method: "POST",
        auth: true,
      });
      toast.success("Demo Payment completed (test only — no real charge).");
      await onReload();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Demo payment failed.",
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
            My Orders
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Pending orders can be cancelled before the vendor kitchen accepts them. Customer payments are demo/pay-on-delivery only.
          </p>
        </div>
        <Link
          href="/browse"
          className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
        >
          + Order Pizza
        </Link>
      </div>

      {loading ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#170E0D]">
          Loading your orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center dark:border-stone-800 dark:bg-[#170E0D]">
          <p className="text-sm text-stone-600 dark:text-stone-400">
            No orders placed yet.
          </p>
          <Link
            href="/browse"
            className="mt-4 inline-block rounded-xl bg-red-600 px-5 py-2.5 text-xs font-semibold text-white"
          >
            Browse Pizzas
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order._id}
              className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-[#170E0D]"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] text-stone-500 dark:text-stone-400">
                    Order #{order._id} • {formatDate(order.createdAt)}
                  </p>
                  <div className="mt-2 space-y-1">
                    {order.items.map((item, idx) => (
                      <p
                        key={`${order._id}-${idx}`}
                        className="text-sm font-semibold text-stone-900 dark:text-stone-100"
                      >
                        {item.name} × {item.quantity}{" "}
                        <span className="text-xs font-normal text-stone-500 dark:text-stone-400">
                          ({formatCurrency(item.price)} each)
                        </span>
                      </p>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={order.status} />
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                    {order.paymentStatus === "demo_paid"
                      ? "Demo Payment Paid"
                      : "Pay on Delivery"}
                  </span>
                  <span className="text-lg font-extrabold text-red-600 dark:text-red-400">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-stone-100 pt-3.5 text-xs text-stone-600 dark:border-stone-800 dark:text-stone-400">
                <div className="space-y-1">
                  <p>
                    <strong className="text-stone-800 dark:text-stone-200">
                      Delivery:
                    </strong>{" "}
                    {order.deliveryAddress} ({order.phone})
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

                <div className="flex flex-wrap items-center gap-2">
                  {order.paymentStatus !== "demo_paid" &&
                    order.status !== "cancelled" && (
                      <button
                        type="button"
                        disabled={busyId === order._id}
                        onClick={() => handleDemoPay(order._id)}
                        className="rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 disabled:opacity-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                      >
                        Demo Payment (Test Only)
                      </button>
                    )}

                  {order.status === "pending" && (
                    <button
                      type="button"
                      disabled={busyId === order._id}
                      onClick={() => setCancelOrderId(order._id)}
                      className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelOrderId)}
        title="Cancel Order?"
        description="Are you sure you want to cancel this pending pizza order?"
        confirmLabel="Cancel Order"
        loading={Boolean(busyId)}
        onConfirm={confirmCancel}
        onCancel={() => setCancelOrderId(null)}
      />
    </div>
  );
}
