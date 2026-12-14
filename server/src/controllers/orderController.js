const { getDB, mongoose } = require("../config/db");
const { ORDER_STATUSES } = require("../utils/constants");
const { normalizeRole, normalizePremium, sanitizeUser } = require("../utils/userHelpers");

function ordersCol() {
  return getDB().collection("orders");
}

function pizzasCol() {
  return getDB().collection("pizzas");
}

function usersCol() {
  return getDB().collection("users");
}

function vendorOwnsOrder(order, vendorId) {
  return (
    order.vendorId === vendorId ||
    (Array.isArray(order.vendorIds) && order.vendorIds.includes(vendorId)) ||
    (Array.isArray(order.items) &&
      order.items.some((item) => item.vendorId === vendorId))
  );
}

async function createOrder(req, res) {
  try {
    const { items, deliveryAddress, phone, notes, paymentMethod } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please select at least one pizza to order.",
      });
    }
    if (!deliveryAddress || !String(deliveryAddress).trim() || !phone || !String(phone).trim()) {
      return res.status(400).json({
        success: false,
        message: "Delivery address and phone number are required.",
      });
    }

    const enrichedItems = [];
    let totalAmount = 0;

    for (const item of items) {
      if (!item?.pizzaId || !mongoose.Types.ObjectId.isValid(item.pizzaId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid pizza ID in order items.",
        });
      }

      const qty = Math.floor(Number(item.quantity));
      if (!Number.isFinite(qty) || qty < 1 || qty > 99) {
        return res.status(400).json({
          success: false,
          message: "Item quantity must be between 1 and 99.",
        });
      }

      const pizza = await pizzasCol().findOne({
        _id: new mongoose.Types.ObjectId(item.pizzaId),
      });

      if (!pizza) {
        return res.status(404).json({
          success: false,
          message: "Selected pizza was not found.",
        });
      }

      if (pizza.status !== "approved") {
        return res.status(400).json({
          success: false,
          message: `"${pizza.name}" is not approved for ordering.`,
        });
      }

      // Always compute unitPrice & lineTotal strictly from MongoDB product document
      const unitPrice = Number(pizza.price);
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        return res.status(400).json({
          success: false,
          message: `"${pizza.name}" has an invalid catalog price.`,
        });
      }

      const lineTotal = Number((unitPrice * qty).toFixed(2));
      totalAmount = Number((totalAmount + lineTotal).toFixed(2));

      enrichedItems.push({
        pizzaId: pizza._id.toString(),
        name: pizza.name,
        price: unitPrice,
        quantity: qty,
        lineTotal,
        vendorId: pizza.vendorId || "",
        vendorName: pizza.vendorName || "",
        image: pizza.image || "",
      });
    }

    const vendorIds = [
      ...new Set(enrichedItems.map((i) => i.vendorId).filter(Boolean)),
    ];

    const isDemoPay = paymentMethod === "demo";
    const now = new Date();

    const orderDoc = {
      customerId: req.user.id,
      customerName: req.user.name,
      customerEmail: req.user.email,
      vendorId: vendorIds[0] || "",
      vendorIds,
      items: enrichedItems,
      totalAmount,
      deliveryAddress: String(deliveryAddress).trim(),
      phone: String(phone).trim(),
      notes: String(notes || "").trim(),
      status: "pending",
      paymentMode: isDemoPay ? "demo" : "pay_on_delivery",
      paymentStatus: isDemoPay ? "demo_paid" : "unpaid",
      isDemoPayment: true,
      createdAt: now,
      updatedAt: now,
    };

    const result = await ordersCol().insertOne(orderDoc);
    return res.status(201).json({
      success: true,
      message: "Order placed successfully.",
      data: { ...orderDoc, _id: result.insertedId },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function markDemoPayment(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID." });
    }

    const order = await ordersCol().findOne({
      _id: new mongoose.Types.ObjectId(id),
    });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    if (order.customerId !== req.user.id) {
      return res.status(403).json({ success: false, message: "Forbidden." });
    }

    if (order.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cannot mark a cancelled order as demo paid.",
      });
    }

    await ordersCol().updateOne(
      { _id: new mongoose.Types.ObjectId(id) },
      {
        $set: {
          paymentMode: "demo",
          paymentStatus: "demo_paid",
          isDemoPayment: true,
          updatedAt: new Date(),
        },
      },
    );

    const updated = await ordersCol().findOne({
      _id: new mongoose.Types.ObjectId(id),
    });

    return res.status(200).json({
      success: true,
      message: "Demo payment recorded (test mode — no real charge).",
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function getMyOrders(req, res) {
  try {
    const orders = await ordersCol()
      .find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .toArray();
    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function getVendorOrders(req, res) {
  try {
    const orders = await ordersCol()
      .find({
        $or: [
          { vendorId: req.user.id },
          { vendorIds: req.user.id },
          { "items.vendorId": req.user.id },
        ],
      })
      .sort({ createdAt: -1 })
      .toArray();
    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function updateOrderStatus(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID." });
    }

    const { status } = req.body;
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${ORDER_STATUSES.join(", ")}.`,
      });
    }

    const order = await ordersCol().findOne({
      _id: new mongoose.Types.ObjectId(id),
    });
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });
    }

    const role = normalizeRole(req.user.role);

    if (role === "user") {
      if (order.customerId !== req.user.id || status !== "cancelled") {
        return res.status(403).json({
          success: false,
          message: "You can only cancel your own orders.",
        });
      }
      if (order.status !== "pending") {
        return res.status(400).json({
          success: false,
          message: "Only pending orders can be cancelled.",
        });
      }
    } else if (role === "vendor") {
      if (!vendorOwnsOrder(order, req.user.id)) {
        return res.status(403).json({
          success: false,
          message: "Forbidden: this order does not belong to your kitchen.",
        });
      }
      if (!["accepted", "cancelled", "completed"].includes(status)) {
        return res.status(403).json({
          success: false,
          message: "Invalid status transition for vendor.",
        });
      }
      if (order.status === "cancelled" || order.status === "completed") {
        return res.status(400).json({
          success: false,
          message: `Cannot change status of an already ${order.status} order.`,
        });
      }
    }

    await ordersCol().updateOne(
      { _id: new mongoose.Types.ObjectId(id) },
      { $set: { status, updatedAt: new Date() } },
    );

    const updated = await ordersCol().findOne({
      _id: new mongoose.Types.ObjectId(id),
    });

    return res.status(200).json({
      success: true,
      message: `Order marked as ${status}.`,
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function getAdminOverviewStats(_req, res) {
  try {
    const [rawUsers, pizzas, orders, payments] = await Promise.all([
      usersCol()
        .find({}, { projection: { password: 0 } })
        .sort({ createdAt: -1 })
        .toArray(),
      pizzasCol().find({}).sort({ createdAt: -1 }).toArray(),
      ordersCol().find({}).sort({ createdAt: -1 }).toArray(),
      getDB().collection("payments").find({}).sort({ verifiedAt: -1 }).toArray(),
    ]);

    const users = rawUsers.map(sanitizeUser);
    const vendors = users.filter((u) => u.role === "vendor");
    const customers = users.filter((u) => u.role === "user");
    const premiumVendors = vendors.filter((u) => normalizePremium(u));
    const pendingProducts = pizzas.filter((p) => p.status === "pending");
    const approvedProducts = pizzas.filter((p) => p.status === "approved");
    const rejectedProducts = pizzas.filter((p) => p.status === "rejected");
    const pendingOrders = orders.filter((o) => o.status === "pending");
    const completedPayments = payments.filter((p) => p.status === "paid");

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers: users.length,
        totalVendors: vendors.length,
        totalCustomers: customers.length,
        premiumVendors: premiumVendors.length,
        totalProducts: pizzas.length,
        pendingProducts: pendingProducts.length,
        approvedProducts: approvedProducts.length,
        rejectedProducts: rejectedProducts.length,
        totalOrders: orders.length,
        pendingOrders: pendingOrders.length,
        completedPayments: completedPayments.length,
      },
      users,
      pizzas,
      orders,
      payments,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  createOrder,
  markDemoPayment,
  getMyOrders,
  getVendorOrders,
  updateOrderStatus,
  getAdminOverviewStats,
};
