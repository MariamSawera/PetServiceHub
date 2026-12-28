
import express from "express"
import cors from "cors";
import "dotenv/config";
import { connectDB } from './config/db.js';
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import passport from "./config/passport.js";
import uploadRoutes from "./routes/upload.js";
import profileRoutes from "./routes/profile.routes.js";
import petRoutes from "./routes/pet.routes.js";
import clinicRoutes from "./routes/clinic.routes.js";
import appointmentRoutes from "./routes/appointment.routes.js";
import reviewRoutes from "./routes/review.routes.js";
import reminderRoutes from "./routes/reminder.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import breedAnalyzerRoutes from "./routes/breedAnalyzer.routes.js";
import { createVaccinationNotifications } from "./services/notification.service.js";
import { apiRateLimiter } from "./middleware/rateLimiters.js";
import communityRoutes from "./routes/community.routes.js";
import { ensureDefaultTenant, resolveTenant } from "./middleware/tenantContext.js";
import { migrateLegacyRecords } from "./services/tenantMigration.service.js";
import tenantRoutes from "./routes/tenant.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import platformAdminRoutes from "./routes/platformAdmin.routes.js";
import contactRoutes from "./routes/contact.routes.js";
import providerRoutes from "./routes/provider.routes.js";
import Tenant from "./models/Tenant.js";



const app = express();
const PORT = process.env.PORT || 5000;

app.use(cookieParser());
app.use(passport.initialize());

app.use(cors({
  credentials: true,
  origin: async (origin, callback) => {
    if (!origin) return callback(null, true);
    try {
      const url = new URL(origin);
      if (url.hostname === "localhost" || url.hostname === "127.0.0.1") return callback(null, true);
      const tenant = await Tenant.findOne({ $or: [{ customDomain: url.hostname }, { subdomain: url.hostname.split(".")[0] }], active: true, deletedAt: null });
      if (tenant) return callback(null, true);
      return callback(new Error("Origin not allowed by CORS"));
    } catch {
      return callback(new Error("Invalid CORS origin"));
    }
  },
}));

app.use(express.json());
app.use("/api", apiRateLimiter);
app.use("/api", resolveTenant);
app.use("/api/auth", authRoutes);
app.use("/api", uploadRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/pets", petRoutes);
app.use("/api/clinics", clinicRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/reminders", reminderRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/breed-analyzer", breedAnalyzerRoutes);
app.use("/api/community", communityRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/provider", providerRoutes);
app.use("/api/tenants", tenantRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/platform-admin", platformAdminRoutes);


app.get("/api/health", (req, res) => {
  res.json({ status: "Backend is connected 🚀" });
});


connectDB()
  .then(async () => {
    console.log("Database connected ✅");
    const tenant = await ensureDefaultTenant();
    await migrateLegacyRecords(tenant._id);
    console.log(`Tenant migration ready: ${tenant.slug}`);
    createVaccinationNotifications().catch((error) => console.error("Initial vaccination notification sweep failed", error));
    setInterval(() => {
      createVaccinationNotifications().catch((error) => console.error("Vaccination notification sweep failed", error));
    }, 24 * 60 * 60 * 1000);
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("Database connection failed ❌", err);
    process.exit(1); // exit if DB fails
  });


