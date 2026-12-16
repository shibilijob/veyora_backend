import mongoose from "mongoose";
import { auth } from "../../config/auth.js";
import { fromNodeHeaders } from "better-auth/node";

const extractSetCookie = (response) => {
  if (typeof response.headers.getSetCookie === "function") {
    const cookies = response.headers.getSetCookie();
    if (cookies.length > 0) return cookies;
  }
  return response.headers.get("set-cookie");
};

// Register user
export const registerUserService = async ({ name, email, password, phone }) => {
  if (!name || !email || !password) {
    const error = new Error("Name, email, and password are required");
    error.statusCode = 400;
    throw error;
  }

  // Better Auth email registration (public sign-up always assigns customer role)
  const response = await auth.api.signUpEmail({
    body: {
      name,
      email,
      password,
      // Pass additionalFields configured in auth.js
      phone: phone || "",
      role: "customer",
      isBlocked: false,
    },
    asResponse: true,
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    const error = new Error(errData.message || "Failed to create account");
    error.statusCode = response.status || 400;
    throw error;
  }

  const data = await response.json();
  const setCookieHeader = extractSetCookie(response);

  return { data, setCookieHeader };
};

// Login user
export const loginUserService = async ({ email, password }) => {
  if (!email || !password) {
    const error = new Error("Email and password required");
    error.statusCode = 400;
    throw error;
  }

  // Sign in by Better Auth
  const response = await auth.api.signInEmail({
    body: {
      email,
      password,
    },
    asResponse: true, // to store cookies headers
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    const error = new Error(errData.message || "Invalid credentials");
    error.statusCode = response.status || 401;
    throw error;
  }

  const data = await response.json();
  const setCookieHeader = extractSetCookie(response);

  if (data?.user?.isBlocked) {
    if (data?.token) {
      await mongoose.connection.db
        .collection("session")
        .deleteMany({ token: data.token });
    }
    const error = new Error(
      "Your account has been blocked. Please contact support."
    );
    error.statusCode = 403;
    throw error;
  }

  return {
    data,
    setCookieHeader,
  };
};

// Logout
export const logoutUserService = async (headers) => {
  // sign out session
  const response = await auth.api.signOut({
    headers: fromNodeHeaders(headers),
    asResponse: true,
  });

  // to clear cookie
  const setCookieHeader = extractSetCookie(response);

  return { setCookieHeader };
};

// Admin: List users
export const listUsersService = async (query = {}) => {
  const { search, status } = query;
  const filter = {};

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }

  if (status === "blocked") {
    filter.isBlocked = true;
  } else if (status === "active") {
    filter.isBlocked = { $ne: true };
  }

  const users = await mongoose.connection.db
    .collection("user")
    .find(filter)
    .sort({ createdAt: -1 })
    .toArray();

  return users.map((u) => ({
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    phone: u.phone || "",
    role: u.role || "customer",
    isBlocked: Boolean(u.isBlocked),
    createdAt: u.createdAt,
  }));
};

// Admin: Block or unblock a user
export const setUserBlockStatusService = async (
  targetUserId,
  adminUserId,
  blocked
) => {
  if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
    const error = new Error("Invalid user ID");
    error.statusCode = 400;
    throw error;
  }

  if (targetUserId === String(adminUserId)) {
    const error = new Error("You cannot block your own admin account");
    error.statusCode = 400;
    throw error;
  }

  const objectId = new mongoose.Types.ObjectId(targetUserId);
  const db = mongoose.connection.db;

  const updated = await db.collection("user").findOneAndUpdate(
    { _id: objectId },
    { $set: { isBlocked: Boolean(blocked), updatedAt: new Date() } },
    { returnDocument: "after" }
  );

  const userDoc = updated?.value ?? updated;
  if (!userDoc || !userDoc._id) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  if (blocked) {
    await db.collection("session").deleteMany({
      userId: { $in: [objectId, targetUserId] },
    });
  }

  return {
    id: userDoc._id.toString(),
    name: userDoc.name,
    email: userDoc.email,
    phone: userDoc.phone || "",
    role: userDoc.role || "customer",
    isBlocked: Boolean(userDoc.isBlocked),
    createdAt: userDoc.createdAt,
  };
};
