import * as cartService from "./cart.service.js";

export const getCart = async (req, res, next) => {
  try {
    const cart = await cartService.getCart(req.user.id);
    res.status(200).json({
      success: true,
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

export const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;
    const cart = await cartService.addToCart(req.user.id, productId, quantity);
    res.status(200).json({
      success: true,
      message: "Item added to bag",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

export const updateItemQuantity = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const cart = await cartService.updateCartItemQuantity(
      req.user.id,
      req.params.productId,
      quantity
    );
    res.status(200).json({
      success: true,
      message: "Bag updated",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

export const removeItem = async (req, res, next) => {
  try {
    const cart = await cartService.removeCartItem(
      req.user.id,
      req.params.productId
    );
    res.status(200).json({
      success: true,
      message: "Item removed from bag",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

export const clearCart = async (req, res, next) => {
  try {
    const cart = await cartService.clearCart(req.user.id);
    res.status(200).json({
      success: true,
      message: "Bag cleared",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

export const mergeCart = async (req, res, next) => {
  try {
    const { items } = req.body; // [{ productId, quantity }]
    const cart = await cartService.mergeGuestCart(req.user.id, items);
    res.status(200).json({
      success: true,
      message: "Bag synced successfully",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};