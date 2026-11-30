import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import RequireAuth from '../components/auth/RequireAuth';
import RequireRole from '../components/auth/RequireRole';

// Route-level code splitting: each page ships as its own chunk.
const HomePage = lazy(() => import('../pages/Home/HomePage'));
const BikesPage = lazy(() => import('../pages/Bikes/BikesPage'));
const AuthPage = lazy(() => import('../pages/Auth/AuthPage'));
const BikeDetailsPage = lazy(() => import('../pages/BikeDetails/BikeDetailsPage'));
const BookingPage = lazy(() => import('../pages/Booking/BookingPage'));
const BookingSuccessPage = lazy(() => import('../pages/Booking/BookingSuccessPage'));
const AdminLayout = lazy(() => import('../admin/layouts/AdminLayout'));
const DashboardPage = lazy(() => import('../admin/pages/DashboardPage'));
const DeliveriesPage = lazy(() => import('../admin/pages/DeliveriesPage'));
const AdminBookingsPage = lazy(() => import('../admin/pages/BookingsPage'));
const AdminBikesPage = lazy(() => import('../admin/pages/BikesPage'));
const NotificationsPage = lazy(() => import('../admin/pages/NotificationsPage'));
const SettingsPage = lazy(() => import('../admin/pages/SettingsPage'));
const ModelsPage = lazy(() => import('../admin/pages/ModelsPage'));
const FinancePage = lazy(() => import('../admin/pages/FinancePage'));
const StaffPage = lazy(() => import('../admin/pages/StaffPage'));
const RefundsPage = lazy(() => import('../admin/pages/RefundsPage'));
const ReviewsPage = lazy(() => import('../admin/pages/ReviewsPage'));
const CouponsPage = lazy(() => import('../admin/pages/CouponsPage'));
const AlertsPage = lazy(() => import('../admin/pages/AlertsPage'));
const AccountLayout = lazy(() => import('../pages/Account/AccountLayout'));
const AccountOverview = lazy(() => import('../pages/Account/OverviewPage'));
const MyBookingsPage = lazy(() => import('../pages/Account/MyBookingsPage'));
const PaymentsPage = lazy(() => import('../pages/Account/PaymentsPage'));
const SavedBikesPage = lazy(() => import('../pages/Account/SavedBikesPage'));
const ProfilePage = lazy(() => import('../pages/Account/ProfilePage'));
const ForgotPasswordPage = lazy(() => import('../pages/Auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../pages/Auth/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('../pages/Auth/VerifyEmailPage'));
const NotFoundPage = lazy(() => import('../pages/NotFound/NotFoundPage'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<div role="status" className="grid min-h-[50vh] place-items-center p-8"><span className="h-10 w-10 animate-spin rounded-full border-4 border-ink/10 border-t-brand" aria-hidden="true" /><span className="sr-only">Loading…</span></div>}>
      <Routes>
        <Route path="admin" element={<RequireRole roles={['ADMIN']}><AdminLayout /></RequireRole>}>
          <Route index element={<DashboardPage />} />
          <Route path="deliveries" element={<DeliveriesPage mode="admin" />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route path="models" element={<ModelsPage />} />
          <Route path="bikes" element={<AdminBikesPage />} />
          <Route path="staff" element={<StaffPage />} />
          <Route path="finance" element={<FinancePage />} />
          <Route path="refunds" element={<RefundsPage />} />
          <Route path="reviews" element={<ReviewsPage />} />
          <Route path="coupons" element={<CouponsPage />} />
          <Route path="alerts" element={<AlertsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="staff" element={<RequireRole roles={['STAFF', 'ADMIN']}><AdminLayout /></RequireRole>}>
          <Route index element={<DeliveriesPage mode="staff" />} />
        </Route>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="bikes" element={<BikesPage />} />
          <Route path="bikes/:id" element={<BikeDetailsPage />} />
          <Route path="book/:id" element={<RequireAuth><BookingPage /></RequireAuth>} />
          <Route path="booking/success/:reference" element={<RequireAuth><BookingSuccessPage /></RequireAuth>} />
          <Route path="account" element={<RequireAuth><AccountLayout /></RequireAuth>}>
            <Route index element={<AccountOverview />} />
            <Route path="bookings" element={<MyBookingsPage />} />
            <Route path="saved" element={<SavedBikesPage />} />
            <Route path="payments" element={<PaymentsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="verify-email" element={<VerifyEmailPage />} />
          <Route path="login" element={<AuthPage mode="login" />} />
          <Route path="register" element={<AuthPage mode="register" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
