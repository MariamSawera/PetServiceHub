import Tenant from "../models/Tenant.js";
import jwt from "jsonwebtoken";
import { getGoogleOAuthTenantId } from "../utils/googleOAuthState.js";

const DEFAULT_TENANT_SLUG = process.env.DEFAULT_TENANT_SLUG || "default";

const tenantSlugFromRequest = (req) => {
  const headerSlug = req.get("x-tenant-slug");
  if (headerSlug) return headerSlug.toLowerCase();

  const host = req.get("host")?.split(":")[0];
  const baseHost = process.env.TENANT_BASE_DOMAIN;
  if (baseHost && host?.endsWith(`.${baseHost}`)) return host.slice(0, -(baseHost.length + 1)).toLowerCase();
  return DEFAULT_TENANT_SLUG;
};

const tenantForHost = async (req) => {
  const host = req.get("host")?.split(":")[0]?.toLowerCase();
  if (!host) return null;

  const customTenant = await Tenant.findOne({ customDomain: host, active: true, deletedAt: null });
  if (customTenant) return customTenant;

  const baseHost = process.env.TENANT_BASE_DOMAIN?.toLowerCase();
  if (baseHost && host.endsWith(`.${baseHost}`)) {
    const subdomain = host.slice(0, -(baseHost.length + 1));
    return Tenant.findOne({ $or: [{ subdomain }, { slug: subdomain }], active: true, deletedAt: null });
  }
  return null;
};

export const resolveTenant = async (req, res, next) => {
  try {
    const headerSlug = req.get("x-tenant-slug");
    req.tenantExplicit = Boolean(headerSlug);
    let tenant;
    const requestPath = req.originalUrl.split("?")[0];

    if (requestPath === "/api/auth/google" && req.query.tenant) {
      const tenantSlug = String(req.query.tenant).toLowerCase();
      tenant = await Tenant.findOne({ slug: tenantSlug, active: true, deletedAt: null });
    } else if (requestPath === "/api/auth/google/callback") {
      const tenantId = getGoogleOAuthTenantId(
        req.query.state,
        req.cookies?.google_oauth_state,
        process.env.JWT_SECRET
      );
      if (!tenantId) {
        return res.status(400).json({ message: "Invalid or expired Google login state" });
      }
      tenant = await Tenant.findOne({ _id: tenantId, active: true, deletedAt: null });
      res.clearCookie("google_oauth_state", { path: "/api/auth/google" });
    } else if (headerSlug) {
      tenant = await Tenant.findOne({ slug: headerSlug.toLowerCase(), active: true, deletedAt: null });
    } else {
      const token = req.cookies?.jwt || req.headers.authorization?.replace(/^Bearer\s+/i, "");
      if (token) {
        try {
          const decoded = jwt.verify(token, process.env.JWT_SECRET);
          tenant = await Tenant.findOne({ _id: decoded.tenantId, active: true, deletedAt: null });
        } catch {
          tenant = null;
        }
      }

      if (!tenant) tenant = await tenantForHost(req);
      if (!tenant) tenant = await Tenant.findOne({ slug: tenantSlugFromRequest(req), active: true, deletedAt: null });
    }

    if (!tenant) return res.status(404).json({ message: "Tenant not found" });
    req.tenant = tenant;
    req.tenantId = tenant._id;
    next();
  } catch (error) {
    console.error("resolveTenant error", error);
    return res.status(500).json({ message: "Could not resolve tenant" });
  }
};

export const ensureDefaultTenant = async () => Tenant.findOneAndUpdate(
  { slug: DEFAULT_TENANT_SLUG },
  { $setOnInsert: { name: "PawCare", slug: DEFAULT_TENANT_SLUG } },
  { new: true, upsert: true, setDefaultsOnInsert: true }
);