const LOWERCASE_IDENTIFIER_PATTERN = /^[a-z0-9-]+$/;
const CUSTOM_DOMAIN_PATTERN = /^[a-z0-9.-]+\.[a-z]{2,}$/;

export const validateTenantCreationInput = ({ name, slug, subdomain, customDomain } = {}) => {
  if (!name?.trim() || !slug?.trim() || !LOWERCASE_IDENTIFIER_PATTERN.test(slug.trim())) {
    return "A name and lowercase slug are required";
  }
  if (subdomain && !LOWERCASE_IDENTIFIER_PATTERN.test(subdomain)) {
    return "Subdomain may contain only lowercase letters, numbers, and hyphens";
  }
  if (customDomain && !CUSTOM_DOMAIN_PATTERN.test(customDomain.toLowerCase())) {
    return "Custom domain is invalid";
  }
  return null;
};

export const buildTenantCreationPayload = ({ name, slug, subdomain, customDomain, branding } = {}) => ({
  name: name.trim(),
  slug: slug.toLowerCase().trim(),
  subdomain: subdomain?.toLowerCase().trim() || undefined,
  customDomain: customDomain?.toLowerCase().trim() || undefined,
  branding: {
    logoUrl: branding?.logoUrl?.trim() || "",
    primaryColor: branding?.primaryColor?.trim() || "#0d9488",
    secondaryColor: branding?.secondaryColor?.trim() || "#7c3aed",
    supportEmail: branding?.supportEmail?.trim() || "",
  },
});
