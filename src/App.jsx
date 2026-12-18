import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { isFirebaseConfigured } from "./firebase/config";
import Navbar from "./components/Navbar";
import StudentLayout from "./components/StudentLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import StudentProfile from "./pages/StudentProfile";
import Scholarships from "./pages/Scholarships";
import ScholarshipDetails from "./pages/ScholarshipDetails";
import ApplyScholarship from "./pages/ApplyScholarship";
import MyApplications from "./pages/MyApplications";
import DocumentsHub from "./pages/DocumentsHub";
import Notifications from "./pages/Notifications";
import AdminScholarships from "./pages/AdminScholarships";
import AdminApplications from "./pages/AdminApplications";

// Redirects "/" to Admin Dashboard, Student Dashboard, or Public Scholarships Portal
function HomeRedirect() {
  const { profile, loading } = useAuth();

  if (loading) {
    return <p className="text-center text-slate-500 mt-10">Loading...</p>;
  }

  if (profile?.role === "admin") {
    return <Navigate to="/admin/scholarships" replace />;
  }
  if (profile?.role === "student") {
    return <Navigate to="/dashboard" replace />;
  }
  return <Navigate to="/scholarships" replace />;
}

function DemoBanner() {
  if (isFirebaseConfigured) return null;
  return (
    <div className="mb-6 p-3 rounded-xl bg-brand-indigoSoft border border-brand-indigo/20 text-brand-ink text-sm">
      <span className="font-semibold">Demo Mode Active:</span> Data is saved locally in your
      browser so you can test with dummy credentials right away. Add <code>.env</code> from{" "}
      <code>.env.example</code> anytime to use live Firebase.
    </div>
  );
}

function AppShell() {
  const { user, profile } = useAuth();
  const isStudent = Boolean(user && profile?.role === "student");

  const routes = (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Public & Student Discovery / Details Routes */}
      <Route path="/scholarships" element={<Scholarships />} />
      <Route path="/scholarship/:scholarshipId" element={<ScholarshipDetails />} />

      {/* Student Protected Routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRole="student">
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute allowedRole="student">
            <StudentProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/apply/:scholarshipId"
        element={
          <ProtectedRoute allowedRole="student">
            <ApplyScholarship />
          </ProtectedRoute>
        }
      />
      <Route
        path="/applications"
        element={
          <ProtectedRoute allowedRole="student">
            <MyApplications />
          </ProtectedRoute>
        }
      />
      <Route
        path="/documents"
        element={
          <ProtectedRoute allowedRole="student">
            <DocumentsHub />
          </ProtectedRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <ProtectedRoute allowedRole="student">
            <Notifications />
          </ProtectedRoute>
        }
      />

      {/* Admin Protected Routes */}
      <Route
        path="/admin/scholarships"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminScholarships />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/applications"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminApplications />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );

  if (isStudent) {
    return (
      <StudentLayout>
        <DemoBanner />
        {routes}
      </StudentLayout>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        <DemoBanner />
        {routes}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}
