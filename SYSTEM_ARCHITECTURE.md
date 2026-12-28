  # PetServiceHub Current System Architecture

## 1. System Overview

PetServiceHub is a multi-tenant pet-care platform for pet owners, veterinary providers, and administrators.

The current system provides:

- Local authentication with email verification.
- Google OAuth authentication.
- Tenant-aware data isolation.
- Pet profiles and vaccination records.
- Vaccination reminders and notifications.
- Veterinary clinic discovery and map markers.
- Nearby clinic search and directions.
- Appointment booking and provider status management.
- Verified reviews tied to completed appointments.
- Community posts, images, editing, likes, and replies.
- User and provider-specific notifications.
- Cloudinary image uploads.
- Hybrid platform- and tenant-scoped contact messages, including clinic-specific inquiries.

The contact-message design and detailed request flows are also documented in [`docs/hybrid-contact-message-architecture.md`](docs/hybrid-contact-message-architecture.md).

### Main technologies

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, React Router, Axios, Tailwind CSS |
| Maps | Leaflet, react-leaflet, OpenStreetMap, OSRM directions |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Authentication | JWT HTTP-only cookie, bcrypt, Passport Google OAuth |
| Images | Multer memory storage and Cloudinary |
| Email | Nodemailer with Gmail SMTP |
| Icons | Lucide React |

### Main entry points

- Backend: `backend/src/server.js`
- Frontend: `frontend/src/main.jsx`
- Frontend routes: `frontend/src/app/routes.jsx`
- Axios client: `frontend/src/lib/axios.js`

## 2. High-Level Request Flow

```mermaid
flowchart LR
    Browser[React browser app] --> Axios[Axios client]
    Axios --> Header[x-tenant-slug header when explicitly selected]
    Axios --> Cookie[JWT HTTP-only cookie]
    Header --> Express[Express API]
    Cookie --> Express
    Express --> RateLimit[Rate limiting]
    RateLimit --> Tenant[Resolve active tenant]
    Tenant --> Auth[Protect route and authorize role]
    Auth --> Controller[Feature controller]
    Controller --> Mongo[(MongoDB)]
    Controller --> Cloudinary[Cloudinary for images]
    Controller --> Email[Nodemailer email when configured]
```

Every API request is processed through the global API rate limiter and tenant resolver. Protected routes additionally load the current user from the JWT cookie and verify tenant membership.

## 3. Backend Startup and Middleware

Backend entry: `backend/src/server.js`

Startup sequence:

1. Load environment variables.
2. Create the Express app.
3. Enable cookie parsing.
4. Initialize Passport.
5. Enable CORS for `http://localhost:5173`.
6. Parse JSON request bodies.
7. Apply the API rate limiter.
8. Resolve the active tenant.
9. Mount feature routers.
10. Connect to MongoDB.
11. Create the default tenant if it does not exist.
12. Migrate legacy records without a tenant ID.
13. Run the initial vaccination notification sweep.
14. Schedule another vaccination sweep every 24 hours.
15. Start the HTTP server.

### Global middleware

#### Tenant resolution

File: `backend/src/middleware/tenantContext.js`

Tenant resolution order:

1. Explicit `x-tenant-slug` request header.
2. Tenant ID from a valid JWT when no explicit header exists.
3. Subdomain when `TENANT_BASE_DOMAIN` is configured.
4. `DEFAULT_TENANT_SLUG`, defaulting to `default`.

The tenant must exist and be active.

If a user was reassigned to another tenant in MongoDB while an old JWT still exists, protected requests refresh the tenant context from the current user record unless the user explicitly selected a mismatched workspace.

#### Authentication

File: `backend/src/middleware/protectRoute.js`

The middleware:

- Reads the JWT from the `jwt` cookie or an Authorization Bearer header.
- Verifies the token with `JWT_SECRET`.
- Loads the current user from MongoDB.
- Removes the password field from the loaded user.
- Requires the user to have a tenant ID.
- Rejects explicitly selected tenants that do not match the user.
- Adds `req.user`, `req.tenant`, and `req.tenantId`.

#### Role authorization

File: `backend/src/middleware/authorizeRoles.js`

Supported roles:

- `user`
- `provider`
- `tenant_admin`
- `platform_admin`

The legacy `admin` role is still accepted for migration compatibility by some authorization helpers, but new tenant authorization uses `TenantMembership.role = tenant_admin`.

Platform privileges are checked independently through `PlatformRole`; Platform Admins do not automatically receive Provider or Tenant Admin privileges.

#### Rate limiting

File: `backend/src/middleware/rateLimiters.js`

- General API limit: 300 requests per 15 minutes.
- Authentication limit: 10 failed attempts per 15 minutes.
- Successful authentication requests are skipped by the authentication limiter.
- Public contact submissions: 8 requests per 15 minutes.

## 4. Authentication Workflow

Files:

- `backend/src/controllers/auth.controller.js`
- `backend/src/routes/auth.routes.js`
- `frontend/src/features/Auth/context/AuthProvider.jsx`
- `frontend/src/features/Auth/pages/AuthPage.jsx`

### Signup

1. User submits name, email, and password.
2. Frontend sends `POST /api/auth/signup`.
3. Backend resolves the current tenant.
4. Backend validates the fields.
5. Password is hashed with bcrypt.
6. User is created with the current tenant ID.
7. A verification token is generated for 24 hours.
8. Verification email is sent.
9. User must verify before normal login.

### Login

1. User submits email and password.
2. Backend searches the resolved tenant first.
3. If no match is found, the backend can locate the user by email and use the user's assigned tenant.
4. Password and email verification are checked.
5. A JWT cookie is issued for seven days.
6. The response includes user identity and tenant metadata.
7. Frontend stores the returned tenant slug as `pawcareTenant`.
8. TenantProvider updates the visible workspace label.

### Current user bootstrap

`GET /api/auth/me` returns the current user and assigned tenant metadata. This allows the frontend to recover correctly even when the user was manually assigned to a new tenant in the database.

### Google OAuth

Routes:

- `GET /api/auth/google`
- `GET /api/auth/google/callback`

