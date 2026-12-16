import express from "express";
import * as orderController from "./order.controller.js";
import { protect, restrictTo } from "../../middlewares/authMiddleware.js";

const router = express.Router();

// All order routes require login
router.use(protect);

// Customer Routes
router.post("/", orderController.createOrder);
router.get("/my-orders", orderController.getMyOrders);
router.patch("/:id/cancel", orderController.cancelOrder);

// Admin Routes (Keep /admin/all above /:id)
router.get("/admin/all", restrictTo("admin"), orderController.getAllOrders);
router.patch(
  "/admin/:id/status",
  restrictTo("admin"),
  orderController.updateOrderStatus
);

// Shared Route (Owner or Admin)
router.get("/:id", orderController.getOrderById);

export default router;