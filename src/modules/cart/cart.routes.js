import express from "express";
import * as cartController from "./cart.controller.js";
import { protect } from "../../middlewares/authMiddleware.js";

const router = express.Router();

// All cart routes require authentication
router.use(protect);

router.get("/", cartController.getCart);
router.post("/add", cartController.addToCart);
router.post("/merge", cartController.mergeCart);
router.patch("/item/:productId", cartController.updateItemQuantity);
router.delete("/item/:productId", cartController.removeItem);
router.delete("/clear", cartController.clearCart);

export default router;