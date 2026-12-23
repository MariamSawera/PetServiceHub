const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const buildContactMessageScope = ({ isPlatformAdmin, tenantId, clinicIds, filters = {} }) => {
  const scope = isPlatformAdmin ? {} : { tenantId };

  if (!isPlatformAdmin && Array.isArray(clinicIds)) {
    scope.clinicId = { $in: clinicIds };
  }
  if (isPlatformAdmin && filters.tenantId) {
    scope.tenantId = filters.tenantId === "platform" ? null : filters.tenantId;
  }
  if (filters.status) scope.status = filters.status;
  if (filters.category) scope.category = filters.category;
  if (filters.search) {
    const search = new RegExp(escapeRegex(filters.search), "i");
    scope.$or = [{ name: search }, { email: search }];
  }

  return scope;
};
