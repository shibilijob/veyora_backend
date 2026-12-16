import {
  registerUserService,
  loginUserService,
  logoutUserService,
  listUsersService,
  setUserBlockStatusService,
} from "./auth.service.js";

export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.body;

    const { data, setCookieHeader } = await registerUserService({
      name,
      email,
      password,
      phone,
      role,
    });

    if (setCookieHeader) {
      res.setHeader("set-cookie", setCookieHeader);
    }

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: data.user,
    });
  } catch (error) {
    next(error);
  }
};

// Login User
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { data, setCookieHeader } = await loginUserService({
      email,
      password,
    });

    // Pass Better Auth session cookie client
    if (setCookieHeader) {
      res.setHeader("set-cookie", setCookieHeader);
    }

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: data.user,
    });
  } catch (error) {
    next(error);
  }
};

// Logout
export const logoutUser = async (req, res, next) => {
  try {
    const { setCookieHeader } = await logoutUserService(req.headers);

    // to remove browser cookie
    if (setCookieHeader) {
      res.setHeader("set-cookie", setCookieHeader);
    }

    return res.status(200).json({
      success: true,
      message: "Logout successfully",
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Get all users
export const getAllUsers = async (req, res, next) => {
  try {
    const users = await listUsersService(req.query);
    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Block user
export const blockUser = async (req, res, next) => {
  try {
    const user = await setUserBlockStatusService(
      req.params.id,
      req.user.id,
      true
    );
    return res.status(200).json({
      success: true,
      message: `${user.name} has been blocked`,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Unblock user
export const unblockUser = async (req, res, next) => {
  try {
    const user = await setUserBlockStatusService(
      req.params.id,
      req.user.id,
      false
    );
    return res.status(200).json({
      success: true,
      message: `${user.name} has been unblocked`,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};
