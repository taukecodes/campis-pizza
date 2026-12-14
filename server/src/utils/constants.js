const PIZZA_CATEGORIES = [
  "Classic Pizzas",
  "Vegetarian Pizzas",
  "Meat Lovers",
  "Specialty Gourmet",
  "Sides & Appetizers",
  "Beverages & Desserts",
];

const PIZZA_STATUSES = ["pending", "approved", "rejected"];
const ORDER_STATUSES = ["pending", "accepted", "cancelled", "completed"];

function normalizeCategory(category) {
  const trimmed = String(category || "").trim();
  if (!trimmed) return "Classic Pizzas";
  if (trimmed === "Specialty Gourmet Pizzas") return "Specialty Gourmet";
  return trimmed;
}

module.exports = {
  PIZZA_CATEGORIES,
  PIZZA_STATUSES,
  ORDER_STATUSES,
  normalizeCategory,
};
