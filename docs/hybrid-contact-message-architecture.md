# Hybrid Contact Message System Architecture

## 1. Scope and summary

This report documents the contact-message system and how it fits into PetServiceHub's existing React, Express, MongoDB, authentication, and multi-tenant architecture.

The system stores platform and tenant inquiries in one MongoDB collection. Platform Admins can access all messages. Tenant Admins can access all messages for their tenant. A Provider can access messages for clinics they own within the active tenant. Clinic messages remain visible to the Tenant Admin as well as the assigned Provider and Platform Admin.

## 2. Component overview

```mermaid
flowchart TD
  subgraph UI[React frontend]
    P[Contact page: platform inquiry]
    C[Clinic details: Contact clinic]
    T[Contact inbox: Tenant Admin]
    A[Contact inbox: Platform Admin]
    V[Contact inbox: Provider]
    C -->|scope=tenant, clinicId| P
  end

  P -->|POST /api/contact| API[Express API]
  T -->|/api/admin/messages| API
  A -->|/api/platform-admin/messages| API
  V -->|/api/provider/messages| API

  API --> CTX[resolveTenant]
  API --> AUTH[protectRoute and role guards]
  API --> CTRL[Contact controller]
  CTRL --> DB[(MongoDB ContactMessage collection)]
  CTRL --> AUDIT[(AuditLog collection)]
  CTRL --> EMAIL[Existing Nodemailer transport]
```

### Frontend

- The general `/contact` form submits platform-level inquiries.
- A clinic details page provides a **Contact clinic** action. It opens `/contact?scope=tenant&clinicId=<clinic-id>`.
- The Contact page sends the scope and optional clinic ID, but never sends a tenant ID or user ID.
- A shared inbox UI supports search, category/status filters, pagination, message details, reply history, replies, and status changes.
- Inbox routes are:
  - Tenant Admin: `/admin/messages`
  - Platform Admin: `/platform-admin/messages`
  - Provider: `/provider/messages`

The route guards and pages are in [`frontend/src/app/routes.jsx`](../frontend/src/app/routes.jsx), [`frontend/src/components/routing/AdminRoute.jsx`](../frontend/src/components/routing/AdminRoute.jsx), [`frontend/src/components/routing/PlatformAdminRoute.jsx`](../frontend/src/components/routing/PlatformAdminRoute.jsx), and [`frontend/src/components/routing/ProviderRoute.jsx`](../frontend/src/components/routing/ProviderRoute.jsx). The shared inbox is [`ContactInbox.jsx`](../frontend/src/features/Admin/components/ContactInbox.jsx).

### Backend

Express applies JSON parsing, the global API rate limiter, and tenant resolution before mounting feature routes. Contact submission is mounted at `/api/contact`; admin inbox routes are mounted under `/api/admin` and `/api/platform-admin`; provider inbox routes are mounted under `/api/provider`.

The backend implementation is centered on [`ContactMessage.js`](../backend/src/models/ContactMessage.js), [`contact.controller.js`](../backend/src/controllers/contact.controller.js), and [`contactMessage.service.js`](../backend/src/services/contactMessage.service.js).

## 3. Data model

`ContactMessage` is one collection for both message types:

| Field | Purpose |
|---|---|
| `name`, `email`, `phone` | Sender information; phone is optional |
| `subject`, `category`, `message` | Inquiry content |
| `userId` | Verified sender account, or `null` |
| `tenantId` | `null` for platform messages; resolved Tenant ObjectId for tenant messages |
| `clinicId` | Optional Clinic ObjectId for clinic-specific messages |
| `status` | `new`, `read`, `replied`, or `closed` |
| `replies[]` | Reply body, responding user ID/name/email, and timestamp |
| `repliedBy`, `repliedAt` | Latest reply's user and timestamp |
| `createdAt`, `updatedAt` | Mongoose timestamps |

Indexes support tenant/status/date and date-based inbox queries. Sender search currently uses escaped, case-insensitive regular expressions on name and email.

## 4. Message submission and tenant resolution

### Platform inquiries

The general Contact page sends `scope: "platform"`. The server stores `tenantId: null`; this remains a platform message even if the sender is logged in or a tenant header is present. Authentication associates a verified account with `userId`, but it does not determine the message's destination.

### Clinic inquiries

The clinic details action starts the Contact page with `scope: "tenant"` and the clinic ID. The Axios client uses the existing tenant context header (`x-tenant-slug`) when configured. The backend's existing `resolveTenant` middleware resolves the active tenant from the explicit tenant header, authenticated token context, host/subdomain, or default tenant context according to its established rules.

For tenant submissions, the contact controller:

1. Uses `req.tenant` / `req.tenantId` from the resolver, not request-body tenant data.
2. Verifies that an optional `clinicId` belongs to that resolved tenant.
3. Stores the resolved `tenantId` and verified `clinicId`.
4. Associates `userId` only when optional authentication identifies a verified user.

Client-supplied `tenantId` or `userId` is rejected. Validation and the public submission rate limiter are defined in [`contactValidators.js`](../backend/src/middleware/contactValidators.js), [`contact.routes.js`](../backend/src/routes/contact.routes.js), and [`rateLimiters.js`](../backend/src/middleware/rateLimiters.js).

## 5. Authorization and access boundaries

