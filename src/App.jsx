import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { isFirebaseConfigured } from "./firebase/config";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import StudentProfile from "./pages/StudentProfile";
import Scholarships from "./pages/Scholarships";
import ApplyScholarship from "./pages/ApplyScholarship";
import MyApplications from "./pages/MyApplications";
import AdminScholarships from "./pages/AdminScholarships";
import AdminApplications from "./pages/AdminApplications";

// Redirects "/" to the right home page depending on login state and role
function HomeRedirect() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <p className="text-center text-slate-500 mt-10">Loading...</p>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!profile) return <p className="text-center text-slate-500 mt-10">Loading profile...</p>;

  return (
    <Navigate
      to={profile.role === "admin" ? "/admin/scholarships" : "/scholarships"}
      replace
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
          <Navbar />

          <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
            {!isFirebaseConfigured && (
              <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
                <p className="font-semibold">Firebase is not configured yet.</p>
                <p className="mt-1">
                  Copy <code>.env.example</code> to <code>.env</code> and add your Firebase project
                  credentials, then restart the Vite dev server.
                </p>
              </div>
            )}

            <Routes>
              <Route path="/" element={<HomeRedirect />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Student Routes */}
              <Route
                path="/scholarships"
                element={
                  <ProtectedRoute allowedRole="student">
                    <Scholarships />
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

              {/* Admin Routes */}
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
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
