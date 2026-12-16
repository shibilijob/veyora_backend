import Category from "../../models/Category.js";
import {
  deleteCloudinaryImage,
  uploadImageBuffer,
} from "../../config/cloudinary.js";

// Helper to generate URL-friendly slug (e.g., "Luxury Perfumes" -> "luxury-perfumes")
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
};

const normalizeImageField = (image) => {
  if (!image) return { url: "", publicId: "" };
  if (typeof image === "string") return { url: image.trim(), publicId: "" };
  return {
    url: (image.url || "").trim(),
    publicId: (image.publicId || "").trim(),
  };
};

export const createCategory = async (categoryData) => {
  const { name, description, image, parentCategory, isActive } = categoryData;

  if (!name || !String(name).trim()) {
    const error = new Error("Category name is required");
    error.statusCode = 400;
    throw error;
  }

  const trimmedName = String(name).trim();
  const slug = generateSlug(trimmedName);

  // Check if category or slug already exists
  const existingCategory = await Category.findOne({
    $or: [{ name: { $regex: new RegExp(`^${trimmedName}$`, "i") } }, { slug }],
  });

  if (existingCategory) {
    const error = new Error("Category with this name already exists");
    error.statusCode = 400;
    throw error;
  }

  const category = await Category.create({
    name: trimmedName,
    slug,
    description: description || "",
    image: normalizeImageField(image),
    parentCategory: parentCategory || null,
    isActive: isActive !== undefined ? isActive : true,
  });

  return category;
};

export const getAllCategories = async (query = {}) => {
  const filter = {};

  // By default, fetch only active categories unless specified
  if (query.includeInactive !== "true") {
    filter.isActive = true;
  }

  const categories = await Category.find(filter)
    .populate("parentCategory", "name slug")
    .sort({ createdAt: 1 });

  return categories;
};

export const getCategoryBySlug = async (slug) => {
  const category = await Category.findOne({ slug, isActive: true }).populate(
    "parentCategory",
    "name slug"
  );

  if (!category) {
    const error = new Error("Category not found");
    error.statusCode = 404;
    throw error;
  }

  return category;
};

export const updateCategory = async (id, updateData) => {
  const existing = await Category.findById(id);

  if (!existing) {
    const error = new Error("Category not found");
    error.statusCode = 404;
    throw error;
  }

  const previousPublicId = existing.image?.publicId || "";

  if (updateData.name !== undefined) {
    const trimmedName = String(updateData.name).trim();
    if (!trimmedName) {
      const error = new Error("Category name is required");
      error.statusCode = 400;
      throw error;
    }
    const nextSlug = generateSlug(trimmedName);
    const conflict = await Category.findOne({
      _id: { $ne: id },
      $or: [
        { name: { $regex: new RegExp(`^${trimmedName}$`, "i") } },
        { slug: nextSlug },
      ],
    });
    if (conflict) {
      const error = new Error("Another category with this name already exists");
      error.statusCode = 400;
      throw error;
    }
    existing.name = trimmedName;
    existing.slug = nextSlug;
  }

  if (updateData.description !== undefined) {
    existing.description = updateData.description;
  }
  if (updateData.isActive !== undefined) {
    existing.isActive = Boolean(updateData.isActive);
  }
  if (updateData.parentCategory !== undefined) {
    existing.parentCategory = updateData.parentCategory || null;
  }
  if (updateData.image !== undefined) {
    existing.image = normalizeImageField(updateData.image);
  }

  await existing.save();
  await existing.populate("parentCategory", "name slug");

  const nextPublicId = existing.image?.publicId || "";
  if (previousPublicId && previousPublicId !== nextPublicId) {
    await Promise.allSettled([deleteCloudinaryImage(previousPublicId)]);
  }

  return existing;
};

export const deleteCategory = async (id) => {
  const category = await Category.findByIdAndDelete(id);

  if (!category) {
    const error = new Error("Category not found");
    error.statusCode = 404;
    throw error;
  }

  if (category.image?.publicId) {
    await Promise.allSettled([deleteCloudinaryImage(category.image.publicId)]);
  }

  return category;
};

export const uploadCategoryImage = async (file) => {
  if (!file || !file.buffer) {
    const error = new Error("Please select an image to upload");
    error.statusCode = 400;
    throw error;
  }

  return uploadImageBuffer(file.buffer, { folder: "veyora/categories" });
};

export const deleteCategoryImage = async (publicId) => {
  if (!publicId) {
    const error = new Error("Cloudinary publicId is required");
    error.statusCode = 400;
    throw error;
  }

  return deleteCloudinaryImage(publicId);
};