Google users are assigned a tenant by the Passport configuration and receive the same JWT cookie flow.

## 5. Tenant Architecture

Files:

- `backend/src/models/Tenant.js`
- `backend/src/middleware/tenantContext.js`
- `backend/src/controllers/tenant.controller.js`
- `frontend/src/app/providers/TenantProvider.jsx`
- `frontend/src/components/layout/Navbar.jsx`

### Tenant model

Tenant fields:

- `name`
- `slug`
- `active`
- `subdomain`
- `customDomain`
- `branding`
- `deletedAt`
- `deletedBy`
- timestamps

The slug is lowercase, unique, and restricted to letters, numbers, and hyphens.

Subdomains and custom domains are optional and uniquely identify a tenant when configured. Active, deleted tenants are excluded from normal tenant resolution.

### Tenant branding

Tenant branding contains:

- `logoUrl`
- `primaryColor`
- `secondaryColor`
- `supportEmail`

The frontend applies the active tenant branding where supported. Brand configuration is restricted to Platform Admin operations.

### Tenant ownership

The following records contain a `tenantId`:

- Users
- Profiles
- Clinics
- Pets
- Appointments
- Reviews
- Notifications
- Community posts
- Comments
- Tenant contact messages (`tenantId` is `null` for platform messages)

### Tenant creation

Endpoint:

```text
POST /api/tenants
```

The Platform Admin dashboard currently creates tenants through `POST /api/platform-admin/tenants`; `POST /api/tenants` remains an additional Platform Admin-protected endpoint.

Requirements:

- Authentication required.
- Platform Admin role required.
- Name and lowercase slug required.

Tenant Admins cannot create or delete tenants or configure platform-level domains and branding.

### Frontend workspace behavior

The frontend:

- Stores the current tenant slug in local storage as `pawcareTenant`.
- Uses `VITE_TENANT_SLUG` as an optional fallback.
- Does not send the default slug header unnecessarily.
- Displays the current tenant in the profile panel.
- Shows a workspace selector when the authenticated account has multiple active memberships.
- Calls `POST /api/auth/switch-tenant` before changing the active workspace.
- Reloads after a successful workspace switch.
- Synchronizes automatically from authenticated user tenant metadata.

### Multi-Tenant Membership RBAC

The authorization architecture separates account identity, tenant membership, and platform privileges.

#### Global User

`backend/src/models/User.js` represents the global account identity:

- Name
- Email
- Password or Google identity
- Account suspension state
- Account verification state

`User.tenantId` and `User.role` remain temporarily for migration compatibility. They are not authoritative for tenant authorization after migration.

#### TenantMembership

File: `backend/src/models/TenantMembership.js`

A membership contains:

- `userId`
- `tenantId`
- `role`: `user`, `provider`, or `tenant_admin`
- `isVerified`
- `status`: `active`, `suspended`, or `revoked`
- `deletedAt`
- `deletedBy`

The unique compound index is `{ userId: 1, tenantId: 1 }`.

One account can have a different role in different tenants. Membership suspension affects only that tenant.

#### PlatformRole

File: `backend/src/models/PlatformRole.js`

Platform privileges are stored independently:

- `userId`
- `role: platform_admin`

Platform Admin status does not grant Tenant Admin or Provider privileges in a tenant.

#### Request authorization flow

Protected tenant requests pass through:

1. JWT verification.
2. User loading.
3. Account suspension check.
4. Tenant resolution.
5. Tenant active/deleted status check.
6. `TenantMembership` lookup for the user and tenant.
7. Membership status check.
8. Independent `PlatformRole` lookup.
9. Attachment of authorization context to `req`.

Request context includes:

- `req.user`
- `req.tenant`
- `req.tenantId`
- `req.membership`
- `req.tenantRole`
- `req.platformRole`
- `req.isPlatformAdmin`

Database membership records are authoritative. JWT role and tenant claims are not authorization proof.

#### Centralized authorization middleware

The membership architecture uses:

- `protectRoute.js`
- `requireTenantMembership.js`
- `requireTenantRole.js`
- `requirePlatformAdmin.js`
- `authorizeRoles.js`
- `permission.service.js`

#### Tenant switching

Endpoint:

```text
POST /api/auth/switch-tenant
```

The backend validates authentication, account suspension, target tenant existence/status, and active membership. It then issues a refreshed JWT and returns the active tenant and membership role.

#### Role assignment and suspension

Tenant Admins can assign `user`, `provider`, and `tenant_admin` roles within their tenant, verify users, and suspend or revoke memberships. They cannot modify their own membership or remove the last active Tenant Admin.

Platform Admins can assign tenant and platform roles, reassign memberships, suspend/reactivate accounts, and suspend/reactivate/revoke memberships.

#### Audit logging

File: `backend/src/models/AuditLog.js`

Audit logs record the actor, action, target, tenant, details, IP address, user agent, and timestamp. Tenant Admins receive tenant-scoped logs; Platform Admins receive platform-wide logs.

## 6. Complete Backend API Reference

### Health

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Backend health check |

### Authentication

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | Public | Register a user in the resolved tenant |
| POST | `/api/auth/login` | Public | Authenticate and set JWT cookie |
| POST | `/api/auth/logout` | Public | Clear JWT cookie |
| GET | `/api/auth/me` | Protected | Return current user and tenant |
| GET | `/api/auth/verify-email/:token` | Public | Verify email address |
| GET | `/api/auth/google` | Public | Start Google OAuth |
| GET | `/api/auth/google/callback` | OAuth callback | Complete Google OAuth |

### Profiles

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/profile` | Protected | Load current profile |
| PUT | `/api/profile` | Protected | Update profile |

Profile data includes phone, avatar, bio, address, city, state, and postal code.

### Tenants

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/tenants` | Platform Admin | Create a tenant (additional endpoint; dashboard uses `/api/platform-admin/tenants`) |

