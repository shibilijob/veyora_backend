import Order from "../../models/Order.js";
import Cart from "../../models/Cart.js";
import Product from "../../models/Product.js";

// 1. Create Order from User's Cart
export const createOrderFromCart = async (userId, orderData) => {
  const { shippingAddress, paymentMethod = "COD" } = orderData;

  const cart = await Cart.findOne({ user: userId }).populate("items.product");
  if (!cart || cart.items.length === 0) {
    const error = new Error("Your bag is empty");
    error.statusCode = 400;
    throw error;
  }

  const orderItems = [];
  let itemsPrice = 0;

  // Validate stock & prepare item snapshots
  for (const item of cart.items) {
    const product = item.product;

    if (!product || !product.isActive) {
      const error = new Error(
        `Product "${product ? product.title : "Item"}" is no longer available`
      );
      error.statusCode = 400;
      throw error;
    }

    if (product.stock < item.quantity) {
      const error = new Error(
        `Insufficient stock for "${product.title}". Only ${product.stock} left.`
      );
      error.statusCode = 400;
      throw error;
    }

    const effectivePrice =
      product.discountPrice > 0 ? product.discountPrice : product.price;

    orderItems.push({
      product: product._id,
      title: product.title,
      image: product.images?.[0]?.url || "",
      price: effectivePrice,
      quantity: item.quantity,
    });

    itemsPrice += effectivePrice * item.quantity;
  }

  // Tax & Shipping calculation (Customize rates as needed for Veyora)
  const tax = Math.round(itemsPrice * 0.05); // e.g., 5% GST
  const shippingCharge = itemsPrice >= 2999 ? 0 : 99; // Free shipping above ₹2999
  const totalAmount = itemsPrice + tax + shippingCharge;

  // Create the Order
  const order = await Order.create({
    user: userId,
    orderItems,
    shippingAddress,
    paymentInfo: {
      method: paymentMethod,
      status: "PENDING",
    },
    itemsPrice,
    tax,
    shippingCharge,
    totalAmount,
    orderStatus: "PROCESSING",
  });

  // Deduct stock from each product
  for (const item of orderItems) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: -item.quantity },
    });
  }

  // Clear user's cart
  cart.items = [];
  await cart.save();

  return order;
};

// 2. Get Logged-in User's Orders
export const getMyOrders = async (userId) => {
  return await Order.find({ user: userId }).sort({ createdAt: -1 });
};

// 3. Get Single Order Details (User can view own order, Admin can view any)
export const getOrderById = async (orderId, user) => {
  const order = await Order.findById(orderId);
  if (!order) {
    const error = new Error("Order not found");
    error.statusCode = 404;
    throw error;
  }

  if (order.user !== user.id && user.role !== "admin") {
    const error = new Error("Forbidden: You cannot view this order");
    error.statusCode = 403;
    throw error;
  }

  return order;
};

// 4. Cancel Order (Customer - only before SHIPPED)
export const cancelOrder = async (orderId, userId) => {
  const order = await Order.findOne({ _id: orderId, user: userId });
  if (!order) {
    const error = new Error("Order not found");
    error.statusCode = 404;
    throw error;
  }

  if (["SHIPPED", "DELIVERED", "CANCELLED"].includes(order.orderStatus)) {
    const error = new Error(
      `Order cannot be cancelled once it is ${order.orderStatus}`
    );
    error.statusCode = 400;
    throw error;
  }

  order.orderStatus = "CANCELLED";
  order.cancelledAt = new Date();
  if (order.paymentInfo.status === "COMPLETED") {
    order.paymentInfo.status = "REFUNDED";
  }

  await order.save();

  // Restore product stock
  for (const item of order.orderItems) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: item.quantity },
    });
  }

  return order;
};

// 5. Get All Orders (Admin)
export const getAllOrders = async (query) => {
  const { status, page = 1, limit = 20 } = query;
  const filter = {};

  if (status) {
    filter.orderStatus = status.toUpperCase();
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    total,
    page: Number(page),
    pages: Math.ceil(total / Number(limit)),
  };
};

// 6. Update Order Status (Admin)
export const updateOrderStatus = async (orderId, status) => {
  const order = await Order.findById(orderId);
  if (!order) {
    const error = new Error("Order not found");
    error.statusCode = 404;
    throw error;
  }

  if (order.orderStatus === "CANCELLED") {
    const error = new Error("Cannot update a cancelled order");
    error.statusCode = 400;
    throw error;
  }

  const nextStatus = status.toUpperCase();
  order.orderStatus = nextStatus;

  if (nextStatus === "DELIVERED") {
    order.deliveredAt = new Date();
    if (order.paymentInfo.method === "COD") {
      order.paymentInfo.status = "COMPLETED";
      order.paymentInfo.paidAt = new Date();
    }
  }

  await order.save();
  return order;
};