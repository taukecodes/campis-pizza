const { Router } = require("express");
const {
  getStripeConfig,
  createCheckoutSession,
  verifyStripePayment,
} = require("../controllers/paymentController");
const { protectRoute, requireRole } = require("../middleware/authMiddleware");

const router = Router();

router.get("/config", getStripeConfig);
router.post(
  "/create-checkout-session",
  protectRoute,
  requireRole("vendor"),
  createCheckoutSession,
);
router.post(
  "/verify-payment",
  protectRoute,
  requireRole("vendor"),
  verifyStripePayment,
);

module.exports = router;
