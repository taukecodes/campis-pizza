const { Router } = require("express");
const {
  getPublicPizzas,
  getPizzaById,
  createPizza,
  getVendorPizzas,
  updatePizza,
  deletePizza,
  getAdminAllPizzas,
  reviewPizzaStatus,
} = require("../controllers/pizzaController");
const {
  protectRoute,
  attachUserIfPresent,
  requireRole,
} = require("../middleware/authMiddleware");

const router = Router();

router.get("/", getPublicPizzas);
router.get(
  "/vendor/mine",
  protectRoute,
  requireRole("vendor", "admin"),
  getVendorPizzas,
);
router.get("/admin/all", protectRoute, requireRole("admin"), getAdminAllPizzas);
router.get("/:id", attachUserIfPresent, getPizzaById);

router.post("/", protectRoute, requireRole("vendor", "admin"), createPizza);
router.patch("/:id", protectRoute, requireRole("vendor", "admin"), updatePizza);
router.delete(
  "/:id",
  protectRoute,
  requireRole("vendor", "admin"),
  deletePizza,
);
router.patch(
  "/:id/status",
  protectRoute,
  requireRole("admin"),
  reviewPizzaStatus,
);

module.exports = router;
