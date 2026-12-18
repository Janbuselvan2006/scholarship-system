import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { isFirebaseConfigured } from "./lib/firebase";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import StudentProfile from "./pages/StudentProfile";
import Scholarships from "./pages/Scholarships";
import ScholarshipDetails from "./pages/ScholarshipDetails";
import ApplyScholarship from "./pages/ApplyScholarship";
import MyApplications from "./pages/MyApplications";
import AdminScholarships from "./pages/AdminScholarships";
import AdminApplications from "./pages/AdminApplications";

// Redirects "/" to Admin Dashboard for admins, or Scholarships Portal for students & guests
function HomeRedirect() {
  const { user, role, loading } = useAuth();

  if (loading) {
    return <p className="text-center text-slate-500 mt-10">Loading...</p>;
  }
  if (user && !role) {
    return <p className="text-center text-slate-500 mt-10">Loading profile...</p>;
  }

  return (
    <Navigate
      to={role === "admin" ? "/admin/scholarships" : "/scholarships"}
      replace
    />
  );
}

// Keeps signed-in admins in the Admin portal rather than showing Student discovery pages
function StudentOrGuestRoute({ children }) {
  const { role, loading } = useAuth();

  if (loading) {
    return <p className="text-center text-slate-500 mt-10">Loading...</p>;
  }
  if (role === "admin") {
    return <Navigate to="/admin/scholarships" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
          <Navbar />

          <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
            {!isFirebaseConfigured && (
              <div className="mb-6 p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-sm">
                <span className="font-semibold">Demo Mode Active:</span> Data is saved locally in
                your browser so you can test with dummy credentials right away. Add{" "}
                <code>.env</code> from <code>.env.example</code> anytime to use live Firebase.
              </div>
            )}

            <Routes>
              <Route path="/" element={<HomeRedirect />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Public / Student scholarship discovery & details routes */}
              <Route
                path="/scholarships"
                element={
                  <StudentOrGuestRoute>
                    <Scholarships />
                  </StudentOrGuestRoute>
                }
              />
              <Route
                path="/scholarship/:scholarshipId"
                element={
                  <StudentOrGuestRoute>
                    <ScholarshipDetails />
                  </StudentOrGuestRoute>
                }
              />

              {/* Student Protected Routes */}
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
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