### Clinics

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/clinics` | Public | List clinics in the active tenant |
| GET | `/api/clinics/:clinicId` | Public | Get clinic details |
| GET | `/api/clinics/nearby` | Public | Search clinics by location |
| GET | `/api/clinics/mine` | Provider | List owned clinics |
| POST | `/api/clinics` | Provider | Create clinic |
| PATCH | `/api/clinics/:clinicId` | Provider owner | Update clinic |
| DELETE | `/api/clinics/:clinicId` | Provider owner | Delete clinic |

Clinic fields include:

- Name and description
- Phone, email, and website
- Address, city, state, postal code
- Image URL
- Specialties and services
- GeoJSON location
- Rating and review count
- Owner provider

Nearby search accepts longitude, latitude, max distance, result limit, city, and specialty. Maximum distance is clamped to 100 meters through 100 kilometers. Clinic coordinates are stored as `[longitude, latitude]` and converted to Leaflet `[latitude, longitude]` in the frontend.

### Tenant Admin APIs

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/admin/overview` | Tenant-scoped counts and recent appointments |
| GET | `/api/admin/users` | List tenant memberships with user details |
| PATCH | `/api/admin/users/:userId` | Change tenant role, membership verification, or status |
| GET | `/api/admin/clinics` | List tenant clinics and owners |
| DELETE | `/api/admin/clinics/:clinicId` | Delete a clinic and its tenant appointments/reviews |
| GET | `/api/admin/appointments` | List tenant appointments |
| PATCH | `/api/admin/appointments/:appointmentId` | Update tenant appointment status |
| GET | `/api/admin/reviews` | List tenant reviews |
| DELETE | `/api/admin/reviews/:reviewId` | Delete a review and recalculate clinic rating |
| GET | `/api/admin/posts` | List tenant community posts |
| DELETE | `/api/admin/posts/:postId` | Delete a post and its tenant comments |
| GET | `/api/admin/audit-logs` | List tenant audit events; optionally filter by action |

These routes are mounted at `/api/admin` and all require an authenticated active `tenant_admin` membership in the resolved tenant.

### Platform Admin APIs

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/platform-admin/overview` | Cross-platform counts |
| GET | `/api/platform-admin/tenants` | List tenants |
| POST | `/api/platform-admin/tenants` | Create tenant with slug, domain, and branding |
| PATCH | `/api/platform-admin/tenants/:tenantId` | Update tenant activation, domain, or branding |
| DELETE | `/api/platform-admin/tenants/:tenantId` | Permanently delete a non-default tenant and selected tenant-owned data |
| GET | `/api/platform-admin/users` | List global users and memberships |
| PATCH | `/api/platform-admin/users/:userId` | Reassign tenant, update role, or update verification |
| PATCH | `/api/platform-admin/users/:userId/account-status` | Suspend/reactivate a global user account |
| GET | `/api/platform-admin/memberships` | List/filter tenant memberships |
| PATCH | `/api/platform-admin/memberships/:membershipId/status` | Activate, suspend, or revoke a membership |
| GET | `/api/platform-admin/clinics` | List clinics across tenants; optional tenant filter |
| DELETE | `/api/platform-admin/clinics/:clinicId` | Delete a clinic and its appointments/reviews |
| GET | `/api/platform-admin/posts` | List posts across tenants; optional tenant filter |
| DELETE | `/api/platform-admin/posts/:postId` | Delete a post and its comments |
| GET | `/api/platform-admin/audit-logs` | List/filter cross-platform audit events |

These routes are mounted at `/api/platform-admin` and require the independent `platform_admin` entry in `PlatformRole`.

### Contact messages

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/contact` | Public; optional authentication | Submit a platform or tenant/clinic inquiry |
| GET | `/api/admin/messages` | Tenant Admin | List messages for the active tenant |
| GET | `/api/admin/messages/:messageId` | Tenant Admin | Read a tenant-scoped message |
| PATCH | `/api/admin/messages/:messageId/status` | Tenant Admin | Set status to `new`, `read`, or `closed` |
| POST | `/api/admin/messages/:messageId/reply` | Tenant Admin | Save a reply and email the sender |
| DELETE | `/api/admin/messages/:messageId` | Tenant Admin | Delete a tenant-scoped message |
| GET | `/api/platform-admin/messages` | Platform Admin | List all messages; supports tenant/platform filters |
| GET | `/api/platform-admin/messages/:messageId` | Platform Admin | Read any message |
| PATCH | `/api/platform-admin/messages/:messageId/status` | Platform Admin | Set status to `new`, `read`, or `closed` |
| POST | `/api/platform-admin/messages/:messageId/reply` | Platform Admin | Save a reply and email the sender |
| DELETE | `/api/platform-admin/messages/:messageId` | Platform Admin | Delete any message |
| GET | `/api/provider/messages` | Provider | List clinic messages for owned clinics |
| GET | `/api/provider/messages/:messageId` | Provider | Read a message for an owned clinic |
| PATCH | `/api/provider/messages/:messageId/status` | Provider | Update status for an owned clinic's message |
| POST | `/api/provider/messages/:messageId/reply` | Provider | Save a reply and email the sender |

All inbox list endpoints support pagination, sender name/email search, category, and status filtering. Platform Admins can filter by tenant or platform-only messages. Provider queries are scoped server-side to the Provider's owned clinic IDs and active tenant. Providers cannot delete messages.

The public form uses `scope: "platform"` by default. Clinic details provide a **Contact clinic** action that submits `scope: "tenant"` with a clinic ID. The server resolves the tenant from the existing tenant context and verifies the clinic belongs to it; submitted `tenantId` and `userId` values are rejected. A verified authenticated sender is linked automatically. Platform messages have `tenantId: null`; tenant messages store the resolved tenant ID.

Clinic inquiries remain visible to the Tenant Admin for the whole tenant. The Provider who owns a clinic receives additional access only to that clinic's messages. Platform Admins can access all messages. Replies are persisted before email delivery; delivery failure is returned to the inbox without discarding the reply. Status changes, replies, and deletes are audited.

