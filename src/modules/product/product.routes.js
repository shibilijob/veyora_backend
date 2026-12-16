import express from "express";
import * as productController from "./product.controller.js";
import { protect, restrictTo } from "../../middlewares/authMiddleware.js";
import { uploadProductImagesMiddleware } from "../../middlewares/uploadMiddleware.js";

const router = express.Router();

// Admin Image Upload Routes (keep above /:slug and /:id)
router.post(
  "/upload-images",
  protect,
  restrictTo("admin"),
  uploadProductImagesMiddleware,
  productController.uploadProductImages
);
router.delete(
  "/upload-images",
  protect,
  restrictTo("admin"),
  productController.deleteUploadedImage
);

// Public Routes
router.get("/", productController.getAllProducts);
router.get("/:slug", productController.getProductBySlug);

// Admin Protected Routes
router.post("/", protect, restrictTo("admin"), productController.createProduct);
router.patch("/:id", protect, restrictTo("admin"), productController.updateProduct);
router.delete("/:id", protect, restrictTo("admin"), productController.deleteProduct);

export default router;
