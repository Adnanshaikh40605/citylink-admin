import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import { Layout } from './components/Layout';
import { LoadingState } from './components/ui';
import { DashboardPage } from './pages/Dashboard';
import { LoginPage } from './pages/Login';
import { MatchesPage } from './pages/Matches';
import { NewsPage } from './pages/News';
import { PhotosPage } from './pages/Photos';
import { SettingsPage } from './pages/Settings';
import { TournamentsPage } from './pages/Tournaments';
import { CollectionsPage } from './pages/Collections';
import { DailyUpdatesPage } from './pages/DailyUpdates';
import { UpdatesPage } from './pages/Updates';
import { UsersPage } from './pages/Users';
import { VideosPage } from './pages/Videos';
import { VotingPage } from './pages/Voting';
import { AnalyticsPage } from './pages/Analytics';
import { AdvertisementsPage } from './pages/Advertisements';
import { AuditLogsPage } from './pages/AuditLogs';

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState message="Checking admin session…" />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <Protected>
              <Layout />
            </Protected>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="tournaments" element={<TournamentsPage />} />
          <Route path="matches" element={<MatchesPage />} />
          <Route path="photos" element={<PhotosPage />} />
          <Route path="news" element={<NewsPage />} />
          <Route path="videos" element={<VideosPage />} />
          <Route path="collections" element={<CollectionsPage />} />
          <Route path="voting" element={<VotingPage />} />
          <Route path="ads" element={<AdvertisementsPage />} />
          <Route path="updates" element={<UpdatesPage />} />
          <Route path="daily-updates" element={<DailyUpdatesPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="audit" element={<AuditLogsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