### Appointments

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/appointments` | User | List the current user's appointments |
| POST | `/api/appointments` | User | Book a clinic appointment |
| GET | `/api/appointments/:appointmentId` | User | View one owned appointment |
| PATCH | `/api/appointments/:appointmentId/cancel` | User | Cancel an eligible appointment |
| GET | `/api/appointments/provider` | Provider | List appointments for owned clinics |
| PATCH | `/api/appointments/provider/:appointmentId/status` | Provider owner | Change appointment status |

Appointment statuses:

- `pending`
- `confirmed`
- `completed`
- `cancelled`

Booking validation verifies that the pet belongs to the user and the clinic belongs to the active tenant. Provider appointment access is restricted to clinics owned by the provider.

### Pets

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/pets` | User | List owned pets |
| POST | `/api/pets` | User | Create a pet |
| GET | `/api/pets/:petId` | Owner | Get pet details |
| PATCH | `/api/pets/:petId` | Owner | Update pet |
| DELETE | `/api/pets/:petId` | Owner | Delete pet |

Pet fields include name, species, breed, gender, date of birth, weight, image, medical notes, and embedded vaccinations.

### AI Breed Analyzer

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/breed-analyzer/analyze` | Active tenant member | Validate an image request and pass it to the analyzer service |

The request is `multipart/form-data` with an `image` file (JPEG, PNG, or WEBP; maximum 8 MB), and optional `species` (`dog` or `cat`), `lifeStage` (`puppy_kitten`, `adult`, or `senior`), and `petId`. A supplied pet ID must belong to the authenticated user in the active tenant. Images are validated in memory and are not saved.

The analyzer service currently returns `503 BREED_ANALYZER_NOT_CONFIGURED`. Replace its stub with the model integration later; a successful response should provide breed predictions, care tips, and a non-diagnostic disclaimer.

### Vaccinations

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/pets/:petId/vaccinations` | Pet owner | List vaccination records |
| POST | `/api/pets/:petId/vaccinations` | Pet owner | Add a vaccination |
| PATCH | `/api/pets/:petId/vaccinations/:vaccinationId` | Pet owner | Update a vaccination |
| DELETE | `/api/pets/:petId/vaccinations/:vaccinationId` | Pet owner | Delete a vaccination |

Vaccination fields:

- Vaccine name
- Date administered
- Next due date
- Dose number
- Total doses
- Recurrence interval in months
- Veterinarian
- Notes
- Certificate image URL
- Linked clinic
- Derived provider reference

When a clinic is selected, the backend validates the clinic and derives its owner as the vaccination provider. When recurrence is configured without a next due date, the backend calculates the first due date from the administration date.

### Reminders

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/reminders` | User | Return due vaccination reminders |

Response structure:

```json
{
  "reminders": [],
  "windowDays": 30
}
```

Reminder statuses:

- `overdue`
- `dueToday`
- `dueSoon`

The reminder window is controlled by `VACCINATION_REMINDER_DAYS`, clamped between 1 and 365 days.

### Notifications

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/notifications` | Protected | List recipient notifications and unread count |
| PATCH | `/api/notifications/:notificationId/read` | Recipient | Mark one notification read |
| PATCH | `/api/notifications/read-all` | Protected | Mark all recipient notifications read |
| POST | `/api/notifications/push-token` | Protected | Register this browser's FCM token for the current tenant |
| DELETE | `/api/notifications/push-token` | Protected | Remove this browser's FCM token for the current tenant |

Notifications are filtered by both `tenantId` and recipient user ID.

Notification types currently include:

- `appointment_created`
- `appointment_confirmed`
- `appointment_cancelled`
- `appointment_completed`
- `review_due`
- `review_created`
- `review_updated`
- `vaccination_due`

Notification delivery:

- In-app Navbar notification panel.
- Unread count.
- 60-second frontend polling.
- Optional SMTP email when `EMAIL_USER` and `EMAIL_PASSWORD` are configured.
- Firebase Cloud Messaging push delivery when Firebase Admin credentials are configured. Users opt in from the notification panel; foreground messages refresh the panel and background messages appear as browser notifications. Tokens are associated with the user and tenant and invalid tokens are removed.
- Web push requires the Firebase Web Push certificate key and is available on HTTPS origins (localhost is permitted for development). Store the backend service-account private key with escaped `\n` sequences; the server normalizes them.

### Reviews

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/reviews/clinic/:clinicId` | Public | List clinic reviews |
| GET | `/api/reviews/mine` | User | List current user's reviews |
| POST | `/api/reviews` | User | Create review for completed appointment |
| PATCH | `/api/reviews/:reviewId` | Review owner | Update review |
| DELETE | `/api/reviews/:reviewId` | Review owner | Delete review |

Rules:

- Appointment must belong to the user.
- Appointment must have `completed` status.
- One review is allowed per appointment.
- Rating must be an integer from 1 through 5.
- Clinic rating and review count are recalculated after changes.
- Clinic providers receive review notifications.

### Community

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/community/posts` | Public | List up to 50 posts |
| GET | `/api/community/posts/:postId` | Public | Get one post |
| GET | `/api/community/posts/:postId/comments` | Public | List replies |
| POST | `/api/community/posts` | Protected | Create post |
| PATCH | `/api/community/posts/:postId` | Author | Edit post |
| PATCH | `/api/community/posts/:postId/like` | Protected | Toggle like |
| DELETE | `/api/community/posts/:postId` | Author | Delete post and replies |
| POST | `/api/community/posts/:postId/comments` | Protected | Add reply |
| DELETE | `/api/community/comments/:commentId` | Author/post owner | Delete reply |

Post features:

- Title and content.
- Categories: general, health, behavior, nutrition, grooming, advice.
- Optional image URL.
- Author-only edit and delete.
- Per-user likes stored in `likedBy`.
- Tenant-scoped comments.
- Post owner can delete replies on their post.

### Uploads

| Method | Endpoint | Auth | Multipart field | Purpose |
| --- | --- | --- | --- | --- |
| POST | `/api/upload` | Protected | `image` | Upload image to Cloudinary |

The upload response contains `imageUrl` and `ownerId`.

Used for:

- Profile avatars
- Pet images
- Clinic images
- Community post images
- Vaccination certificate images

The current upload endpoint is image-oriented. PDF certificate uploads are not currently supported.

## 7. Data Model Reference

### User

File: `backend/src/models/User.js`

