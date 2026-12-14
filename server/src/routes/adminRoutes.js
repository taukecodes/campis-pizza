const { Router } = require("express");
const {
  getAdminOverview,
  getAdminUsers,
  getAdminUserById,
  getAdminOrders,
  getAdminPayments,
} = require("../controllers/adminController");
const { protectRoute, requireRole } = require("../middleware/authMiddleware");

const router = Router();

router.use(protectRoute, requireRole("admin"));

router.get("/overview", getAdminOverview);
router.get("/users", getAdminUsers);
router.get("/users/:id", getAdminUserById);
router.get("/orders", getAdminOrders);
router.get("/payments", getAdminPayments);

module.exports = router;
