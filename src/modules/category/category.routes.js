import express from "express";
import * as categoryController from "./category.controller.js";
import { protect, restrictTo } from "../../middlewares/authMiddleware.js";

const router = express.Router();

// Public Routes
router.get("/", categoryController.getAllCategories);
router.get("/:slug", categoryController.getCategoryBySlug);

// Admin Protected Routes 
router.post("/", protect, restrictTo("admin"), categoryController.createCategory);
router.patch("/:id", protect, restrictTo("admin"), categoryController.updateCategory);
router.delete("/:id", protect, restrictTo("admin"), categoryController.deleteCategory);

export default router;