- Name
- Email
- Password for local accounts
- Legacy tenant ID and role fields retained for migration compatibility
- Account suspension state
- Email verification state
- Google OAuth ID/provider
- Timestamps

Tenant-specific roles are now read from `TenantMembership`; Platform Admin privileges are read from `PlatformRole`.

### TenantMembership

File: `backend/src/models/TenantMembership.js`

- User reference
- Tenant reference
- Tenant role
- Membership verification state
- Membership status
- Soft-deletion fields
- Timestamps

### PlatformRole

File: `backend/src/models/PlatformRole.js`

- User reference
- Platform role
- Timestamps

### Tenant

File: `backend/src/models/Tenant.js`

- Name
- Unique slug
- Active flag
- Subdomain
- Custom domain
- Branding
- Soft-deletion fields
- Timestamps

### Profile

File: `backend/src/models/Profile.js`

- User and tenant references
- Phone
- Avatar
- Bio
- Address
- City
- State
- Postal code

### Clinic

File: `backend/src/models/Clinic.js`

- Provider owner
- Tenant ID
- Contact and address fields
- GeoJSON location
- Image
- Specialties and services
- Rating and review count

Indexes include owner, city, and a `2dsphere` location index.

### Pet

File: `backend/src/models/Pet.js`

- Owner
- Tenant ID
- Basic pet profile
- Image
- Flexible medical information
- Embedded vaccination array

### Vaccination subdocument

- Vaccine name
- Date administered
- Next due date
- Dose progression
- Recurrence interval
- Veterinarian
- Notes
- Certificate URL
- Clinic reference
- Provider reference
- Timestamps

### Appointment

- User
- Pet
- Clinic
- Service
- Date and time
- Notes
- Status
- Tenant ID
- Timestamps

### Review

- User
- Appointment
- Clinic
- Rating
- Comment
- Tenant ID
- Timestamps

### Post

- Tenant ID
- Author
- Title
- Content
- Optional image
- Category
- Liked user IDs
- Timestamps

### Comment

- Tenant ID
- Post
- Author
- Content
- Timestamps

### Notification

- Tenant ID
- Recipient
- Type
- Title
- Message
- Link
- Reference ID
- Unique key
- Read timestamp
- Timestamps

Notification uniqueness is enforced by tenant and unique key.

### ContactMessage

File: `backend/src/models/ContactMessage.js`

- Sender name, email, optional phone, subject, category, and message body.
- Optional verified sender `userId`.
- Nullable `tenantId`: `null` identifies platform messages; a tenant reference identifies tenant messages.
- Optional `clinicId` for clinic-specific inquiries.
- Status: `new`, `read`, `replied`, or `closed`.
- Embedded reply history with reply text, responding user ID/name/email, and timestamp.
- `repliedBy`, `repliedAt`, and Mongoose timestamps.

Tenant Admin access is based on `tenantId`. Provider access additionally requires `clinicId` to match a clinic where `Clinic.owner` is the current Provider in that tenant. Platform Admin access is cross-tenant.

## 8. Frontend Routes and Pages

### Public routes

| Route | Page | Purpose |
| --- | --- | --- |
| `/` | Home | Landing and discovery content |
| `/login` | AuthPage | Login |
| `/signup` | AuthPage | Signup |
| `/find-vets` | FindVetsPage | Clinic search and map |
| `/find-vets/:clinicId` | ClinicDetailsPage | Clinic detail, reviews, directions, and Contact clinic action |
| `/about` | AboutPage | About content |
| `/contact` | ContactPage | Platform Contact Us and tenant-specific clinic inquiry form |
| `/services` | ServicesPage | Service information |
| `/community` | CommunityPage | Public community feed |

### Protected user routes

| Route | Page | Purpose |
| --- | --- | --- |
| `/profile` | ProfilePage | User profile |
| `/pets` | PetsPage | Pet list and pet form |
| `/pets/:petId` | PetDetailsPage | Pet details, medical notes, vaccination history |
| `/reminders` | RemindersPage | Dedicated vaccination reminders |
| `/appointments` | AppointmentsPage | User appointments and reviews |
| `/appointments/new/:clinicId` | BookingPage | Create appointment |
| `/appointments/:appointmentId/confirmation` | BookingConfirmationPage | Booking result/details |

### Provider routes

| Route | Page | Purpose |
| --- | --- | --- |
| `/provider/dashboard` | ProviderDashboard | Provider overview |
| `/provider/clinics` | ProviderClinicsPage | Clinic CRUD and image management |
| `/provider/appointments` | ProviderAppointmentsPage | Provider appointment management |
| `/provider/messages` | ProviderMessagesPage | Messages for clinics owned by the Provider |

Provider routes are protected by `ProviderRoute`. Admins use their role-specific dashboard routes.

### Tenant Admin routes

| Route | Page | Guard | Purpose |
| --- | --- | --- | --- |
| `/admin/*` | `AdminDashboardPage` | `AdminRoute` | Tenant-scoped dashboard with stateful tabs for Overview, Users, Clinics, Appointments, Reviews, Community, Audit logs, and Contact Messages |

### Platform Admin routes

| Route | Page | Guard | Purpose |
| --- | --- | --- | --- |
| `/platform-admin` | `PlatformAdminPage` | `PlatformAdminRoute` | Cross-tenant administration and dashboard |
| `/platform-admin/messages` | `PlatformAdminPage` | `PlatformAdminRoute` | Cross-tenant contact inbox |

The Platform Admin page has stateful tabs for Tenants, Users, Clinics, Community, Audit logs, Memberships, and Contact Messages. Platform overview metrics are loaded alongside the initial tenant and user data.

## 9. Frontend Workflows

### Clinic discovery

1. User opens Find a vet.
2. Frontend calls `GET /api/clinics`.
3. Clinic cards and map markers are displayed.
4. Map fits all clinic coordinates.
5. Selecting a clinic card zooms to that marker.
6. User can search by clinic, specialty, or city.
7. User can request browser location.
8. Nearby search uses radius and specialty filters.
9. Clinic details provide reviews, directions, booking, and a clinic-specific contact entry point.

