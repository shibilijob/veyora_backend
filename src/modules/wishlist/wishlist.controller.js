import * as wishlistService from "./wishlist.service.js";

export const getWishlist = async (req, res, next) => {
  try {
    const wishlist = await wishlistService.getWishlist(req.user.id);
    res.status(200).json({
      success: true,
      data: wishlist,
    });
  } catch (error) {
    next(error);
  }
};

export const toggleWishlist = async (req, res, next) => {
  try {
    const { productId } = req.body;
    const result = await wishlistService.toggleWishlist(req.user.id, productId);
    res.status(200).json({
      success: true,
      message:
        result.action === "added"
          ? "Saved to your wishlist"
          : "Removed from your wishlist",
      action: result.action,
      data: result.wishlist,
    });
  } catch (error) {
    next(error);
  }
};

export const moveToBag = async (req, res, next) => {
  try {
    const result = await wishlistService.moveToBag(
      req.user.id,
      req.params.productId
    );
    res.status(200).json({
      success: true,
      message: "Item moved to bag",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const clearWishlist = async (req, res, next) => {
  try {
    const wishlist = await wishlistService.clearWishlist(req.user.id);
    res.status(200).json({
      success: true,
      message: "Saved items cleared",
      data: wishlist,
    });
  } catch (error) {
    next(error);
  }
};