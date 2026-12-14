"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth, useToast } from "@/context/AppProviders";
import {
  formatCurrency,
  formatDate,
  type OrderRecord,
} from "@/lib/constants";
import ConfirmModal from "@/components/ConfirmModal";

export default function OrdersPage() {
  const router = useRouter();
  const { user, authLoading } = useAuth();
  const toast = useToast();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await apiRequest<{ data?: OrderRecord[] }>(
        "/api/orders/mine",
        { auth: true },
      );
      setOrders(res.data || []);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load your orders.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push("/login?redirect=/orders");
      return;
    }
    let active = true;
    async function initialLoad() {
      try {
        const res = await apiRequest<{ data?: OrderRecord[] }>(
          "/api/orders/mine",
          { auth: true },
        );
        if (active) {
          setOrders(res.data || []);
          setError("");
        }
      } catch (err: unknown) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load your orders.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    initialLoad();
    return () => {
      active = false;
    };
  }, [authLoading, user, router]);

  async function handleDemoPay(orderId: string) {
    try {
      setActionLoading(true);
      await apiRequest(`/api/orders/${orderId}/demo-pay`, {
        method: "POST",
        auth: true,
      });
      toast.success("Demo Payment recorded (no real charge).");
      await fetchOrders();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Demo payment action failed.",
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function confirmCancelOrder() {
    if (!cancelOrderId) return;
    try {
      setActionLoading(true);
      await apiRequest(`/api/orders/${cancelOrderId}/status`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ status: "cancelled" }),
      });
      toast.info("Order cancelled.");
      setCancelOrderId(null);
      await fetchOrders();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Could not cancel order.",
      );
    } finally {
      setActionLoading(false);
    }
  }

  if (authLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-stone-500">
        Loading...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-stone-900 dark:text-stone-100">
            My Orders
          </h1>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            Track your CAMPI&apos;S PIZZA deliveries. Manage all details anytime in your Dashboard.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard?tab=orders"
            className="rounded-xl border border-stone-300 px-4 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
          >
            Open Dashboard
          </Link>
          <Link
            href="/browse"
            className="rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-red-700"
          >
            + Order Pizza
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#170E0D]">
          Loading your orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center dark:border-stone-800 dark:bg-[#170E0D]">
          <p className="text-sm text-stone-600 dark:text-stone-400">
            You haven&apos;t placed any orders yet.
          </p>
          <Link
            href="/browse"
            className="mt-4 inline-block rounded-xl bg-red-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
          >
            Browse Pizzas
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order._id}
              className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-[#170E0D]"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-stone-500 dark:text-stone-400">
                    Order #{order._id} • {formatDate(order.createdAt)}
                  </p>
                  <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
                    {order.items
                      .map((item) => `${item.name} × ${item.quantity}`)
                      .join(", ")}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold uppercase text-stone-700 dark:bg-stone-800 dark:text-stone-200">
                    {order.status}
                  </span>
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                    {order.paymentStatus === "demo_paid"
                      ? "Demo Payment Paid"
                      : "Pay on Delivery"}
                  </span>
                  <span className="text-lg font-extrabold text-red-600 dark:text-red-400">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-stone-100 pt-4 dark:border-stone-800">
                <div className="space-y-1 text-xs text-stone-600 dark:text-stone-400">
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
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {order.paymentStatus !== "demo_paid" &&
                    order.status !== "cancelled" && (
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleDemoPay(order._id)}
                        className="rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                      >
                        Demo Payment (Test)
                      </button>
                    )}

                  {order.status === "pending" && (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => setCancelOrderId(order._id)}
                      className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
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
        title="Cancel Pending Order"
        description="Are you sure you want to cancel this pizza order? This action cannot be undone."
        confirmLabel="Yes, Cancel Order"
        loading={actionLoading}
        onConfirm={confirmCancelOrder}
        onCancel={() => setCancelOrderId(null)}
      />
    </div>
  );
}