### Contact message workflow

1. A general inquiry from `/contact` is submitted as a platform message with `tenantId: null`.
2. A clinic inquiry starts from the clinic details page and carries its clinic ID and tenant scope.
3. Global `resolveTenant` middleware selects the active tenant using the existing request context; the contact controller verifies the clinic belongs to it.
4. An authenticated, verified sender is associated with their account; anonymous submissions remain supported.
5. The Tenant Admin inbox shows all messages for that tenant. The assigned Provider sees messages only for clinics they own. The Platform Admin inbox can show every message.
6. Authorized inbox users can read, reply, and update status. Providers cannot delete; Tenant and Platform Admins can delete.
7. Replies are saved with actor and timestamp before the sender email is attempted. Administrative changes are recorded in AuditLog.

Incoming-message email notifications to admins or Providers are not currently sent; authorized users see messages in their inbox. Email is used for replies to the sender.

### Provider clinic management

1. Provider opens provider clinics.
2. Existing owned clinics load from `/api/clinics/mine`.
3. Provider enters clinic details.
4. Provider selects a location on Leaflet or enters coordinates.
5. Provider optionally uploads a clinic image.
6. Create/update sends clinic data and GeoJSON location.
7. After save, owned clinics reload.
8. Public clinic list includes the new clinic and map viewport fits it.

### Appointment booking

1. User opens a clinic detail page.
2. User selects a pet, service, date, time, and notes.
3. Backend validates pet ownership and clinic tenant membership.
4. Appointment is created with `pending` status.
5. Provider receives a new appointment request notification.
6. Provider sees the appointment in the provider dashboard.
7. Provider changes status to confirmed, completed, or cancelled.
8. User receives status notifications.
9. A completed appointment creates a review opportunity.

### Pet management

1. User creates or edits a pet profile.
2. User can upload a pet image.
3. User stores plain medical notes rather than entering raw JSON.
4. Pet details show profile, medical information, and vaccination history.

### Vaccination management

1. User opens a pet detail page.
2. User adds vaccine name and administration date.
3. User can set next due date, dose progression, recurrence, notes, veterinarian, certificate image, and clinic.
4. The backend validates the selected clinic and derives its provider.
5. Pet details display the vaccination history and reminder status.
6. The dedicated reminders page aggregates upcoming and overdue records.
7. The backend notification sweep creates in-app vaccination notifications.
8. Recurring vaccinations advance to the next due date after becoming overdue.

### Community feed

1. Guests can read posts and replies.
2. Authenticated users can create a post.
3. User enters title, content, and category.
4. User may upload an image with a 5 MB client-side limit.
5. Post is stored with the Cloudinary image URL.
6. Author can edit or delete their post.
7. Users can like or unlike posts.
8. Users can open replies and add comments.
9. Comment authors and post owners can delete permitted replies.
10. Deleting a post also removes its replies.

### Notification workflow

1. Backend event creates a tenant-scoped notification.
2. Recipient is selected based on event ownership.
3. Notification is stored with a unique key.
4. Optional email is attempted when SMTP is configured.
5. Frontend Navbar polls every 60 seconds.
6. User sees unread count and notification list.
7. Clicking a notification marks it read and navigates to its link.

## 10. Frontend Navigation by Role

### Guest

- Home
- Services
- Community
- Find a vet
- About
- Contact

### Authenticated user

- Home
- Community
- Find a vet
- My Pets
- Appointments
- Reminders
- About
- Contact

### Provider

- Provider Home
- Appointments
- Clinics
- Clinic messages for owned clinics
- My Profile
- About
- Contact

Providers intentionally do not see the user-facing Find a vet and Services links in their main navigation.

### Tenant Admin

- `/admin`
- Tabs: Overview, Users, Clinics, Appointments, Reviews, Community, Audit logs, Contact Messages.
- Overview statistics and recent appointments are tenant-scoped.
- User and membership management is limited to the active tenant.
- Clinic, appointment, review, and community moderation is limited to the active tenant.
- Contact inbox: `/admin/messages`.
- Audit logs are tenant-scoped.

### Platform Admin

- `/platform-admin`
- Tabs: Tenants, Users, Clinics, Community, Audit logs, Memberships, Contact Messages.
- Cross-tenant statistics and data management.
- Tenant creation, editing, activation, permanent deletion (except the default tenant), domain, and branding management.
- Cross-tenant user and membership assignment, role management, verification, account suspension, and membership status management.
- Cross-tenant clinic and community moderation.
- Contact inbox: `/platform-admin/messages`.
- Audit logs can be filtered by tenant and action.

## 11. Environment Configuration

Backend `.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/pawcare
JWT_SECRET=replace_with_a_long_random_secret
DEFAULT_TENANT_SLUG=default
TENANT_BASE_DOMAIN=example.com
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
EMAIL_USER=your_smtp_email
EMAIL_PASSWORD=your_smtp_password_or_app_password
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_CLIENT_EMAIL=your_firebase_service_account_email
FIREBASE_PRIVATE_KEY=your_firebase_service_account_private_key
VACCINATION_REMINDER_DAYS=30
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Frontend `.env`:

```env
VITE_TENANT_SLUG=default
VITE_FIREBASE_API_KEY=your_firebase_web_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_web_app_id
VITE_FIREBASE_VAPID_KEY=your_firebase_web_push_certificate_key
```

Development URLs:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`
- Health check: `http://localhost:5000/api/health`

## 12. Running the System

Install backend dependencies:

```bash
cd backend
npm install
```

Install frontend dependencies:

```bash
cd frontend
npm install
```

Start backend:

```bash
cd backend
npm run dev
```

Start frontend:

```bash
cd frontend
npm run dev
```

Production frontend build:

```bash
cd frontend
npm run build
```

Other scripts:

```bash
cd backend
npm start
npm run seed:clinics
npm run membership-migration-report
npm run membership-migrate:dry-run
npm run membership-migrate:execute
npm run verify-rbac-integrity
npm test
```

## 13. Security and Data Isolation

Current controls:

