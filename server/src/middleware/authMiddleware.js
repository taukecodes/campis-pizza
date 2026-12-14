const jwt = require("jsonwebtoken");
const { connectDB, getDB, mongoose } = require("../config/db");
const {
  getJwtSecret,
  normalizeRole,
  sanitizeUser,
} = require("../utils/userHelpers");

async function resolveUserFromAuthHeader(authHeader) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const decoded = jwt.verify(token, getJwtSecret());
  if (!decoded?.id || !mongoose.Types.ObjectId.isValid(decoded.id)) {
    return null;
  }

  await connectDB();
  const user = await getDB()
    .collection("users")
    .findOne(
      { _id: new mongoose.Types.ObjectId(decoded.id) },
      { projection: { password: 0 } },
    );

  return user ? sanitizeUser(user) : null;
}

async function protectRoute(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const user = await resolveUserFromAuthHeader(authHeader);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found or invalid token.",
      });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired session.",
    });
  }
}

async function attachUserIfPresent(req, _res, next) {
  try {
    req.user = await resolveUserFromAuthHeader(req.headers.authorization || "");
  } catch {
    req.user = null;
  }
  next();
}

function requireRole(...roles) {
  const allowedRoles = roles.map(normalizeRole);
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(normalizeRole(req.user.role))) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: insufficient permissions.",
      });
    }
    next();
  };
}

module.exports = {
  protectRoute,
  attachUserIfPresent,
  requireRole,
};
