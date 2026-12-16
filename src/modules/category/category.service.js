import Category from "../../models/Category.js";

// Helper to generate URL-friendly slug (e.g., "Luxury Perfumes" -> "luxury-perfumes")
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
};

export const createCategory = async (categoryData) => {
  const { name, description, image, parentCategory, isActive } = categoryData;

  const slug = generateSlug(name);

  // Check if category or slug already exists
  const existingCategory = await Category.findOne({
    $or: [{ name: { $regex: new RegExp(`^${name}$`, "i") } }, { slug }],
  });

  if (existingCategory) {
    const error = new Error("Category with this name already exists");
    error.statusCode = 400;
    throw error;
  }

  const category = await Category.create({
    name,
    slug,
    description,
    image,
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
  if (updateData.name) {
    updateData.slug = generateSlug(updateData.name);
  }

  const category = await Category.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  });

  if (!category) {
    const error = new Error("Category not found");
    error.statusCode = 404;
    throw error;
  }

  return category;
};

export const deleteCategory = async (id) => {
  const category = await Category.findByIdAndDelete(id);

  if (!category) {
    const error = new Error("Category not found");
    error.statusCode = 404;
    throw error;
  }

  return category;
};