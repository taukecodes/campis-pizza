const { Router } = require("express");
const {
  createOrder,
  markDemoPayment,
  getMyOrders,
  getVendorOrders,
  updateOrderStatus,
  getAdminOverviewStats,
} = require("../controllers/orderController");
const { protectRoute, requireRole } = require("../middleware/authMiddleware");

const router = Router();

router.post("/", protectRoute, createOrder);
router.get("/mine", protectRoute, getMyOrders);
router.get("/my", protectRoute, getMyOrders);
router.get(
  "/vendor",
  protectRoute,
  requireRole("vendor", "admin"),
  getVendorOrders,
);
router.get(
  "/admin/overview",
  protectRoute,
  requireRole("admin"),
  getAdminOverviewStats,
);
router.patch("/:id/status", protectRoute, updateOrderStatus);
router.post("/:id/demo-pay", protectRoute, markDemoPayment);

module.exports = router;
