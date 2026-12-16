import * as categoryService from "./category.service.js";

export const createCategory = async (req, res, next) => {
  try {
    const category = await categoryService.createCategory(req.body);
    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllCategories = async (req, res, next) => {
  try {
    const categories = await categoryService.getAllCategories(req.query);
    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

export const getCategoryBySlug = async (req, res, next) => {
  try {
    const category = await categoryService.getCategoryBySlug(req.params.slug);
    res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const category = await categoryService.updateCategory(
      req.params.id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    await categoryService.deleteCategory(req.params.id);
    res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const uploadCategoryImage = async (req, res, next) => {
  try {
    const uploaded = await categoryService.uploadCategoryImage(req.file);
    res.status(200).json({
      success: true,
      message: "Category image uploaded successfully",
      data: uploaded,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCategoryImage = async (req, res, next) => {
  try {
    const publicId = req.body?.publicId || req.query?.publicId;
    await categoryService.deleteCategoryImage(publicId);
    res.status(200).json({
      success: true,
      message: "Category image deleted from Cloudinary",
    });
  } catch (error) {
    next(error);
  }
};