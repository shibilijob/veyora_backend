import express from "express";
import * as categoryController from "./category.controller.js";
import { protect, restrictTo } from "../../middlewares/authMiddleware.js";
import { uploadSingleImageMiddleware } from "../../middlewares/uploadMiddleware.js";

const router = express.Router();

// Admin Category Image Upload Routes (keep above /:slug and /:id)
router.post(
  "/upload-image",
  protect,
  restrictTo("admin"),
  uploadSingleImageMiddleware,
  categoryController.uploadCategoryImage
);
router.delete(
  "/upload-image",
  protect,
  restrictTo("admin"),
  categoryController.deleteCategoryImage
);

// Public Routes
router.get("/", categoryController.getAllCategories);
router.get("/:slug", categoryController.getCategoryBySlug);

// Admin Protected Routes
router.post("/", protect, restrictTo("admin"), categoryController.createCategory);
router.patch("/:id", protect, restrictTo("admin"), categoryController.updateCategory);
router.delete("/:id", protect, restrictTo("admin"), categoryController.deleteCategory);

export default router;