- HTTP-only JWT cookie.
- Password hashing with bcrypt.
- Email verification for local accounts.
- Global account suspension checked on authentication.
- TenantMembership status and role checked on tenant-protected requests.
- PlatformRole checked independently on platform-admin routes.
- JWT role claims are not used for authorization.
- Active and deleted tenant status is checked during tenant resolution.
- Tenant switching requires backend membership verification.
- Tenant Admin self-role changes and last-admin removal are protected.
- Platform and tenant audit logs record administrative actions.
- Tenant ID included on tenant-owned records.
- Tenant filtering in controller queries.
- Provider ownership checks for clinics and appointments.
- Pet ownership checks for pets and vaccinations.
- Review ownership and completed-appointment checks.
- Community author checks for editing and deletion.
- Recipient checks when reading or marking notifications.
- Contact message submissions reject client-supplied tenant/user IDs and validate clinic ownership against the resolved tenant.
- Tenant Admin contact queries are tenant-scoped; Provider contact queries are additionally scoped to owned clinic IDs; Platform Admin access is separately role-guarded.
- Contact submission has a dedicated rate limit in addition to the general API limit.
- Reply email HTML escapes dynamic content, and replies persist before delivery is attempted.
- Rate limiting for general and authentication APIs.

## 14. Current Limitations and Risks

### Product limitations

- Legacy `User.role` and `User.tenantId` remain temporarily for migration compatibility; membership records are authoritative.
- Automated cross-tenant, stale-token, and privilege-escalation HTTP integration tests should be expanded before production.
- Complex cross-record deletion and reassignment may not use MongoDB transactions in standalone deployments.
- Custom-domain TLS and DNS provisioning are configuration features only; certificate issuance is external.
- Soft deletion is implemented selectively for tenants and memberships; not every tenant-owned resource has full archival behavior.
- No SMS or push notification provider integration.
- Email notifications require SMTP credentials.
- Certificate upload is currently image-based; PDF upload is not supported.
- No vaccine document metadata beyond the stored image URL.
- No provider availability, working hours, slot locking, or overlap detection for appointments.
- No recurring appointment scheduling; recurring support currently applies to vaccination due dates.
- No AI symptom checker backend.
- New contact messages do not currently trigger email/in-app notifications to Tenant Admins or Providers; they are visible in their authorized inboxes.
- Provider inbox access follows `Clinic.owner`; a separate clinic-provider assignment model is not implemented.
- Several home page sections still use mock/static data.

### Operational risks

- API base URL is currently hard-coded to `http://localhost:5000` in the frontend Axios client.
- JWT cookies use `secure: false`, which must be changed for production HTTPS.
- Google OAuth callback URLs are localhost-specific.
- Upload validation is mainly client-side; Multer does not currently enforce a server-side file-size or MIME policy.
- OSRM and OpenStreetMap are external service dependencies.
- Email failures are logged and do not fail the originating API request.
- The vaccination sweep runs on startup and every 24 hours; a production deployment should use a durable job scheduler for stronger delivery guarantees.
- Tenant migration runs automatically on startup and mutates legacy records.
- Login fallback by email across tenants should be reviewed if the same email can exist in multiple tenants.

## 15. Primary File Map

### Backend

- `backend/src/server.js`
- `backend/src/config/db.js`
- `backend/src/config/cloudinary.js`
- `backend/src/config/passport.js`
- `backend/src/controllers/`
- `backend/src/controllers/contact.controller.js`
- `backend/src/middleware/`
- `backend/src/middleware/contactValidators.js`
- `backend/src/middleware/optionalProtectRoute.js`
- `backend/src/models/`
- `backend/src/models/ContactMessage.js`
- `backend/src/routes/`
- `backend/src/routes/contact.routes.js`
- `backend/src/routes/provider.routes.js`
- `backend/src/services/contactMessage.service.js`
- `backend/src/services/notification.service.js`
- `backend/src/services/tenantMigration.service.js`
- `backend/src/utils/sendEmail.js`
- `backend/src/uploads/upload.js`
- `backend/src/utils/`

### Frontend

- `frontend/src/main.jsx`
- `frontend/src/app/App.jsx`
- `frontend/src/app/routes.jsx`
- `frontend/src/app/providers/`
- `frontend/src/components/layout/`
- `frontend/src/components/routing/`
- `frontend/src/features/Auth/`
- `frontend/src/features/Appointments/`
- `frontend/src/features/Clinics/`
- `frontend/src/features/Contact/`
- `frontend/src/features/Contact/services/contactApi.js`
- `frontend/src/features/Admin/components/ContactInbox.jsx`
- `frontend/src/features/Community/`
- `frontend/src/features/Pets/`
- `frontend/src/features/Profile/`
- `frontend/src/features/Notifications/`
- `frontend/src/lib/axios.js`
- `frontend/src/lib/uploadApi.js`

## 16. Recommended Next Improvements

1. Add HTTP integration tests for cross-tenant access, stale JWTs, forged roles, suspended accounts, duplicate memberships, and privilege escalation.
2. Remove deprecated `User.role` and `User.tenantId` fields after the compatibility period.
3. Move API base URL and OAuth callback URLs to environment variables.
4. Add server-side upload size, MIME, and image dimension validation.
5. Add appointment availability and conflict prevention.
6. Add a durable background job system for reminders and email delivery.
7. Add PDF certificate support with secure file validation.
8. Add SMS and push delivery through configured providers.
9. Replace remaining home page mock data with API-backed data.
10. Add optional MongoDB transaction support for cross-record tenant deletion and reassignment.

## 17. Admin Dashboard Architecture and Request Flows

The Tenant Admin and Platform Admin consoles share React, Axios, authentication bootstrap, and audit infrastructure, but use separate role guards, API routers, controller logic, and data scopes.

