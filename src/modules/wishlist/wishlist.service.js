import Wishlist from "../../models/Wishlist.js";
import Product from "../../models/Product.js";
import * as cartService from "../cart/cart.service.js";

// Helper to populate active products cleanly
const getPopulatedWishlist = async (wishlistId) => {
  const wishlist = await Wishlist.findById(wishlistId).populate({
    path: "products",
    select: "title slug price discountPrice images stock isActive category",
    populate: {
      path: "category",
      select: "name slug",
    },
  });

  // Filter out products that were deactivated or deleted
  const activeProducts = wishlist.products.filter(
    (product) => product && product.isActive
  );

  return {
    _id: wishlist._id,
    user: wishlist.user,
    count: activeProducts.length,
    products: activeProducts,
  };
};

// 1. Get User's Saved Wishlist
export const getWishlist = async (userId) => {
  let wishlist = await Wishlist.findOne({ user: userId });

  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, products: [] });
  }

  return await getPopulatedWishlist(wishlist._id);
};

// 2. Toggle Product in Wishlist (Add if not present, Remove if already saved)
export const toggleWishlist = async (userId, productId) => {
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    const error = new Error("Product not found or unavailable");
    error.statusCode = 404;
    throw error;
  }

  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = new Wishlist({ user: userId, products: [] });
  }

  const index = wishlist.products.findIndex(
    (id) => id.toString() === productId
  );

  let action = "";
  if (index > -1) {
    wishlist.products.splice(index, 1);
    action = "removed";
  } else {
    wishlist.products.push(productId);
    action = "added";
  }

  await wishlist.save();
  const updatedWishlist = await getPopulatedWishlist(wishlist._id);

  return { action, wishlist: updatedWishlist };
};

// 3. Move Item from Wishlist to Bag (Cart)
export const moveToBag = async (userId, productId) => {
  // Add item to Cart first (automatically checks stock)
  const cart = await cartService.addToCart(userId, productId, 1);

  // Remove item from Wishlist
  const wishlist = await Wishlist.findOne({ user: userId });
  if (wishlist) {
    wishlist.products = wishlist.products.filter(
      (id) => id.toString() !== productId
    );
    await wishlist.save();
  }

  const updatedWishlist = wishlist
    ? await getPopulatedWishlist(wishlist._id)
    : { products: [], count: 0 };

  return { cart, wishlist: updatedWishlist };
};

// 4. Clear All Saved Items
export const clearWishlist = async (userId) => {
  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, products: [] });
  } else {
    wishlist.products = [];
    await wishlist.save();
  }

  return await getPopulatedWishlist(wishlist._id);
};