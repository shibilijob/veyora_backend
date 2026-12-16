import express from "express";
import * as wishlistController from "./wishlist.controller.js";
import { protect } from "../../middlewares/authMiddleware.js";

const router = express.Router();

// All wishlist routes require login
router.use(protect);

router.get("/", wishlistController.getWishlist);
router.post("/toggle", wishlistController.toggleWishlist);
router.post("/move-to-bag/:productId", wishlistController.moveToBag);
router.delete("/clear", wishlistController.clearWishlist);

export default router;