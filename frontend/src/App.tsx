import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { AuroraBackground } from "./components/AuroraBackground";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { DashboardPage } from "./pages/DashboardPage";
import { HabitDetailPage } from "./pages/HabitDetailPage";
import { ProfilePage } from "./pages/ProfilePage";
import { WelcomeTransition } from "./components/ui/welcome-transition";

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return <>{children}</>;
}

/**
 * Mounted app-wide (a sibling of the routed content, not inside the login
 * page) so it covers the login->dashboard route swap regardless of how long
 * that swap takes — the swap happens invisibly behind this always-opaque
 * overlay instead of racing it. `justLoggedIn` is set only by an explicit
 * `login()` call, never on session restore, so this never appears on
 * refresh or on a normal already-authenticated app open.
 */
function WelcomeOverlay() {
  const { justLoggedIn, clearJustLoggedIn } = useAuth();
  if (!justLoggedIn) return null;
  return <WelcomeTransition onDone={clearJustLoggedIn} />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <RegisterPage />
          </PublicOnlyRoute>
        }
      />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/habits/:id" element={<HabitDetailPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuroraBackground />
      <div className="relative z-10">
        <AppRoutes />
      </div>
      <WelcomeOverlay />
    </AuthProvider>
  );
}