```mermaid
flowchart TD
  Browser[Admin browser] --> AuthState[AuthProvider current user]
  AuthState --> TenantGuard[AdminRoute]
  AuthState --> PlatformGuard[PlatformAdminRoute]
  TenantGuard --> TenantUI[AdminDashboardPage]
  PlatformGuard --> PlatformUI[PlatformAdminPage]
  TenantUI --> TenantAPI["/api/admin/*"]
  PlatformUI --> PlatformAPI["/api/platform-admin/*"]
  TenantAPI --> Resolve[resolveTenant]
  PlatformAPI --> Resolve
  Resolve --> Protect[protectRoute: verify JWT and load account]
  Protect --> TenantRole[requireTenantRole: active tenant membership]
  Protect --> PlatformRole[requirePlatformAdmin: PlatformRole record]
  TenantRole --> TenantController[admin.controller]
  PlatformRole --> PlatformController[platformAdmin.controller]
  TenantController --> TenantDB[(MongoDB, tenantId-scoped)]
  PlatformController --> GlobalDB[(MongoDB, cross-tenant)]
  TenantController --> Audit[AuditLog]
  PlatformController --> Audit
```

### Shared identity and authorization

1. `AuthProvider` bootstraps the current user from the existing authentication API; the frontend route guard displays the correct console or redirects users without the corresponding role.
2. Axios sends the HTTP-only JWT cookie and, where selected, the existing `x-tenant-slug` header.
3. Global backend middleware resolves the active tenant before the admin router runs.
4. `protectRoute` verifies the JWT, loads the current user from MongoDB, checks account suspension, and resolves membership/platform role context.
5. Tenant Admin APIs then require an active `TenantMembership` with role `tenant_admin`. Controller queries use `req.tenantId`.
6. Platform Admin APIs independently require a `PlatformRole` with role `platform_admin`. They can query across tenant boundaries.

The frontend guards improve navigation but do not grant API access. Backend middleware and database query scopes are authoritative. A tenant role and the global Platform Admin role are distinct; platform privileges are not inferred only from a tenant membership.

### Tenant Admin request and workflow

`AdminRoute` protects `/admin/*`; `AdminDashboardPage` presents the tenant dashboard shell and stateful tabs. Selecting a tab triggers the matching API request through `adminApi.js`; the Contact Messages tab is the dedicated `/admin/messages` route and uses the shared inbox.

Typical request sequence:

1. The admin opens `/admin`; `AdminRoute` checks the current tenant role.
2. The dashboard loads the Overview endpoint, or loads data when another tab is selected.
3. The request passes through tenant resolution, authentication, and `requireTenantRole("tenant_admin")`.
4. The controller queries or mutates records with the active `req.tenantId`.
5. The frontend displays the result and reports API failures; destructive UI actions ask for confirmation.

Tenant capabilities:

- **Overview:** tenant membership, provider, clinic, pet, appointment, pending-appointment, review, and post counts; recent appointments.
- **Users:** list tenant memberships; change tenant role, membership verification, and membership status. Self-role changes and removal of the last active Tenant Admin are blocked.
- **Clinics:** list tenant clinics and owners; delete a tenant clinic with its appointments and reviews.
- **Appointments:** list tenant appointments and update status among pending, confirmed, completed, and cancelled.
- **Reviews:** list tenant reviews; delete a review and recalculate clinic rating/count.
- **Community:** list and delete tenant posts and associated comments.
- **Audit logs:** view up to 500 tenant logs, optionally filtered by action.
- **Contact Messages:** view and manage all messages for the tenant; reply, status changes, and deletion remain tenant-scoped.

Relevant frontend and backend files are `frontend/src/features/Admin/pages/AdminDashboardPage.jsx`, `frontend/src/features/Admin/services/adminApi.js`, `backend/src/routes/admin.routes.js`, and `backend/src/controllers/admin.controller.js`.

### Platform Admin request and workflow

`PlatformAdminRoute` protects `/platform-admin` and `/platform-admin/messages`; `PlatformAdminPage` provides the platform console. The page loads overview metrics, tenants, and users on initial entry, then fetches clinics, community posts, memberships, or audit logs as their tabs are selected. Tenant editing is handled in a dialog; account, membership, and destructive changes are performed from the corresponding management sections.

Typical request sequence:

1. The admin opens the platform dashboard; the frontend checks the current platform-admin identity.
2. The request passes through tenant resolution and `protectRoute`, then `requirePlatformAdmin` verifies the server-side `PlatformRole`.
3. Platform controllers query globally unless an endpoint accepts a specific tenant filter.
4. Mutations validate requested values, apply cross-collection membership/role changes as needed, and write audit records.
5. The UI refreshes its local state and displays failures or confirmation prompts.

Platform capabilities:

- **Overview:** platform-wide tenant, active-tenant, user, admin, provider, clinic, pet, appointment, review, and post counts.
- **Tenants:** create tenants with slug, optional subdomain/custom domain, and branding; edit or activate/deactivate; permanently delete non-default tenants.
- **Users:** list users and memberships; reassign a user's tenant, change roles, and update verification. Platform-role assignment is stored separately from tenant membership.
- **Account status:** suspend or reactivate global accounts; an admin cannot suspend their own account.
- **Memberships:** filter memberships by tenant/user and activate, suspend, or revoke; self-revocation and removal of a tenant's last active Tenant Admin are blocked.
- **Clinics and community:** cross-tenant lists with optional tenant filters; delete clinics with appointments/reviews and posts with comments.
- **Audit logs:** query up to 500 events, optionally filtered by tenant and action.
- **Contact Messages:** view platform and tenant messages, filter by tenant, reply, update status, and delete.

Relevant frontend and backend files are `frontend/src/features/Admin/pages/PlatformAdminPage.jsx`, `frontend/src/features/Admin/services/platformAdminApi.js`, `backend/src/routes/platformAdmin.routes.js`, and `backend/src/controllers/platformAdmin.controller.js`.

### Audit and destructive-action boundaries

Admin mutation audit records are written through `createAuditLog` and include actor, action, target, optional tenant, details, IP address, user agent, and timestamp. The Tenant Admin audit endpoint always filters by the active tenant; the Platform Admin endpoint can filter across all tenants or narrow to one.

Tenant deletion is permanent and removes several categories of tenant-owned records. The current deletion cascade in `platformAdmin.controller.js` does not include `ContactMessage`; tenant messages may therefore remain with a reference to a deleted tenant. This should be resolved before relying on permanent tenant deletion in production.
