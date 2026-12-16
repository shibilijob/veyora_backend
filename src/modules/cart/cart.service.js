import Cart from "../../models/Cart.js";
import Product from "../../models/Product.js";

// Helper: Populate product details & calculate live totals
const formatCartResponse = async (cartDoc) => {
  const populatedCart = await Cart.findById(cartDoc._id).populate({
    path: "items.product",
    select: "title slug price discountPrice images stock isActive",
  });

  // Remove items if the product was deleted or deactivated by admin
  const validItems = populatedCart.items.filter(
    (item) => item.product && item.product.isActive
  );

  let totalItems = 0;
  let subtotal = 0;
  let totalDiscount = 0;

  const formattedItems = validItems.map((item) => {
    const product = item.product;
    const effectivePrice =
      product.discountPrice > 0 ? product.discountPrice : product.price;
    const itemTotal = effectivePrice * item.quantity;

    totalItems += item.quantity;
    subtotal += product.price * item.quantity;
    if (product.discountPrice > 0) {
      totalDiscount += (product.price - product.discountPrice) * item.quantity;
    }

    return {
      _id: item._id,
      product,
      quantity: item.quantity,
      unitPrice: effectivePrice,
      itemTotal,
    };
  });

  return {
    _id: populatedCart._id,
    user: populatedCart.user,
    items: formattedItems,
    totalItems,
    subtotal,
    totalDiscount,
    totalPrice: subtotal - totalDiscount,
  };
};

// 1. Get User Cart
export const getCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });

  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  return await formatCartResponse(cart);
};

// 2. Add Item to Cart
export const addToCart = async (userId, productId, quantity = 1) => {
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    const error = new Error("Product not found or unavailable");
    error.statusCode = 404;
    throw error;
  }

  if (product.stock < quantity) {
    const error = new Error(`Only ${product.stock} items left in stock`);
    error.statusCode = 400;
    throw error;
  }

  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = new Cart({ user: userId, items: [] });
  }

  const existingItemIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId
  );

  if (existingItemIndex > -1) {
    const newQty = cart.items[existingItemIndex].quantity + Number(quantity);
    if (newQty > product.stock) {
      const error = new Error(`Cannot exceed available stock (${product.stock})`);
      error.statusCode = 400;
      throw error;
    }
    cart.items[existingItemIndex].quantity = newQty;
  } else {
    cart.items.push({
      product: productId,
      quantity: Number(quantity),
    });
  }

  await cart.save();
  return await formatCartResponse(cart);
};

// 3. Update Item Quantity
export const updateCartItemQuantity = async (userId, productId, quantity) => {
  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    const error = new Error("Cart not found");
    error.statusCode = 404;
    throw error;
  }

  const itemIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId
  );

  if (itemIndex === -1) {
    const error = new Error("Item not found in cart");
    error.statusCode = 404;
    throw error;
  }

  if (Number(quantity) <= 0) {
    cart.items.splice(itemIndex, 1);
  } else {
    const product = await Product.findById(productId);
    if (!product || product.stock < Number(quantity)) {
      const error = new Error(
        `Only ${product ? product.stock : 0} items available in stock`
      );
      error.statusCode = 400;
      throw error;
    }
    cart.items[itemIndex].quantity = Number(quantity);
  }

  await cart.save();
  return await formatCartResponse(cart);
};

// 4. Remove Single Item
export const removeCartItem = async (userId, productId) => {
  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    const error = new Error("Cart not found");
    error.statusCode = 404;
    throw error;
  }

  cart.items = cart.items.filter(
    (item) => item.product.toString() !== productId
  );

  await cart.save();
  return await formatCartResponse(cart);
};

// 5. Clear Entire Cart
export const clearCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  } else {
    cart.items = [];
    await cart.save();
  }
  return await formatCartResponse(cart);
};

// 6. Merge Guest Cart (Zustand LocalStorage -> MongoDB on Login)
export const mergeGuestCart = async (userId, guestItems = []) => {
  for (const item of guestItems) {
    if (item.productId && item.quantity > 0) {
      try {
        await addToCart(userId, item.productId, item.quantity);
      } catch {
        // Ignore out-of-stock or unavailable items during merge
      }
    }
  }
  return await getCart(userId);
};