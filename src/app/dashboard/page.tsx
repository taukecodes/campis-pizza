"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth, useToast } from "@/context/AppProviders";
import {
  safeImgSrc,
  type OrderRecord,
  type PaymentRecord,
  type PizzaItem,
} from "@/lib/constants";
import { CloseIcon, CrownIcon, MenuIcon } from "@/components/Icons";
import { ProfileSettingsPanel } from "@/components/dashboard/DashboardShared";
import {
  UserOrdersPanel,
  UserOverviewPanel,
} from "@/components/dashboard/UserDashboardPanels";
import {
  VendorAddProductPanel,
  VendorOrdersPanel,
  VendorOverviewPanel,
  VendorPremiumPanel,
  VendorProductsPanel,
} from "@/components/dashboard/VendorDashboardPanels";
import {
  AdminOrdersPanel,
  AdminOverviewPanel,
  AdminPaymentsPanel,
  AdminProductsPanel,
  AdminSettingsPanel,
  AdminUsersDirectoryPanel,
  type AdminStatsSummary,
} from "@/components/dashboard/AdminDashboardPanels";

interface NavTab {
  id: string;
  label: string;
  badge?: string | number;
}

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, authLoading } = useAuth();
  const toast = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // User data
  const [userOrders, setUserOrders] = useState<OrderRecord[]>([]);
  const [userLoading, setUserLoading] = useState(false);

  // Vendor data
  const [vendorProducts, setVendorProducts] = useState<PizzaItem[]>([]);
  const [vendorOrders, setVendorOrders] = useState<OrderRecord[]>([]);
  const [vendorLoading, setVendorLoading] = useState(false);

  // Admin data
  const [adminStats, setAdminStats] = useState<AdminStatsSummary | null>(null);
  const [adminRecentPayments, setAdminRecentPayments] = useState<PaymentRecord[]>(
    [],
  );

  const navTabs = useMemo<NavTab[]>(() => {
    if (!user) return [];
    if (user.role === "admin") {
      return [
        { id: "overview", label: "Overview" },
        {
          id: "approvals",
          label: "Product Approvals",
          badge: adminStats?.pendingProducts || undefined,
        },
        { id: "products", label: "All Products" },
        { id: "users", label: "All Users" },
        { id: "vendors", label: "All Vendors" },
        { id: "customers", label: "All Customers" },
        { id: "orders", label: "All Orders" },
        { id: "payments", label: "Payment Records" },
        { id: "settings", label: "Settings" },
      ];
    }
    if (user.role === "vendor") {
      return [
        { id: "overview", label: "Overview" },
        { id: "products", label: "My Products", badge: vendorProducts.length },
        { id: "add-product", label: "Add Product" },
        { id: "orders", label: "Incoming Orders", badge: vendorOrders.length },
        {
          id: "premium",
          label: "Premium Status",
          badge: user.premium ? "PRO" : "FREE",
        },
        { id: "profile", label: "Profile Settings" },
      ];
    }
    return [
      { id: "overview", label: "Overview" },
      { id: "orders", label: "My Orders", badge: userOrders.length },
      { id: "profile", label: "Profile Settings" },
    ];
  }, [user, adminStats, vendorProducts.length, vendorOrders.length, userOrders.length]);

  const requestedTab = searchParams.get("tab") || "overview";
  const activeTab = navTabs.some((t) => t.id === requestedTab)
    ? requestedTab
    : "overview";

  function selectTab(tabId: string) {
    setSidebarOpen(false);
    router.replace(`/dashboard?tab=${tabId}`, { scroll: false });
  }

  const loadUserOrders = useCallback(async () => {
    try {
      setUserLoading(true);
      const res = await apiRequest<{ data: OrderRecord[] }>("/api/orders/mine", {
        auth: true,
      });
      setUserOrders(res.data || []);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load your orders.",
      );
    } finally {
      setUserLoading(false);
    }
  }, [toast]);

  const loadVendorData = useCallback(async () => {
    try {
      setVendorLoading(true);
      const [prodRes, ordRes] = await Promise.all([
        apiRequest<{ data: PizzaItem[] }>("/api/pizzas/vendor/mine", {
          auth: true,
        }),
        apiRequest<{ data: OrderRecord[] }>("/api/orders/vendor", {
          auth: true,
        }),
      ]);
      setVendorProducts(prodRes.data || []);
      setVendorOrders(ordRes.data || []);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load vendor data.",
      );
    } finally {
      setVendorLoading(false);
    }
  }, [toast]);

  const loadAdminOverview = useCallback(async () => {
    try {
      const res = await apiRequest<{
        stats: AdminStatsSummary;
        recentPayments: PaymentRecord[];
      }>("/api/admin/overview", { auth: true });
      setAdminStats(res.stats);
      setAdminRecentPayments(res.recentPayments || []);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load admin overview.",
      );
    }
  }, [toast]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push("/login?redirect=/dashboard");
      return;
    }

    let active = true;
    async function initDashboardData() {
      try {
        if (user?.role === "admin") {
          const res = await apiRequest<{
            stats: AdminStatsSummary;
            recentPayments: PaymentRecord[];
          }>("/api/admin/overview", { auth: true });
          if (active) {
            setAdminStats(res.stats);
            setAdminRecentPayments(res.recentPayments || []);
          }
        } else if (user?.role === "vendor") {
          const [prodRes, ordRes] = await Promise.all([
            apiRequest<{ data: PizzaItem[] }>("/api/pizzas/vendor/mine", {
              auth: true,
            }),
            apiRequest<{ data: OrderRecord[] }>("/api/orders/vendor", {
              auth: true,
            }),
          ]);
          if (active) {
            setVendorProducts(prodRes.data || []);
            setVendorOrders(ordRes.data || []);
          }
        } else {
          const res = await apiRequest<{ data: OrderRecord[] }>(
            "/api/orders/mine",
            { auth: true },
          );
          if (active) setUserOrders(res.data || []);
        }
      } catch (err: unknown) {
        if (active) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Failed to load dashboard data.",
          );
        }
      }
    }

    initDashboardData();
    return () => {
      active = false;
    };
  }, [authLoading, user, router, toast]);

  if (authLoading || !user) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-stone-500">
        Loading your dashboard...
      </div>
    );
  }

  const avatarUrl = user.image?.trim() ? safeImgSrc(user.image, "") : "";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Mobile Header Bar */}
      <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xs dark:border-stone-800 dark:bg-[#170E0D] lg:hidden">
        <div className="flex items-center gap-3">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={user.name}
              className="h-10 w-10 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white">
              {user.name.charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            <p className="text-sm font-bold text-stone-900 dark:text-stone-100">
              {user.name}
            </p>
            <p className="text-[11px] font-bold uppercase text-red-600 dark:text-red-400">
              {user.role} dashboard
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSidebarOpen((p) => !p)}
          className="rounded-xl border border-stone-300 p-2 text-stone-800 dark:border-stone-700 dark:text-stone-200"
        >
          {sidebarOpen ? (
            <CloseIcon className="h-5 w-5" />
          ) : (
            <MenuIcon className="h-5 w-5" />
          )}
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen ? "block" : "hidden"
          } lg:col-span-3 lg:block`}
        >
          <div className="sticky top-24 space-y-5 rounded-3xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-[#170E0D]">
            <div className="flex items-center gap-3 border-b border-stone-100 pb-4 dark:border-stone-800">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={user.name}
                  className="h-12 w-12 shrink-0 rounded-full border border-red-300 object-cover"
                />
              ) : (
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-600 text-base font-bold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-stone-900 dark:text-stone-100">
                  {user.name}
                </p>
                <p className="truncate text-[11px] text-stone-500 dark:text-stone-400">
                  {user.email}
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold uppercase text-red-700 dark:bg-red-950/60 dark:text-red-300">
                    {user.role}
                  </span>
                  {user.role === "vendor" && (
                    <span
                      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        user.premium
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200"
                          : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300"
                      }`}
                    >
                      {user.premium && <CrownIcon className="h-2.5 w-2.5" />}
                      {user.premium ? "Premium" : "Free"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <nav className="space-y-1.5">
              {navTabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => selectTab(tab.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                      active
                        ? "bg-red-600 text-white shadow-xs"
                        : "text-stone-700 hover:bg-red-50 hover:text-red-700 dark:text-stone-300 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.badge !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300"
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-stone-100 pt-4 dark:border-stone-800">
              <Link
                href="/browse"
                className="block w-full rounded-xl border border-stone-200 py-2 text-center text-xs font-semibold text-stone-700 hover:border-red-300 hover:text-red-600 dark:border-stone-700 dark:text-stone-300"
              >
                Browse Public Menu
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <section className="min-w-0 lg:col-span-9">
          {user.role === "user" && (
            <>
              {activeTab === "overview" && (
                <UserOverviewPanel
                  orders={userOrders}
                  loading={userLoading}
                  onNavigate={selectTab}
                />
              )}
              {activeTab === "orders" && (
                <UserOrdersPanel
                  orders={userOrders}
                  loading={userLoading}
                  onReload={loadUserOrders}
                />
              )}
              {activeTab === "profile" && <ProfileSettingsPanel />}
            </>
          )}

          {user.role === "vendor" && (
            <>
              {activeTab === "overview" && (
                <VendorOverviewPanel
                  products={vendorProducts}
                  orders={vendorOrders}
                  onNavigate={selectTab}
                />
              )}
              {activeTab === "products" && (
                <VendorProductsPanel
                  products={vendorProducts}
                  loading={vendorLoading}
                  onReload={loadVendorData}
                  onGoToAdd={() => selectTab("add-product")}
                />
              )}
              {activeTab === "add-product" && (
                <VendorAddProductPanel
                  onCreated={async () => {
                    await loadVendorData();
                    selectTab("products");
                  }}
                  onGoToPremium={() => selectTab("premium")}
                />
              )}
              {activeTab === "orders" && (
                <VendorOrdersPanel
                  orders={vendorOrders}
                  loading={vendorLoading}
                  onReload={loadVendorData}
                />
              )}
              {activeTab === "premium" && <VendorPremiumPanel />}
              {activeTab === "profile" && <ProfileSettingsPanel />}
            </>
          )}

          {user.role === "admin" && (
            <>
              {activeTab === "overview" && (
                <AdminOverviewPanel
                  stats={adminStats}
                  recentPayments={adminRecentPayments}
                  onNavigate={selectTab}
                />
              )}
              {activeTab === "approvals" && (
                <AdminProductsPanel
                  key="approvals"
                  mode="approvals"
                  onStatsChange={loadAdminOverview}
                />
              )}
              {activeTab === "products" && (
                <AdminProductsPanel
                  key="all"
                  mode="all"
                  onStatsChange={loadAdminOverview}
                />
              )}
              {activeTab === "users" && (
                <AdminUsersDirectoryPanel key="all" mode="all" />
              )}
              {activeTab === "vendors" && (
                <AdminUsersDirectoryPanel key="vendors" mode="vendors" />
              )}
              {activeTab === "customers" && (
                <AdminUsersDirectoryPanel key="customers" mode="customers" />
              )}
              {activeTab === "orders" && (
                <AdminOrdersPanel onStatsChange={loadAdminOverview} />
              )}
              {activeTab === "payments" && <AdminPaymentsPanel />}
              {activeTab === "settings" && <AdminSettingsPanel />}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-stone-500">
          Loading dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
