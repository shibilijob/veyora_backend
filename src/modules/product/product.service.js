import Product from "../../models/Product.js";
import Category from "../../models/Category.js";
import {
  deleteCloudinaryImage,
  uploadImageBuffer,
} from "../../config/cloudinary.js";

const generateSlug = (title) => {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-") +
    "-" +
    Math.floor(1000 + Math.random() * 9000) // to ensure Unique slug
  );
};

const resolveCategoryId = async (categoryInput) => {
  if (!categoryInput) {
    const error = new Error("Product category is required");
    error.statusCode = 400;
    throw error;
  }

  let categoryId = String(categoryInput).trim();
  if (!categoryId.match(/^[0-9a-fA-F]{24}$/)) {
    let categoryDoc = await Category.findOne({
      name: { $regex: new RegExp(`^${categoryId}$`, "i") },
    });

    if (!categoryDoc) {
      const catSlug = categoryId
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-");

      categoryDoc = await Category.create({
        name: categoryId,
        slug: catSlug,
      });
    }

    categoryId = categoryDoc._id;
  }

  return categoryId;
};

export const createProduct = async (productData) => {
  const categoryId = await resolveCategoryId(productData.category);

  const slug = generateSlug(productData.title);
  const sku =
    productData.sku ||
    `VEY-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 90)}`;

  const product = await Product.create({
    ...productData,
    category: categoryId,
    slug,
    sku,
  });

  await product.populate("category", "name slug");
  return product;
};

export const getAllProducts = async (query) => {
  const {
    category,
    search,
    minPrice,
    maxPrice,
    featured,
    includeInactive,
    sort = "-createdAt",
    page = 1,
    limit = 12,
  } = query;

  const filter = {};
  if (includeInactive !== "true") {
    filter.isActive = true;
  }

  // Filter by category slug or ID
  if (category) {
    const catDoc = await Category.findOne({
      $or: [
        { slug: category.toLowerCase() },
        ...(category.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: category }] : []),
      ],
    });
    if (catDoc) {
      filter.category = catDoc._id;
    } else {
      return { products: [], total: 0, page: Number(page), pages: 0 };
    }
  }

  // Search by title or description
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  // Filter by price range
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  // Filter featured products
  if (featured === "true") {
    filter.isFeatured = true;
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("category", "name slug")
      .sort(sort)
      .skip(skip)
      .limit(Number(limit)),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    total,
    page: Number(page),
    pages: Math.ceil(total / Number(limit)),
  };
};

export const getProductBySlug = async (slug) => {
  const product = await Product.findOne({ slug, isActive: true }).populate(
    "category",
    "name slug"
  );

  if (!product) {
    const error = new Error("Product not found");
    error.statusCode = 404;
    throw error;
  }

  return product;
};

export const updateProduct = async (id, updateData) => {
  const product = await Product.findById(id);

  if (!product) {
    const error = new Error("Product not found");
    error.statusCode = 404;
    throw error;
  }

  const previousPublicIds = (product.images || [])
    .map((img) => img?.publicId)
    .filter(Boolean);

  const nextData = { ...updateData };
  if (nextData.category !== undefined) {
    nextData.category = await resolveCategoryId(nextData.category);
  }

  Object.assign(product, nextData);
  await product.save();
  await product.populate("category", "name slug");

  if (Array.isArray(nextData.images) && previousPublicIds.length > 0) {
    const nextPublicIds = new Set(
      nextData.images.map((img) => img?.publicId).filter(Boolean)
    );
    const removedIds = previousPublicIds.filter((pid) => !nextPublicIds.has(pid));
    if (removedIds.length > 0) {
      await Promise.allSettled(
        removedIds.map((pid) => deleteCloudinaryImage(pid))
      );
    }
  }

  return product;
};

export const deleteProduct = async (id) => {
  const product = await Product.findByIdAndDelete(id);

  if (!product) {
    const error = new Error("Product not found");
    error.statusCode = 404;
    throw error;
  }

  const publicIds = (product.images || [])
    .map((img) => img?.publicId)
    .filter(Boolean);
  if (publicIds.length > 0) {
    await Promise.allSettled(
      publicIds.map((pid) => deleteCloudinaryImage(pid))
    );
  }

  return product;
};

export const uploadProductImages = async (files = []) => {
  if (!Array.isArray(files) || files.length === 0) {
    const error = new Error("Please select at least one image to upload");
    error.statusCode = 400;
    throw error;
  }

  return Promise.all(
    files.map((file) =>
      uploadImageBuffer(file.buffer, { folder: "veyora/products" })
    )
  );
};

export const deleteUploadedImage = async (publicId) => {
  if (!publicId) {
    const error = new Error("Cloudinary publicId is required");
    error.statusCode = 400;
    throw error;
  }

  return deleteCloudinaryImage(publicId);
};