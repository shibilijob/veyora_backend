import * as productService from "./product.service.js";

export const createProduct = async (req, res, next) => {
  try {
    const product = await productService.createProduct(req.body);
    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// get all products for admin and users
export const getAllProducts = async (req, res, next) => {
  try {
    const result = await productService.getAllProducts(req.query);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getProductBySlug = async (req, res, next) => {
  try {
    const product = await productService.getProductBySlug(req.params.slug);
    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const product = await productService.updateProduct(req.params.id, req.body);
    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    await productService.deleteProduct(req.params.id);
    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const uploadProductImages = async (req, res, next) => {
  try {
    const uploaded = await productService.uploadProductImages(req.files);
    res.status(200).json({
      success: true,
      message: "Images uploaded successfully",
      data: uploaded,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteUploadedImage = async (req, res, next) => {
  try {
    const publicId = req.body?.publicId || req.query?.publicId;
    await productService.deleteUploadedImage(publicId);
    res.status(200).json({
      success: true,
      message: "Image removed from Cloudinary",
    });
  } catch (error) {
    next(error);
  }
};