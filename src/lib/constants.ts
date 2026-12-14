export const PIZZA_CATEGORIES = [
  "Classic Pizzas",
  "Vegetarian Pizzas",
  "Meat Lovers",
  "Specialty Gourmet",
  "Sides & Appetizers",
  "Beverages & Desserts",
] as const;

export type PizzaCategory = (typeof PIZZA_CATEGORIES)[number];

export const CATEGORY_CARDS: {
  title: string;
  filterValue: PizzaCategory;
  subtitle: string;
  img: string;
}[] = [
  {
    title: "Classic Pizzas",
    filterValue: "Classic Pizzas",
    subtitle: "Stone-baked everyday favorites",
    img: "/Classic Pizzas.avif",
  },
  {
    title: "Vegetarian Pizzas",
    filterValue: "Vegetarian Pizzas",
    subtitle: "Garden-fresh toppings & herbs",
    img: "/vegetian Pizzas.jpg",
  },
  {
    title: "Meat Lovers",
    filterValue: "Meat Lovers",
    subtitle: "Hearty cured meats & bold spice",
    img: "/meat lover.jpg",
  },
  {
    title: "Specialty Gourmet",
    filterValue: "Specialty Gourmet",
    subtitle: "Chef signature combinations",
    img: "/Specialty Gourmet .jpg",
  },
  {
    title: "Sides & Appetizers",
    filterValue: "Sides & Appetizers",
    subtitle: "Crispy starters to share",
    img: "/Sides  Appetizers.jpg",
  },
  {
    title: "Beverages & Desserts",
    filterValue: "Beverages & Desserts",
    subtitle: "Chilled drinks & sweet treats",
    img: "/Beverages & Desserts.jpg",
  },
];

export type UserRole = "user" | "vendor" | "admin";
export type PizzaStatus = "pending" | "approved" | "rejected";
export type OrderStatus = "pending" | "accepted" | "cancelled" | "completed";

export interface AuthUser {
  _id: string;
  id: string;
  name: string;
  email: string;
  role: UserRole;
  premium: boolean;
  isPremium?: boolean;
  image?: string;
  phone?: string;
  address?: string;
  premiumActivatedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  productCount?: number;
  orderCount?: number;
  paymentCount?: number;
}

export interface PizzaItem {
  _id: string;
  name: string;
  description?: string;
  price: number;
  category: string;
  image?: string;
  address?: string;
  vendorId: string;
  vendorName?: string;
  vendorEmail?: string;
  vendor?: {
    name?: string;
    image?: string;
    address?: string;
  };
  status: PizzaStatus;
  rejectionReason?: string;
  isAvailable?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface OrderItem {
  pizzaId: string;
  name: string;
  price: number;
  quantity: number;
  lineTotal?: number;
  vendorId?: string;
  vendorName?: string;
  image?: string;
}

export interface OrderRecord {
  _id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  vendorId?: string;
  vendorIds?: string[];
  items: OrderItem[];
  totalAmount: number;
  deliveryAddress: string;
  phone: string;
  notes?: string;
  status: OrderStatus;
  paymentMode?: string;
  paymentStatus?: string;
  isDemoPayment?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentRecord {
  _id: string;
  userId: string;
  email: string;
  sessionId: string;
  paymentIntentId?: string;
  priceId?: string;
  amount: number;
  amountCents?: number;
  currency: string;
  status: string;
  purpose?: string;
  createdAt?: string;
  verifiedAt?: string;
}

export function safeImgSrc(
  src?: string | null,
  fallback = "/Classic Pizzas.avif",
): string {
  if (!src || !src.trim()) return encodeURI(fallback);
  const trimmed = src.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return encodeURI(normalized);
}

export function formatCurrency(amount: number | string | undefined, currency = "USD") {
  const num = Number(amount || 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
