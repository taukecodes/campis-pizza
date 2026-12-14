const { getDB, mongoose } = require("../config/db");
const {
  normalizePremium,
  normalizeRole,
  sanitizeUser,
} = require("../utils/userHelpers");

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function getAdminOverview(_req, res) {
  try {
    const db = getDB();
    const [rawUsers, pizzas, orders, payments] = await Promise.all([
      db
        .collection("users")
        .find({}, { projection: { password: 0 } })
        .sort({ createdAt: -1 })
        .toArray(),
      db.collection("pizzas").find({}).sort({ createdAt: -1 }).toArray(),
      db.collection("orders").find({}).sort({ createdAt: -1 }).toArray(),
      db.collection("payments").find({}).sort({ verifiedAt: -1 }).toArray(),
    ]);

    const users = rawUsers.map(sanitizeUser);
    const vendors = users.filter((u) => u.role === "vendor");
    const customers = users.filter((u) => u.role === "user");
    const admins = users.filter((u) => u.role === "admin");
    const premiumVendors = vendors.filter((u) => normalizePremium(u));

    const pendingProducts = pizzas.filter((p) => p.status === "pending");
    const approvedProducts = pizzas.filter((p) => p.status === "approved");
    const rejectedProducts = pizzas.filter((p) => p.status === "rejected");

    const pendingOrders = orders.filter((o) => o.status === "pending");
    const acceptedOrders = orders.filter((o) => o.status === "accepted");
    const completedOrders = orders.filter((o) => o.status === "completed");
    const cancelledOrders = orders.filter((o) => o.status === "cancelled");

    const paidPayments = payments.filter((p) => p.status === "paid");
    const totalPaymentRevenue = Number(
      paidPayments
        .reduce((acc, p) => acc + Number(p.amount || 0), 0)
        .toFixed(2),
    );

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers: users.length,
        totalVendors: vendors.length,
        totalCustomers: customers.length,
        totalAdmins: admins.length,
        premiumVendors: premiumVendors.length,
        freeVendors: vendors.length - premiumVendors.length,
        totalProducts: pizzas.length,
        pendingProducts: pendingProducts.length,
        approvedProducts: approvedProducts.length,
        rejectedProducts: rejectedProducts.length,
        totalOrders: orders.length,
        pendingOrders: pendingOrders.length,
        acceptedOrders: acceptedOrders.length,
        completedOrders: completedOrders.length,
        cancelledOrders: cancelledOrders.length,
        completedPayments: paidPayments.length,
        totalPaymentRevenue,
      },
      recentUsers: users.slice(0, 6),
      recentOrders: orders.slice(0, 6),
      recentPayments: paidPayments.slice(0, 6),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function getAdminUsers(req, res) {
  try {
    const db = getDB();
    const { search, role, premium } = req.query;

    const query = {};
    if (search && String(search).trim()) {
      const q = escapeRegex(String(search).trim());
      query.$or = [
        { name: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
      ];
    }

    if (role && role !== "all") {
      const targetRole = normalizeRole(role);
      if (targetRole === "user") {
        query.role = { $in: ["user", "customer"] };
      } else {
        query.role = targetRole;
      }
    }

    const [rawUsers, pizzas, orders] = await Promise.all([
      db
        .collection("users")
        .find(query, { projection: { password: 0 } })
        .sort({ createdAt: -1 })
        .toArray(),
      db
        .collection("pizzas")
        .find({}, { projection: { vendorId: 1, status: 1 } })
        .toArray(),
      db
        .collection("orders")
        .find({}, { projection: { customerId: 1, totalAmount: 1 } })
        .toArray(),
    ]);

    let users = rawUsers.map((u) => {
      const clean = sanitizeUser(u);
      const productCount = pizzas.filter(
        (p) => p.vendorId === clean.id,
      ).length;
      const orderCount = orders.filter(
        (o) => o.customerId === clean.id,
      ).length;
      return {
        ...clean,
        productCount,
        orderCount,
      };
    });

    if (premium === "premium") {
      users = users.filter((u) => u.premium === true);
    } else if (premium === "normal") {
      users = users.filter((u) => u.premium === false);
    }

    return res.status(200).json({ success: true, data: users });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function getAdminUserById(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid user ID." });
    }

    const db = getDB();
    const user = await db
      .collection("users")
      .findOne(
        { _id: new mongoose.Types.ObjectId(id) },
        { projection: { password: 0 } },
      );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const clean = sanitizeUser(user);
    const [products, orders, payments] = await Promise.all([
      db.collection("pizzas").find({ vendorId: clean.id }).toArray(),
      db.collection("orders").find({ customerId: clean.id }).toArray(),
      db.collection("payments").find({ userId: clean.id }).toArray(),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        ...clean,
        productCount: products.length,
        orderCount: orders.length,
        paymentCount: payments.length,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function getAdminOrders(req, res) {
  try {
    const { status, search } = req.query;
    const query = {};
    if (status && status !== "all") {
      query.status = String(status).trim();
    }
    if (search && String(search).trim()) {
      const q = escapeRegex(String(search).trim());
      query.$or = [
        { customerName: { $regex: q, $options: "i" } },
        { customerEmail: { $regex: q, $options: "i" } },
        { phone: { $regex: q, $options: "i" } },
      ];
    }

    const orders = await getDB()
      .collection("orders")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function getAdminPayments(req, res) {
  try {
    const { search } = req.query;
    const query = {};
    if (search && String(search).trim()) {
      const q = escapeRegex(String(search).trim());
      query.$or = [
        { email: { $regex: q, $options: "i" } },
        { sessionId: { $regex: q, $options: "i" } },
        { paymentIntentId: { $regex: q, $options: "i" } },
      ];
    }

    const payments = await getDB()
      .collection("payments")
      .find(query)
      .sort({ verifiedAt: -1, createdAt: -1 })
      .toArray();

    return res.status(200).json({ success: true, data: payments });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  getAdminOverview,
  getAdminUsers,
  getAdminUserById,
  getAdminOrders,
  getAdminPayments,
};