| Actor | Accessible messages |
|---|---|
| Platform Admin | All platform and tenant messages |
| Tenant Admin | All messages whose `tenantId` matches the active tenant |
| Provider | Only clinic messages whose `clinicId` belongs to a clinic owned by that Provider in the active tenant |
| Public sender | Can submit only; cannot list, read, update, reply to, or delete messages |

Tenant Admin access uses the existing `protectRoute` and `requireTenantRole("tenant_admin")` middleware. Platform access uses `protectRoute` and `requirePlatformAdmin`.

Provider access uses `protectRoute` and `requireTenantRole("provider")`. The provider router loads clinics matching both `tenantId: req.tenantId` and `owner: req.user._id`; those clinic IDs are applied to every provider message query, including list, detail, status update, and reply. A Provider cannot choose a different clinic via URL or query parameters. Provider routes do not expose message deletion; deletion remains an admin operation.

The current assignment relationship is `Clinic.owner`. If the project later introduces a distinct provider-assignment model, this ownership lookup should be replaced with that authoritative assignment relationship.

## 6. API surface

### Public submission

| Method and path | Access | Behavior |
|---|---|---|
| `POST /api/contact` | Public; optional authentication | Creates a platform or tenant message based on `scope`; clinic ID is tenant-validated |

### Tenant Admin

| Method and path | Behavior |
|---|---|
| `GET /api/admin/messages` | Paginated list, counts, search, category/status filtering |
| `GET /api/admin/messages/:messageId` | Tenant-scoped detail |
| `PATCH /api/admin/messages/:messageId/status` | Set `new`, `read`, or `closed` |
| `POST /api/admin/messages/:messageId/reply` | Save reply and set status to `replied` |
| `DELETE /api/admin/messages/:messageId` | Delete tenant-owned message and reply history |

### Platform Admin

The same list, detail, status, reply, and delete operations are available under `/api/platform-admin/messages`. Platform Admins can additionally filter by tenant or select platform-only messages.

### Provider

Providers have list, detail, status, and reply operations under `/api/provider/messages`. These operations are restricted to clinics owned by the authenticated Provider in the active tenant. There is no provider delete endpoint.

List requests support pagination (maximum 100 per page), sender-name/email search, category, and status filters. Platform Admins can filter by tenant. Tenant and Provider access scopes are derived server-side.

## 7. Replies, email, and audit records

Replies are written to MongoDB with the responding account and timestamp, and the message status becomes `replied`. Only after persistence does the server attempt to send an email to the sender using the existing Nodemailer transport in [`sendEmail.js`](../backend/src/utils/sendEmail.js). If delivery fails, the saved reply is retained and the API returns `emailSent: false` with a warning for the inbox UI.

Status changes, replies, and deletes create audit records through [`audit.service.js`](../backend/src/services/audit.service.js), including the actor, action, target, and tenant context. Public message submission is not currently written to the administrative audit log.

Reply email delivery uses the existing `EMAIL_USER` and `EMAIL_PASSWORD` environment variables; no additional mail variables were introduced. The transport is configured for Gmail.

## 8. Validation, abuse controls, and security

- Public contact submission is rate-limited to 8 requests per 15 minutes per client, in addition to the global API limit.
- Input length, email, category, scope, clinic ID, pagination, status, and message ID are validated.
- Search terms are escaped before building regular expressions.
- React renders message content as text; reply email HTML escapes dynamic content.
- Tenant and Provider data scopes are enforced in database queries, not just in the frontend.
- Unauthorized or out-of-scope message IDs return not found rather than exposing another tenant's record.
- Providers can reply and update status only for their clinics; destructive deletion is restricted to Tenant and Platform Admins.

## 9. Testing and operational checks

Automated backend tests include tenant-scope isolation, platform filtering, literal search handling, Provider clinic scoping, and existing role/tenant authorization tests. At the time this report was written, `npm --prefix backend test` passed 14 tests. Frontend lint and production build also succeeded; lint reports an existing warning in `AuthProvider.jsx`.

Recommended manual checks:

1. Submit from `/contact`; confirm the record has `tenantId: null` and is visible only to Platform Admins.
2. Open a clinic, use **Contact clinic**, submit, and confirm the record has that clinic's tenant and clinic IDs.
3. Confirm that Tenant Admin sees all messages for its tenant, while another tenant's admin cannot access them.
4. Sign in as the Provider who owns that clinic and confirm `/provider/messages` shows that clinic's messages.
5. Try a message ID belonging to another clinic with the Provider session; detail and update requests should not return the other message.
6. Confirm the Provider can reply/update status but cannot delete; Tenant Admin and Platform Admin can delete with confirmation.
7. Test reply email delivery with valid Gmail configuration, and test that a delivery failure leaves the reply saved.

## 10. Current scope and known boundaries

- General Contact Us submissions are platform-level by design.
- Tenant-specific submission is initiated from a clinic details page; the app does not currently offer a generic tenant inbox/contact form without a clinic.
- The backend can accept a tenant-scoped inquiry without a `clinicId`, but Provider access requires a clinic association. Such a tenant-level message is available to the Tenant Admin and Platform Admin only.
- New-message email notifications to admins/providers are not currently implemented. Messages appear in their authorized inboxes; email is sent when an admin or Provider replies.
- Provider assignment is represented by clinic ownership (`Clinic.owner`) at present.
