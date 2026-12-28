import Tenant from "../models/Tenant.js";
import { createAuditLog } from "../services/audit.service.js";
import { buildTenantCreationPayload, validateTenantCreationInput } from "../utils/tenantCreation.js";

export const createTenant = async (req, res) => {
  const validationMessage = validateTenantCreationInput(req.body);
  if (validationMessage) return res.status(400).json({ message: validationMessage });

  try {
    const tenant = await Tenant.create(buildTenantCreationPayload(req.body));
    await createAuditLog(req, { action: "tenant.created", targetType: "tenant", targetId: tenant._id, tenantId: tenant._id, details: { name: tenant.name, slug: tenant.slug, source: "tenant-admin" } });
    return res.status(201).json(tenant);
  } catch (error) {
    console.error("createTenant error", error);
    return res.status(error.code === 11000 ? 409 : 400).json({ message: error.code === 11000 ? "Tenant slug already exists" : "Invalid tenant data" });
  }
};