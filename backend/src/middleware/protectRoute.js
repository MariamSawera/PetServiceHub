import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Tenant from "../models/Tenant.js";
import TenantMembership from "../models/TenantMembership.js";
import PlatformRole from "../models/PlatformRole.js";

const protectRoute = async (req, res, next) => {
  const continueWithoutAuthentication = () => {
    req.user = null;
    req.platformRole = null;
    req.isPlatformAdmin = false;
    req.membership = null;
    req.tenantRole = null;
    return next();
  };

  try {
    const token = req.cookies?.jwt || req.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (!token) {
      if (req.optionalAuth) return continueWithoutAuthentication();
      return res.status(401).json({ message: "Authentication required" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      if (req.optionalAuth) return continueWithoutAuthentication();
      return res.status(401).json({ message: "Invalid token" });
    }
    if (user.suspended) {
      if (req.optionalAuth) return continueWithoutAuthentication();
      return res.status(403).json({ message: "Account is suspended" });
    }

    const platformRole = await PlatformRole.findOne({
      userId: user._id,
      role: "platform_admin",
    });
    req.platformRole = platformRole || null;
    req.isPlatformAdmin = Boolean(platformRole);

    req.user = user;

    if (req.tenantId) {
      const membership = await TenantMembership.findOne({
        userId: user._id,
        tenantId: req.tenantId,
      });

      if (membership) {
        req.membership = membership;
        req.tenantRole = membership.role;
        if (membership.status !== "active" && !req.isPlatformAdmin) {
          if (req.optionalAuth) return continueWithoutAuthentication();
          return res.status(403).json({ message: "Tenant membership is not active" });
        }
      } else if (!req.isPlatformAdmin) {
        if (req.optionalAuth) return continueWithoutAuthentication();
        return res.status(403).json({ message: "No tenant membership" });
      }
    }

    if (req.tenant && !req.tenant.active && !req.isPlatformAdmin) {
      if (req.optionalAuth) return continueWithoutAuthentication();
      return res.status(403).json({ message: "Tenant is inactive" });
    }

    if (!req.tenantId && !req.isPlatformAdmin) {
      if (req.optionalAuth) return continueWithoutAuthentication();
      return res.status(401).json({ message: "Invalid tenant context" });
    }
    next();
  } catch (error) {
    if (req.optionalAuth && error instanceof jwt.JsonWebTokenError) {
      return continueWithoutAuthentication();
    }
    if (req.optionalAuth) {
      console.error("optional protectRoute error", error);
      return res.status(500).json({ message: "Could not authenticate request" });
    }
    console.error("protectRoute error", error);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

export default protectRoute;
