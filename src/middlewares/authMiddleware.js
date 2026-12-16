import { auth } from "../config/auth.js";
import { fromNodeHeaders } from "better-auth/node";

/**
 * Middleware for check the user logined
 */
export const protect = async (req, res, next) => {
  try {
    // Passing the cookies and headers of request to Better Auth
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session || !session.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Please Login",
      });
    }

    if (session.user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked. Please contact support.",
      });
    }

    req.user = session.user;
    req.session = session.session;

    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "failed autherization",
      error: error.message,
    });
  }
};

/**
 * roll base access
 */
export const restrictTo = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const userRole = req.user.role || "customer";

    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You dont have permission to do this action",
      });
    }

    next();
  };
};