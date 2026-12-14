function normalizeRole(role) {
  const val = String(role || "")
    .trim()
    .toLowerCase();
  if (val === "admin") return "admin";
  if (val === "vendor") return "vendor";
  return "user";
}

function isUserOrCustomerRole(role) {
  return normalizeRole(role) === "user";
}

function normalizePremium(user) {
  return Boolean(user?.premium ?? user?.isPremium ?? false);
}

function sanitizeUser(user) {
  if (!user) return null;
  const premium = normalizePremium(user);
  return {
    _id: user._id ? user._id.toString() : "",
    id: user._id ? user._id.toString() : "",
    name: user.name || "",
    email: user.email || "",
    role: normalizeRole(user.role),
    premium,
    isPremium: premium,
    image: user.image || user.avatar || user.profileImage || "",
    phone: user.phone || "",
    address: user.address || "",
    premiumActivatedAt: user.premiumActivatedAt || null,
    createdAt: user.createdAt || null,
    updatedAt: user.updatedAt || null,
  };
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is missing in environment variables.");
  }
  return secret;
}

function isValidImageUrl(value) {
  if (!value) return true;
  const trimmed = String(value).trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

module.exports = {
  normalizeRole,
  isUserOrCustomerRole,
  normalizePremium,
  sanitizeUser,
  getJwtSecret,
  isValidImageUrl,
};
