import { Navigate, Route, Routes } from 'react-router-dom';

import AuthPage from '../features/Auth/pages/AuthPage';
import Home from '../features/Home/pages/Home';
import ProtectedRoute from '../components/routing/ProtectedRoute';
import ProfilePage from '../features/Profile/pages/ProfilePage';
import PetDetailsPage from '../features/Pets/pages/PetDetailsPage';
import PetsPage from '../features/Pets/pages/PetsPage';
import FindVetsPage from '../features/Clinics/pages/FindVetsPage';
import ClinicDetailsPage from '../features/Clinics/pages/ClinicDetailsPage';
import ProviderDashboard from '../features/Clinics/pages/ProviderDashboard';
import ProviderClinicsPage from '../features/Clinics/pages/ProviderClinicsPage';
import ProviderMessagesPage from '../features/Clinics/pages/ProviderMessagesPage';
import ProviderRoute from '../components/routing/ProviderRoute';
import UserRoute from '../components/routing/UserRoute';
import BookingPage from '../features/Appointments/pages/BookingPage';
import BookingConfirmationPage from '../features/Appointments/pages/BookingConfirmationPage';
import ProviderAppointmentsPage from '../features/Appointments/pages/ProviderAppointmentsPage';
import AppointmentsPage from '../features/Appointments/pages/AppointmentsPage';
import AboutPage from '../features/About/pages/AboutPage';
import ContactPage from '../features/Contact/pages/ContactPage';
import ServicesPage from '../features/Services/pages/ServicesPage';
import CommunityPage from '../features/Community/pages/CommunityPage';
import RemindersPage from '../features/Pets/pages/RemindersPage';
import BreedAnalyzerPage from '../features/BreedAnalyzer/pages/BreedAnalyzerPage';
import AdminRoute from '../components/routing/AdminRoute';
import AdminDashboardPage from '../features/Admin/pages/AdminDashboardPage';
import PlatformAdminPage from '../features/Admin/pages/PlatformAdminPage';
import PlatformAdminRoute from '../components/routing/PlatformAdminRoute';
import { useAuth } from '../features/Auth/context/useAuth';
import { getRoleHomePath } from '../features/Auth/utils/roleNavigation';

function HomeRoute() {
	const { user, loading } = useAuth();
	if (loading) return null;
	const homePath = getRoleHomePath(user);
	return homePath === '/' ? <Home /> : <Navigate to={homePath} replace />;
}

export default function AppRoutes() {
	return (
		<Routes>
			<Route path="/" element={<HomeRoute />} />
			<Route path="/login" element={<AuthPage />} />
			<Route path="/signup" element={<AuthPage />} />
			<Route path="/find-vets" element={<FindVetsPage />} />
			<Route path="/find-vets/:clinicId" element={<ClinicDetailsPage />} />
			<Route path="/about" element={<AboutPage />} />
			<Route path="/contact" element={<ContactPage />} />
			<Route path="/services" element={<ServicesPage />} />
			<Route path="/community" element={<CommunityPage />} />
			<Route path="/breed-analyzer" element={<BreedAnalyzerPage />} />
			<Route element={<AdminRoute />}>
				<Route path="/admin/*" element={<AdminDashboardPage />} />
			</Route>
			<Route element={<PlatformAdminRoute />}>
				<Route path="/platform-admin" element={<PlatformAdminPage />} />
				<Route path="/platform-admin/messages" element={<PlatformAdminPage />} />
			</Route>
			<Route element={<ProtectedRoute />}>
				<Route path="/profile" element={<ProfilePage />} />
				<Route element={<ProviderRoute />}>
					<Route path="/provider/dashboard" element={<ProviderDashboard />} />
					<Route path="/provider/clinics" element={<ProviderClinicsPage />} />
					<Route path="/provider/messages" element={<ProviderMessagesPage />} />
					<Route path="/provider/appointments" element={<ProviderAppointmentsPage />} />
				</Route>
				<Route element={<UserRoute />}>
					<Route path="/pets" element={<PetsPage />} />
					<Route path="/pets/:petId" element={<PetDetailsPage />} />
					<Route path="/appointments/new/:clinicId" element={<BookingPage />} />
					<Route path="/appointments/:appointmentId/confirmation" element={<BookingConfirmationPage />} />
					<Route path="/appointments" element={<AppointmentsPage />} />
					<Route path="/reminders" element={<RemindersPage />} />
				</Route>
			</Route>
		</Routes>
	);
}
